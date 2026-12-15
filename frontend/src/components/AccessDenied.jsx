import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { roleHome, ROLE_WORKSPACES } from '../utils/constants';

export default function AccessDenied() {
  const { user } = useAuth();
  const home = roleHome(user?.role);
  const workspace = ROLE_WORKSPACES[user?.role];

  return (
    <div className="mx-auto mt-10 max-w-lg">
      <div className="card border-red-500/30 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-2xl">
          🔒
        </div>
        <h1 className="dash-page-title mt-4 text-red-300">Access Denied</h1>
        <p className="mt-2 text-sm text-slate-300">
          Your account role does not have permission to view this area. Employee administration
          and restricted modules are limited to authorised roles only.
        </p>
        <Link to={home} className="btn-amber mt-6 inline-flex">
          Go to {workspace?.title || 'my dashboard'}
        </Link>
      </div>
    </div>
  );
}
