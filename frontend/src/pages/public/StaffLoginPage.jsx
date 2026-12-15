import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import SanilvoLogo from '../../components/SanilvoLogo';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME, roleHome } from '../../utils/constants';
import { sanilvoOrgEmailError } from '../../utils/orgEmail';

const labelClass = 'form-label text-slate-900';
const fieldClass =
  'w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-600 transition-all duration-200 focus:border-amber-500/50 focus:outline-none focus:ring-1 focus:ring-sanilvo-600';

/** Only resume a saved URL if it belongs to this role's dashboard area. */
function safePostLoginPath(role, fromPath) {
  const home = roleHome(role);
  if (!fromPath || !fromPath.startsWith('/dashboard')) return home;
  const allowedBase = ROLE_HOME[role];
  if (allowedBase && (fromPath === allowedBase || fromPath.startsWith(`${allowedBase}/`))) {
    return fromPath;
  }
  return home;
}

export default function StaffLoginPage() {
  const { login, logout, isAuthenticated, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [switchAccount, setSwitchAccount] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const domainError = sanilvoOrgEmailError(email);
      if (domainError) {
        setError(domainError);
        return;
      }
      // Allow another staff member to take over this browser session.
      if (isAuthenticated) logout();
      const loggedIn = await login(email.trim().toLowerCase(), password);
      const from = location.state?.from?.pathname;
      navigate(safePostLoginPath(loggedIn?.role, from), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
      </div>
    );
  }

  if (isAuthenticated && !switchAccount) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-12 lg:px-8">
        <div className="w-full max-w-md rounded-lg border border-stone-300 bg-white p-8 text-slate-900 shadow-sm md:p-10">
          <div className="text-center">
            <SanilvoLogo variant="dark" size="xl" className="mx-auto" />
            <h1 className="dash-page-title mt-4">Already signed in</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {user?.name} is signed in on this browser. Continue to the dashboard, or sign in as
              someone else.
            </p>
          </div>
          <div className="mt-6 space-y-3">
            <Link
              to={roleHome(user?.role)}
              className="block w-full rounded-xl bg-amber-500 px-4 py-3.5 text-center text-sm font-bold tracking-wide text-slate-950 shadow-lg shadow-amber-500/10 transition-all duration-200 hover:bg-amber-600"
            >
              Continue to Dashboard
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                setSwitchAccount(true);
                setError('');
              }}
              className="w-full rounded-xl border border-stone-300 px-4 py-3.5 text-sm font-semibold text-slate-900 transition-colors hover:border-amber-500 hover:text-amber-800"
            >
              Sign in as someone else
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-12 lg:px-8">
      <div className="w-full max-w-md rounded-lg border border-stone-300 bg-white p-8 text-slate-900 shadow-sm md:p-10">
        <div className="text-center">
          <SanilvoLogo variant="dark" size="xl" className="mx-auto" />
          <h1 className="dash-page-title mt-4 rounded-md bg-slate-900 px-3 py-3 text-white">Staff Portal Sign In</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            Sign in to open the live dashboard on this website — same site, secure staff area.
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              className={fieldClass}
              placeholder="Organisation email"
            />
            <p className="mt-1.5 text-xs text-slate-700">Organisation email only (@sanilvo.lk)</p>
          </div>
          <div>
            <label className={labelClass}>Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className={`${fieldClass} pr-12`}
                placeholder="Password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-700 transition-colors hover:text-amber-800"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <Eye className="h-5 w-5" strokeWidth={1.75} />
                ) : (
                  <EyeOff className="h-5 w-5" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-amber-500 px-4 py-3.5 text-sm font-bold tracking-wide text-slate-950 shadow-lg shadow-amber-500/10 transition-all duration-200 hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Open Staff Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
