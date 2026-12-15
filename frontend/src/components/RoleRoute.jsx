import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { roleHome } from '../utils/constants';

export default function RoleRoute({ roles, children }) {
  const { user } = useAuth();
  if (!roles.includes(user?.role)) {
    // Wrong area for this role — send them to their own dashboard instead of a dead-end page.
    return <Navigate to={roleHome(user?.role)} replace />;
  }
  return children ?? <Outlet />;
}
