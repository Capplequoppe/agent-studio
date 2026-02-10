import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';

interface Props {
  children: ReactNode;
  requiredRole?: 'admin' | 'editor' | 'viewer';
}

/**
 * Protected route wrapper
 *
 * Redirects to /login if user is not authenticated
 * Redirects to /forbidden if user doesn't have required role
 *
 * @example
 * ```tsx
 * <Route
 *   path="/admin"
 *   element={
 *     <ProtectedRoute requiredRole="admin">
 *       <AdminPage />
 *     </ProtectedRoute>
 *   }
 * />
 * ```
 */
export function ProtectedRoute({ children, requiredRole }: Props) {
  const { isAuthenticated, isLoading, user } = useAuth();

  // Show loading spinner while checking auth status
  if (isLoading) {
    return <LoadingSpinner message="Loading..." />;
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check role if required
  if (requiredRole && user) {
    const roleHierarchy: Record<string, number> = {
      admin: 3,
      editor: 2,
      viewer: 1,
    };
    const userRoleLevel = roleHierarchy[user.role];
    const requiredRoleLevel = roleHierarchy[requiredRole];

    // Redirect to forbidden if user doesn't have required role
    if (
      userRoleLevel !== undefined &&
      requiredRoleLevel !== undefined &&
      userRoleLevel < requiredRoleLevel
    ) {
      return <Navigate to="/forbidden" replace />;
    }
  }

  return <>{children}</>;
}
