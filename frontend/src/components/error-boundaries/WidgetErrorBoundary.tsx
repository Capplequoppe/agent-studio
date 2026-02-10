import { Component, type ReactNode } from 'react';
import { env } from '../../config/env';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  widgetName?: string;
}

interface State {
  hasError: boolean;
}

/**
 * Widget error boundary - catches errors in small UI widgets
 * Shows minimal inline error (doesn't report to Sentry)
 */
export class WidgetErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Only log in development (don't report to Sentry for widget errors)
    if (env.app.debugMode) {
      console.error(
        `[Widget Error Boundary: ${this.props.widgetName}]`,
        error,
        errorInfo,
      );
    }
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="inline-flex items-center gap-2 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded text-sm">
          <svg
            className="w-4 h-4 text-yellow-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <title>Warning icon</title>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <span className="text-yellow-800">
            {this.props.widgetName || 'Widget'} error
          </span>
          <button
            type="button"
            onClick={this.handleReset}
            className="text-xs text-yellow-700 underline hover:text-yellow-900"
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
