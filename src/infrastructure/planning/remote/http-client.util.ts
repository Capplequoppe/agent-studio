import { BusinessRuleError } from '../../../domain/shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../../domain/shared/result.js';

export class HttpAuthError extends BusinessRuleError {
  constructor(statusCode: number, message: string) {
    super('HttpAuthError', `Authentication failed (${statusCode}): ${message}`);
  }
}

export class HttpNotFoundError extends BusinessRuleError {
  constructor(url: string) {
    super('HttpNotFoundError', `Resource not found: ${url}`);
  }
}

export class HttpRateLimitError extends BusinessRuleError {
  readonly retryAfter: number | undefined;

  constructor(retryAfter?: number) {
    super(
      'HttpRateLimitError',
      retryAfter
        ? `Rate limited. Retry after ${retryAfter} seconds.`
        : 'Rate limited.',
    );
    this.retryAfter = retryAfter;
  }
}

export class HttpServerError extends BusinessRuleError {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super('HttpServerError', `Server error (${statusCode}): ${message}`);
    this.statusCode = statusCode;
  }
}

export class HttpTimeoutError extends BusinessRuleError {
  constructor(url: string, timeoutMs: number) {
    super(
      'HttpTimeoutError',
      `Request to ${url} timed out after ${timeoutMs}ms`,
    );
  }
}

export class HttpClientError extends BusinessRuleError {
  constructor(message: string) {
    super('HttpClientError', message);
  }
}

export interface HttpClientOptions {
  timeoutMs: number;
}

export interface HttpRequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  headers: Record<string, string>;
  body?: unknown;
}

export interface HttpResponse<T> {
  status: number;
  data: T;
  headers: Record<string, string>;
}

type HttpError =
  | HttpAuthError
  | HttpNotFoundError
  | HttpRateLimitError
  | HttpServerError
  | HttpTimeoutError
  | HttpClientError;

/**
 * A thin HTTP client wrapper that:
 *  - Enforces a configurable timeout
 *  - Maps HTTP status codes to typed domain errors
 *  - Allows injection of a custom fetch function for testing
 */
export class HttpClient {
  private readonly _timeoutMs: number;
  private readonly _fetchFn: typeof globalThis.fetch;

  constructor(
    options: HttpClientOptions = { timeoutMs: 30_000 },
    fetchFn?: typeof globalThis.fetch,
  ) {
    this._timeoutMs = options.timeoutMs;
    this._fetchFn = fetchFn ?? globalThis.fetch.bind(globalThis);
  }

  async request<T>(
    options: HttpRequestOptions,
  ): Promise<Result<HttpResponse<T>, HttpError>> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this._timeoutMs);

    try {
      const fetchOptions: RequestInit = {
        method: options.method,
        headers: options.headers,
        signal: controller.signal,
      };

      if (options.body !== undefined) {
        fetchOptions.body = JSON.stringify(options.body);
      }

      const response = await this._fetchFn(options.url, fetchOptions);

      clearTimeout(timeout);

      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      if (response.status === 401 || response.status === 403) {
        const text = await response.text();
        return err(new HttpAuthError(response.status, text));
      }

      if (response.status === 404) {
        return err(new HttpNotFoundError(options.url));
      }

      if (response.status === 429) {
        const retryAfterHeader = response.headers.get('retry-after');
        const retryAfter = retryAfterHeader
          ? Number.parseInt(retryAfterHeader, 10)
          : undefined;
        return err(
          new HttpRateLimitError(
            retryAfter !== undefined && !Number.isNaN(retryAfter)
              ? retryAfter
              : undefined,
          ),
        );
      }

      if (response.status >= 500) {
        const text = await response.text();
        return err(new HttpServerError(response.status, text));
      }

      if (!response.ok) {
        const text = await response.text();
        return err(
          new HttpClientError(`Unexpected status ${response.status}: ${text}`),
        );
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return ok({
          status: response.status,
          data: undefined as T,
          headers: responseHeaders,
        });
      }

      const data = (await response.json()) as T;

      return ok({
        status: response.status,
        data,
        headers: responseHeaders,
      });
    } catch (error: unknown) {
      clearTimeout(timeout);

      if (error instanceof DOMException && error.name === 'AbortError') {
        return err(new HttpTimeoutError(options.url, this._timeoutMs));
      }

      if (error instanceof TypeError && error.message.includes('abort')) {
        return err(new HttpTimeoutError(options.url, this._timeoutMs));
      }

      return err(
        new HttpClientError(
          error instanceof Error ? error.message : String(error),
        ),
      );
    }
  }

  async get<T>(
    url: string,
    headers: Record<string, string>,
  ): Promise<Result<HttpResponse<T>, HttpError>> {
    return this.request<T>({ method: 'GET', url, headers });
  }

  async post<T>(
    url: string,
    headers: Record<string, string>,
    body: unknown,
  ): Promise<Result<HttpResponse<T>, HttpError>> {
    return this.request<T>({ method: 'POST', url, headers, body });
  }

  async put<T>(
    url: string,
    headers: Record<string, string>,
    body: unknown,
  ): Promise<Result<HttpResponse<T>, HttpError>> {
    return this.request<T>({ method: 'PUT', url, headers, body });
  }

  async patch<T>(
    url: string,
    headers: Record<string, string>,
    body: unknown,
  ): Promise<Result<HttpResponse<T>, HttpError>> {
    return this.request<T>({ method: 'PATCH', url, headers, body });
  }
}
