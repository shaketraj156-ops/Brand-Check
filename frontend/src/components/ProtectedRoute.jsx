import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageSkeleton } from './Skeleton';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, currentWorkspace, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageSkeleton />;
  }

  if (!user) {
    return <Navigate to="/?login=true" state={{ from: location }} replace />;
  }

  const effectiveRole = currentWorkspace?.role || user.role;

  if (allowedRoles && !allowedRoles.includes(effectiveRole)) {
    // If user does not have required role for this section, redirect to general dashboard
    return <Navigate to="/dashboard" replace />;
  }

  return children ? children : <Outlet />;
}

