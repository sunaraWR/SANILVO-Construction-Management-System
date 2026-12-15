import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-sanilvo-600 border-t-transparent" />
      </div>
    );
  }

  if (!user) return <Navigate to="/staff/login" replace state={{ from: location }} />;

  return <Outlet />;
}
