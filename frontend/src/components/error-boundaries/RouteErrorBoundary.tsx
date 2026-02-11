import * as Sentry from '@sentry/react';
import { useEffect } from 'react';
import {
  Link,
  isRouteErrorResponse,
  useLocation,
  useRouteError,
} from 'react-router-dom';
import { env } from '../../config/env';
import { ForbiddenPage } from '../../pages/ForbiddenPage';
import { NotFoundPage } from '../../pages/NotFoundPage';
import { ServerErrorPage } from '../../pages/ServerErrorPage';
import { PlanNotFoundPage } from '../../pages/planning/PlanNotFoundPage';

/**
 * Route error boundary - catches errors in specific routes
 * Shows page-level fallback UI (within app layout)
 *
 * Routes errors to specific error pages based on HTTP status code:
 * - 404 → NotFoundPage or PlanNotFoundPage (context-aware)
 * - 403 → ForbiddenPage
 * - 500+ → ServerErrorPage
 * - Other → Generic error fallback
 *
 * Features:
 * - Context-aware 404 routing (plan vs generic)
 * - Sentry error reporting
 * - Development mode error details
 * - Accessible error messaging
 *
 * Follows Clean Architecture:
 * - Delegates to specialized error pages
 * - Minimal business logic
 * - Pure presentation layer
 */
export function RouteErrorBoundary() {
  const error = useRouteError();
  const location = useLocation();

  useEffect(() => {
    // Report error to Sentry
    if (env.sentry.dsn) {
      Sentry.captureException(error);
    }

    // Log error in development
    if (env.app.debugMode) {
      console.error('[Route Error Boundary]', error);
    }
  }, [error]);

  // Extract status code from error
  let statusCode: number | undefined;
  let errorMessage = 'An unexpected error occurred';
  let errorDetails: string | undefined;

  if (isRouteErrorResponse(error)) {
    statusCode = error.status;
    errorMessage = error.statusText || 'Route error';
    errorDetails = error.data?.message;
  } else if (error instanceof Error) {
    errorMessage = error.message;
    errorDetails = error.stack;
  }

  // Route to specific error pages based on status code
  if (statusCode === 404) {
    // Context-aware 404 routing
    // If URL contains /plans/:id, show PlanNotFoundPage
    // Otherwise show generic NotFoundPage
    if (location.pathname.match(/^\/plans\/[^/]+/)) {
      return <PlanNotFoundPage />;
    }
    return <NotFoundPage />;
  }

  if (statusCode === 403) {
    return <ForbiddenPage />;
  }

  if (statusCode && statusCode >= 500) {
    return <ServerErrorPage error={error} />;
  }

  // Generic error fallback for other errors
  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-2xl mx-auto bg-red-50 border border-red-200 rounded-lg p-8">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
            <svg
              className="w-5 h-5 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <title>Error icon</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>

          <div className="flex-1">
            {statusCode && (
              <div className="text-sm font-mono text-red-600 mb-2">
                Error {statusCode}
              </div>
            )}

            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {errorMessage}
            </h2>

            <p className="text-gray-700 mb-4">
              This page encountered an error. Please try refreshing or return to
              the home page.
            </p>

            {env.app.debugMode && errorDetails && (
              <details className="mb-4">
                <summary className="cursor-pointer text-sm text-red-600 font-medium">
                  Error Details
                </summary>
                <pre className="mt-2 p-4 bg-red-100 rounded text-xs overflow-auto">
                  {errorDetails}
                </pre>
              </details>
            )}

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Reload Page
              </button>
              <Link
                to="/"
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
              >
                Go Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
