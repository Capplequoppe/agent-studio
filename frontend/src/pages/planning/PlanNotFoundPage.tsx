import { FileQuestion } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';

/**
 * PlanNotFoundPage Component (404 - Plan context)
 *
 * A dedicated error page for 404 errors in plan context.
 * Displays when a plan doesn't exist or has been deleted.
 *
 * Features:
 * - Context-specific messaging for plans
 * - Extracts plan ID from URL params if available
 * - Large icon for visual identification
 * - Primary CTA: "View All Plans"
 * - Mobile responsive
 * - Accessible (semantic HTML, ARIA attributes)
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - No business logic
 * - Delegates navigation via React Router hooks
 *
 * Follows Clean Code:
 * - Self-documenting structure
 * - Single responsibility: render plan 404 error
 * - Domain-specific error page
 */
export function PlanNotFoundPage() {
  const navigate = useNavigate();
  const params = useParams<{ id: string }>();

  return (
    <main className="container mx-auto px-4 py-12">
      <div className="max-w-2xl mx-auto text-center">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <FileQuestion
            className="text-gray-400"
            size={64}
            aria-hidden="true"
          />
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Plan Not Found
        </h1>

        {/* Message */}
        <p className="text-gray-600 mb-2 max-w-md mx-auto">
          This plan doesn't exist or has been deleted.
        </p>

        {/* Plan ID if available */}
        {params.id && (
          <p className="text-sm text-gray-500 mb-8 font-mono">
            Plan ID: {params.id}
          </p>
        )}

        {/* Actions */}
        <div className="flex justify-center">
          <Button variant="primary" onClick={() => navigate('/plans')}>
            View All Plans
          </Button>
        </div>
      </div>
    </main>
  );
}
