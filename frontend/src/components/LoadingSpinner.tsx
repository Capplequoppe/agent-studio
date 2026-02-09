interface Props {
  message?: string;
}

/**
 * Loading spinner component for Suspense fallback
 */
export function LoadingSpinner({ message = 'Loading...' }: Props) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <output className="block text-center">
        <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent motion-reduce:animate-[spin_1.5s_linear_infinite]">
          <span className="sr-only">{message}</span>
        </div>
        <p className="text-sm text-gray-600">{message}</p>
      </output>
    </div>
  );
}
