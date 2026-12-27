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

  // Fail closed: if route requires specific roles and profile failed to load, block access with message.
  if (allowedRoles) {
    if (!profile || !profile.role) {
      return (
        <main className="au-main">
          <div className="au-card">
            <div className="au-head">
              <h1>Profile unavailable</h1>
              <p>
                You are signed in, but your account profile could not be loaded from
                Supabase. Check that your user has a row in <code>public.profiles</code>{' '}
                and RLS allows <code>SELECT</code> where <code>auth.uid() = id</code>.
              </p>
            </div>
            <button
              type="button"
              className="lp-btn-primary au-submit"
              onClick={() => window.location.assign('#/login')}
            >
              Back to sign in
            </button>
          </div>
        </main>
      );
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
