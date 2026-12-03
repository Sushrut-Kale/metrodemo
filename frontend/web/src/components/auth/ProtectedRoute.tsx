import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PageLoadingFallback } from '@/components/ui/AsyncBoundaries';
import { useAuth } from '@/stores/authStore';

/**
 * Guards authenticated routes against unauthenticated visitors while waiting
 * for the initial Supabase session check to finish (preventing redirect loops).
 */
export function ProtectedRoute() {
  const { isAuthenticated, loading, isRecoveryMode } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoadingFallback label="Checking authentication session…" />;
  }

  if (isRecoveryMode) {
    return <Navigate to="/reset-password" replace />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
