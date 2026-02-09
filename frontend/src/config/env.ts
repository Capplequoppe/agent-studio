/**
 * Type-safe environment variable access with runtime validation
 */

declare global {
  interface ImportMetaEnv {
    readonly VITE_API_BASE_URL: string;
    readonly VITE_SENTRY_DSN?: string;
    readonly VITE_SENTRY_ENVIRONMENT: 'development' | 'staging' | 'production';
    readonly VITE_FEATURE_KANBAN_BOARD: string;
    readonly VITE_FEATURE_DEPENDENCY_GRAPH: string;
    readonly VITE_FEATURE_SYNC: string;
    readonly VITE_APP_VERSION?: string;
    readonly VITE_DEBUG_MODE: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }
}

/**
 * Validated environment configuration
 */
export const env = {
  api: {
    baseUrl: import.meta.env.VITE_API_BASE_URL,
  },
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT,
  },
  features: {
    kanbanBoard: import.meta.env.VITE_FEATURE_KANBAN_BOARD === 'true',
    dependencyGraph: import.meta.env.VITE_FEATURE_DEPENDENCY_GRAPH === 'true',
    sync: import.meta.env.VITE_FEATURE_SYNC === 'true',
  },
  app: {
    version: import.meta.env.VITE_APP_VERSION || 'unknown',
    debugMode: import.meta.env.VITE_DEBUG_MODE === 'true',
  },
} as const;

/**
 * Validate required environment variables on startup
 * Fails fast if required variables are missing
 */
export function validateEnv(): void {
  const required: (keyof ImportMetaEnv)[] = [
    'VITE_API_BASE_URL',
    'VITE_SENTRY_ENVIRONMENT',
  ];

  const missing = required.filter((key) => !import.meta.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\nPlease copy .env.example to .env.development and fill in the values.`,
    );
  }

  // Validate API base URL format
  try {
    new URL(env.api.baseUrl);
  } catch {
    throw new Error(
      `Invalid VITE_API_BASE_URL: ${env.api.baseUrl}\nMust be a valid URL (e.g., http://localhost:3005/api/v1)`,
    );
  }

  console.log('[ENV] Environment configuration validated:', {
    apiBaseUrl: env.api.baseUrl,
    sentryEnvironment: env.sentry.environment,
    features: env.features,
  });
}
