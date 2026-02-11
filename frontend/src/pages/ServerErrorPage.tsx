import { ServerCrash } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { env } from '../config/env';

/**
 * ServerErrorPage Component (500)
 *
 * A dedicated error page for 500 (Server Error) errors.
 * Displays when the server encounters an unexpected error.
 *
 * Features:
 * - Large icon for visual identification
 * - Clear title and descriptive message
 * - Primary CTA: "Try Again" with retry logic
 * - Secondary CTA: "Go to Dashboard"
 * - Optional error details in development mode
 * - Mobile responsive
 * - Accessible (semantic HTML, ARIA attributes)
 *
 * Props:
 * - error (optional): Error object for development mode details
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - Minimal business logic (retry)
 * - Delegates navigation via React Router hooks
 *
 * Follows Clean Code:
 * - Self-documenting structure
 * - Single responsibility: render 500 error
 * - Clear messaging for server errors
 */

interface ServerErrorPageProps {
  /**
   * Error object (optional) - shown in development mode
   */
  error?: Error | unknown;
  /**
   * Custom retry handler (optional) - defaults to window reload
   */
  onRetry?: () => void;
}

export function ServerErrorPage({ error, onRetry }: ServerErrorPageProps) {
  const navigate = useNavigate();

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  let errorDetails: string | undefined;
  if (env.app.debugMode && error) {
    if (error instanceof Error) {
      errorDetails = error.stack;
    } else {
      errorDetails = JSON.stringify(error, null, 2);
    }
  }

  return (
    <main className="container mx-auto px-4 py-12">
      <div className="max-w-2xl mx-auto text-center">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <ServerCrash className="text-red-500" size={64} aria-hidden="true" />
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Server Error</h1>

        {/* Message */}
        <p className="text-gray-600 mb-8 max-w-md mx-auto">
          Something went wrong on our end. We're working to fix it.
        </p>

        {/* Error details in development mode */}
        {errorDetails && (
          <details className="mb-8 text-left bg-red-50 border border-red-200 rounded-lg p-4">
            <summary className="cursor-pointer text-sm text-red-600 font-medium">
              Error Details (Development Mode)
            </summary>
            <pre className="mt-2 p-4 bg-red-100 rounded text-xs overflow-auto max-h-64">
              {errorDetails}
            </pre>
          </details>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button variant="primary" onClick={handleRetry}>
            Try Again
          </Button>
          <Button variant="secondary" onClick={() => navigate('/')}>
            Go to Dashboard
          </Button>
        </div>
      </div>
    </main>
  );
}
