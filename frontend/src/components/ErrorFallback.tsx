import type { FallbackProps } from 'react-error-boundary';
import { Link } from 'react-router-dom';

export function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  let errorMessage = 'An unexpected error occurred';
  let errorDetails: string | undefined;

  if (error instanceof Error) {
    errorMessage = error.message;
    errorDetails = error.stack;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] p-4">
      <div className="max-w-2xl w-full bg-red-50 border border-red-200 rounded-lg p-6">
        <h1 className="text-2xl font-bold text-red-800 mb-2">
          Something went wrong
        </h1>
        <p className="text-red-700 mb-4">{errorMessage}</p>

        {errorDetails && (
          <details className="mb-4">
            <summary className="cursor-pointer text-sm text-red-600 hover:text-red-800">
              Error details
            </summary>
            <pre className="mt-2 p-4 bg-red-100 rounded text-xs overflow-auto max-h-64">
              {errorDetails}
            </pre>
          </details>
        )}

        <div className="flex gap-4">
          <Link
            to="/"
            className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors"
          >
            Go Home
          </Link>
          <button
            type="button"
            onClick={resetErrorBoundary}
            className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    </div>
  );
}
