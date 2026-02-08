import { useLocation } from 'react-router-dom';
import { TenantProtectedRoute } from './ProtectedRoute';
import { LayoutWrapper } from './LayoutWrapper';
import LandingPage from '../pages/LandingPage';

/**
 * Renders LandingPage at "/" and tenant app for all other paths under "/".
 * Prevents redirecting logged-in users from "/" to dashboard.
 */
export function RootSwitch() {
  const { pathname } = useLocation();
  if (pathname === '/') {
    return <LandingPage />;
  }
  return (
    <TenantProtectedRoute>
      <LayoutWrapper />
    </TenantProtectedRoute>
  );
}
