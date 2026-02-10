import * as Sentry from '@sentry/react';
import { Component, type ReactNode } from 'react';
import { env } from '../../config/env';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  sectionName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Section error boundary - catches errors in page sections
 * Shows inline fallback UI (doesn't affect rest of page)
 */
export class SectionErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    const { sectionName } = this.props;

    // Log error in development
    if (env.app.debugMode) {
      console.error(
        `[Section Error Boundary: ${sectionName}]`,
        error,
        errorInfo,
      );
    }

    // Report error to Sentry
    if (env.sentry.dsn) {
      Sentry.captureException(error, {
        tags: {
          section: sectionName || 'unknown',
        },
        contexts: {
          react: {
            componentStack: errorInfo.componentStack,
          },
        },
      });
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="border border-red-200 rounded-lg p-6 bg-red-50">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <title>Warning icon</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>

            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">
                {this.props.sectionName || 'Section'} Error
              </h3>
              <p className="text-sm text-gray-700 mb-3">
                This section encountered an error and couldn't load.
              </p>

              {env.app.debugMode && this.state.error && (
                <details className="mb-3">
                  <summary className="cursor-pointer text-xs text-red-600">
                    Error details
                  </summary>
                  <pre className="mt-2 p-2 bg-red-100 rounded text-xs overflow-auto">
                    {this.state.error.message}
                  </pre>
                </details>
              )}

              <button
                type="button"
                onClick={this.handleReset}
                className="px-3 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
