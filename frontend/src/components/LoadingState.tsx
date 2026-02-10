import type { ReactNode } from 'react';

/**
 * Wrapper component for handling loading/error/success states
 *
 * Provides a declarative API for common async state patterns.
 * Automatically renders loading fallback, error UI, or success content.
 *
 * @example
 * ```tsx
 * <LoadingState
 *   isLoading={isLoading}
 *   error={error}
 *   data={plans}
 *   loadingFallback={<SkeletonList count={5} />}
 * >
 *   {(plans) => <PlansList plans={plans} />}
 * </LoadingState>
 * ```
 */
export interface LoadingStateProps<T> {
  isLoading: boolean;
  error: Error | null;
  data: T | undefined;
  loadingFallback: ReactNode;
  errorFallback?: (error: Error) => ReactNode;
  children: (data: T) => ReactNode;
}

export function LoadingState<T>({
  isLoading,
  error,
  data,
  loadingFallback,
  errorFallback,
  children,
}: LoadingStateProps<T>) {
  if (isLoading) {
    return <>{loadingFallback}</>;
  }

  if (error) {
    if (errorFallback) {
      return <>{errorFallback(error)}</>;
    }

    return (
      <div className="text-red-600 p-4 border border-red-200 rounded">
        <p className="font-semibold">Error loading data</p>
        <p className="text-sm">{error.message}</p>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return <>{children(data)}</>;
}
