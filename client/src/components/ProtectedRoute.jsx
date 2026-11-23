import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

function ProtectedRoute({ roles }) {
  const { user, loading, error, retryProfile } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="detail-loading" role="status">
        Checking your account...
      </div>
    );
  }

  if (error) {
    return (
      <section className="account-page">
        <div className="account-panel">
          <h1>We couldn’t verify your session</h1>
          <p role="alert">{error}</p>
          <button
            className="button button-dark"
            onClick={retryProfile}
            type="button"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
