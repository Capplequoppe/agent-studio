import { ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';

/**
 * ForbiddenPage Component (403)
 *
 * A dedicated error page for 403 (Forbidden) errors.
 * Displays when user lacks permission to access a resource.
 *
 * Features:
 * - Large icon for visual identification
 * - Clear title and descriptive message
 * - Secondary message: contact administrator
 * - Primary CTA: "Go to Dashboard"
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
 * - Single responsibility: render 403 error
 * - Clear messaging for authorization failures
 */
export function ForbiddenPage() {
  const navigate = useNavigate();

  return (
    <main className="container mx-auto px-4 py-12">
      <div className="max-w-2xl mx-auto text-center">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <ShieldAlert className="text-red-500" size={64} aria-hidden="true" />
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Access Denied</h1>

        {/* Message */}
        <p className="text-gray-600 mb-4 max-w-md mx-auto">
          You don't have permission to access this resource.
        </p>

        {/* Secondary message */}
        <p className="text-sm text-gray-500 mb-8 max-w-md mx-auto">
          Contact your administrator if you believe this is an error.
        </p>

        {/* Actions */}
        <div className="flex justify-center">
          <Button variant="primary" onClick={() => navigate('/')}>
            Go to Dashboard
          </Button>
        </div>
      </div>
    </main>
  );
}
