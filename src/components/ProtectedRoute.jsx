import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { SkeletonCard } from './Skeleton';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <main className="page-wrapper user-dashboard">
        <SkeletonCard lines={4} height={180} />
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Fail closed: if route requires specific roles and profile failed to load, block access.
  if (allowedRoles) {
    if (!profile || !profile.role) {
      return <Navigate to="/login" replace />;
    }
    if (!allowedRoles.includes(profile.role)) {
      const safeTarget = ['user', 'hospital', 'bank'].includes(profile.role)
        ? `/${profile.role}`
        : '/';
      return <Navigate to={safeTarget} replace />;
    }
  }

  return children;
}
