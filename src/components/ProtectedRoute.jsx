import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

/**
 * Protects admin routes. Redirects to /admin/login if not logged in as admin.
 */
export function AdminProtectedRoute({ children }) {
  const { isAdmin } = useAuth();
  const location = useLocation();
  if (!isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }
  return children;
}

/**
 * Protects tenant routes. Redirects to /login if not logged in as tenant.
 */
export function TenantProtectedRoute({ children }) {
  const { isTenant } = useAuth();
  const location = useLocation();
  if (!isTenant) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

/**
 * For public routes (e.g. login): redirect to dashboard if already logged in.
 */
export function PublicRoute({ children, redirectTo = '/dashboard', adminRedirectTo = '/admin/dashboard' }) {
  const { isAdmin, isTenant } = useAuth();
  if (isAdmin) return <Navigate to={adminRedirectTo} replace />;
  if (isTenant) return <Navigate to={redirectTo} replace />;
  return children;
}
