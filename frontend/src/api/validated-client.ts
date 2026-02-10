import axios, {
  type AxiosResponse,
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';
import { v4 as uuidv4 } from 'uuid';
import type { z } from 'zod';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import { errorResponseSchema } from './schemas/plan-schemas';

/**
 * Extended config for retry tracking
 */
interface RetryConfig extends InternalAxiosRequestConfig {
  __retryCount?: number;
}

/**
 * Validated API client with runtime response validation
 * Uses Zod schemas to ensure API responses match expected contracts
 */
export const validatedClient = axios.create({
  baseURL: env.api.baseUrl, // Base URL already includes /api/v1 from env config
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'X-API-Version': '1', // Version negotiation header
  },
});

// Add correlation ID to all requests
validatedClient.interceptors.request.use((config) => {
  const correlationId = uuidv4();
  config.headers['X-Correlation-ID'] = correlationId;
  logger.setCorrelationId(correlationId);
  return config;
});

// Attach auth token to all requests
validatedClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Validated GET request
 */
export async function get<T>(url: string, schema: z.ZodSchema<T>): Promise<T> {
  const response = await validatedClient.get(url);
  return validateResponse(response, schema, url);
}

/**
 * Validated POST request
 */
export async function post<T>(
  url: string,
  data: unknown,
  schema: z.ZodSchema<T>,
): Promise<T> {
  const response = await validatedClient.post(url, data);
  return validateResponse(response, schema, url);
}

/**
 * Validated PATCH request
 */
export async function patch<T>(
  url: string,
  data: unknown,
  schema: z.ZodSchema<T>,
): Promise<T> {
  const response = await validatedClient.patch(url, data);
  return validateResponse(response, schema, url);
}

/**
 * Validated PUT request
 */
export async function put<T>(
  url: string,
  data: unknown,
  schema: z.ZodSchema<T>,
): Promise<T> {
  const response = await validatedClient.put(url, data);
  return validateResponse(response, schema, url);
}

/**
 * Validated DELETE request
 */
export async function del<T>(url: string, schema: z.ZodSchema<T>): Promise<T> {
  const response = await validatedClient.delete(url);
  return validateResponse(response, schema, url);
}

/**
 * Validate response against schema
 * Fails fast on schema mismatch to detect API contract violations
 */
function validateResponse<T>(
  response: AxiosResponse,
  schema: z.ZodSchema<T>,
  url: string,
): T {
  const result = schema.safeParse(response.data);

  if (!result.success) {
    const firstIssue = result.error.issues?.[0];
    const errorMessage = firstIssue
      ? `${firstIssue.path.join('.')}: ${firstIssue.message}`
      : 'Schema validation failed';

    logger.error(
      'API response validation failed',
      new Error('Schema mismatch'),
      {
        url,
        issues: result.error.issues,
        receivedData: response.data,
      },
    );

    throw new Error(`API contract violation for ${url}: ${errorMessage}`);
  }

  return result.data;
}

/**
 * Retry interceptor with exponential backoff
 * Retries only on 5xx errors and network errors
 * Does NOT retry on 4xx client errors
 */
validatedClient.interceptors.response.use(
  undefined,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;

    if (!config) {
      return Promise.reject(error);
    }

    // Don't retry on 4xx errors (client errors like 404, 400, 401)
    const status = error.response?.status;
    if (status && status >= 400 && status < 500) {
      return Promise.reject(error);
    }

    // Initialize retry count
    config.__retryCount = config.__retryCount || 0;

    // Max 3 retries
    if (config.__retryCount >= 3) {
      logger.error('API max retries exceeded', error, {
        url: config.url,
        retries: config.__retryCount,
      });
      return Promise.reject(error);
    }

    // Increment retry count
    config.__retryCount += 1;

    // Exponential backoff: 1s, 2s, 4s
    const delayMs = 2 ** (config.__retryCount - 1) * 1000;

    logger.warn('API retrying request', {
      url: config.url,
      attempt: config.__retryCount,
      delayMs,
    });

    // Wait before retrying
    await new Promise((resolve) => {
      setTimeout(resolve, delayMs);
    });

    // Retry request
    return validatedClient(config);
  },
);

// Error interceptor for standardized error handling
validatedClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log API errors (only if not retrying)
    const config = error.config as RetryConfig | undefined;
    const isRetrying = config?.__retryCount && config.__retryCount < 3;

    if (!isRetrying) {
      logger.error('API request failed', error, {
        url: error.config?.url,
        method: error.config?.method,
        status: error.response?.status,
      });
    }

    // Try to parse as standard error response
    if (error.response?.data) {
      const errorResult = errorResponseSchema.safeParse(error.response.data);

      if (errorResult.success) {
        // Attach standardized error to the error object
        error.standardError = errorResult.data;
      }
    }

    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      // Only redirect if not already on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }

    throw error;
  },
);
