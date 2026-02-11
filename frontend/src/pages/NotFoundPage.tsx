import { FileQuestion } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';

/**
 * NotFoundPage Component (404)
 *
 * A dedicated error page for 404 (Not Found) errors.
 * Displays user-friendly messaging and navigation options.
 *
 * Features:
 * - Large icon for visual identification
 * - Clear title and descriptive message
 * - Primary CTA: "Go to Dashboard"
 * - Secondary CTA: "View All Plans"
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
 * - Single responsibility: render 404 error
 * - Reusable pattern for error pages
 */
export function NotFoundPage() {
  const navigate = useNavigate();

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
          Page Not Found
        </h1>

        {/* Message */}
        <p className="text-gray-600 mb-8 max-w-md mx-auto">
          The page you're looking for doesn't exist or has been moved.
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button variant="primary" onClick={() => navigate('/')}>
            Go to Dashboard
          </Button>
          <Button variant="secondary" onClick={() => navigate('/plans')}>
            View All Plans
          </Button>
        </div>
      </div>
    </main>
  );
}
