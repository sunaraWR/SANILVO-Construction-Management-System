import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  Box,
  FolderKanban,
  Globe,
  HardHat,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Search,
  Truck,
  User,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_NAV_GROUPS, ROLE_WORKSPACES, formatDateTime, roleHome } from '../../utils/constants';
import { getMediaUrl } from '../../utils/mediaUrl';
import SanilvoLogo from '../SanilvoLogo';
import api from '../../services/api';

const ICON_MAP = {
  overview: LayoutDashboard,
  leads: Inbox,
  messages: Mail,
  projects: FolderKanban,
  resources: Truck,
  field: HardHat,
  portfolio: Images,
  models: Box,
  staff: UserCog,
  profile: User,
};

function NavIcon({ name }) {
  const Icon = ICON_MAP[name] || LayoutDashboard;
  return <Icon className="h-4 w-4 shrink-0" aria-hidden />;
}

function flattenNav(groups) {
  return groups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.label })));
}

export default function StaffDashboardShell({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const workspace = ROLE_WORKSPACES[user?.role] || ROLE_WORKSPACES.staff;
  const groups = ROLE_NAV_GROUPS[user?.role] || ROLE_NAV_GROUPS.staff;
  const home = roleHome(user?.role);
  const profilePath = `${home}/profile`;
  const avatarSrc = user?.avatar_url ? getMediaUrl(user.avatar_url) : null;

  const [navOpen, setNavOpen] = useState(false);
  const [railOpen, setRailOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    setNavOpen(false);
    setRailOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const load = () => {
      Promise.all([api.getDashboardStats().catch(() => null), api.getNotifications().catch(() => [])])
        .then(([s, n]) => {
          setStats(s);
          setNotifications(Array.isArray(n) ? n : []);
        });
    };
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, []);

  const navItems = useMemo(() => flattenNav(groups), [groups]);
  const currentPage = useMemo(() => {
    const matches = navItems
      .filter((item) =>
        item.end
          ? location.pathname === item.to
          : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
      )
      .sort((a, b) => b.to.length - a.to.length);
    return matches[0] || { label: workspace.title };
  }, [navItems, location.pathname, workspace.title]);
  const filteredNav = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return navItems.filter((item) =>
      [item.label, item.hint, item.group].filter(Boolean).join(' ').toLowerCase().includes(q)
    );
  }, [navItems, query]);

  const attentionItems = useMemo(() => {
    if (!stats) return [];
    const items = [];
    if (['admin', 'staff'].includes(user?.role)) {
      if (stats.unassignedLeads > 0) {
        items.push({
          label: `${stats.unassignedLeads} unassigned lead${stats.unassignedLeads === 1 ? '' : 's'}`,
          link: `${home}/leads`,
        });
      }
      if (user?.role === 'staff' && stats.myAssignedLeads > 0) {
        items.push({
          label: `${stats.myAssignedLeads} lead${stats.myAssignedLeads === 1 ? '' : 's'} assigned to you`,
          link: `${home}/leads`,
        });
      }
      if (stats.pendingInquiries > 0) {
        items.push({
          label: `${stats.pendingInquiries} new inquir${stats.pendingInquiries === 1 ? 'y' : 'ies'}`,
          link: `${home}/leads`,
        });
      }
      if (stats.contactMessages > 0) {
        items.push({
          label: `${stats.contactMessages} contact message${stats.contactMessages === 1 ? '' : 's'}`,
          link: `${home}/messages`,
        });
      }
      if (stats.resourcesInUse > 0) {
        items.push({
          label: `${stats.resourcesInUse} resource${stats.resourcesInUse === 1 ? '' : 's'} on site`,
          link: `${home}/resources`,
        });
      }
    }
    if (user?.role === 'supervisor') {
      if (stats.assignedProjects > 0) {
        items.push({
          label: `${stats.assignedProjects} assigned project${stats.assignedProjects === 1 ? '' : 's'}`,
          link: `${home}/projects`,
        });
      }
      items.push({ label: 'Post a site check-in', link: `${home}/field` });
    }
    return items;
  }, [stats, user?.role, home]);

  const activityPanel = (
    <>
      <h2 className="dash-section-title">History</h2>
      <div className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">
        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500">No recent activity yet.</p>
        ) : (
          notifications.slice(0, 8).map((n) => (
            <div key={n.id} className="flex gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sanilvo-500/20 text-sanilvo-200">
                <Inbox className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm leading-snug text-slate-100">{n.message}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">{formatDateTime(n.created_at)}</p>
              </div>
            </div>
          ))
        )}
      </div>

      <h2 className="dash-section-title mt-8">Upcoming</h2>
      <div className="mt-3 space-y-3">
        {attentionItems.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing waiting right now.</p>
        ) : (
          attentionItems.slice(0, 6).map((item) => (
            <Link key={item.label} to={item.link} className="flex gap-3 hover:opacity-90">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-200">
                <AlertCircle className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm leading-snug text-slate-100">{item.label}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Open →</p>
              </div>
            </Link>
          ))
        )}
      </div>
    </>
  );

  const sidebar = (
    <aside className="flex h-full w-[240px] shrink-0 flex-col border-r border-white/10 bg-slate-950 lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto">
      <Link to={home} className="flex items-center gap-2 px-5 py-5">
        <SanilvoLogo size="sm" variant="light" />
      </Link>

      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Dashboard sections">
        {groups.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to + item.label}
                  to={item.to}
                  end={item.end}
                  title={item.hint || item.label}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-sanilvo-300 text-slate-950 shadow-[inset_3px_0_0_#e3bd69]'
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                    }`
                  }
                >
                  <NavIcon name={item.icon} />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-auto border-t border-white/10 px-3 py-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-slate-100"
        >
          <Globe className="h-4 w-4" />
          Public site
        </Link>
        <Link
          to={profilePath}
          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-slate-100"
        >
          <User className="h-4 w-4" />
          Profile
        </Link>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-slate-400 hover:bg-white/5 hover:text-red-300"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="relative flex min-h-0 flex-1">
      <div className="hidden lg:sticky lg:top-14 lg:block lg:self-start">{sidebar}</div>

      {navOpen && (
        <div className="fixed inset-0 z-[60] flex lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/50"
            aria-label="Close menu"
            onClick={() => setNavOpen(false)}
          />
          <div className="relative z-10 h-full">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1">
        <div className="min-w-0 flex-1 px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                className="rounded-xl border border-white/10 p-2 text-slate-300 lg:hidden"
                onClick={() => setNavOpen(true)}
                aria-label="Open menu"
              >
                {navOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-sanilvo-300">
                  {workspace.badge}
                </p>
                <p className="truncate text-sm text-slate-300">{currentPage.label}</p>
              </div>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <label className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search pages…"
                  className="w-full rounded-md border border-white/10 bg-slate-950/50 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-sanilvo-400/50"
                />
                {filteredNav && (
                  <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950 py-1 shadow-xl">
                    {filteredNav.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-slate-500">No matching pages</p>
                    ) : (
                      filteredNav.map((item) => (
                        <Link
                          key={item.to + item.label}
                          to={item.to}
                          onClick={() => setQuery('')}
                          className="block px-3 py-2 text-sm text-slate-200 hover:bg-white/5"
                        >
                          {item.label}
                          <span className="ml-2 text-[11px] text-slate-500">{item.group}</span>
                        </Link>
                      ))
                    )}
                  </div>
                )}
              </label>
              <button
                type="button"
                onClick={() => setRailOpen(true)}
                className="relative rounded-full border border-white/10 p-2 text-slate-300 xl:hidden"
                title="History and upcoming"
              >
                <Bell className="h-4 w-4" />
                {attentionItems.length > 0 && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-400" />
                )}
              </button>
              <Link to={profilePath} className="hidden shrink-0 sm:block" title={user?.name}>
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt=""
                    className="h-9 w-9 rounded-full object-cover ring-1 ring-sanilvo-500/40"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 ring-1 ring-white/10">
                    <User className="h-4 w-4 text-slate-400" />
                  </span>
                )}
              </Link>
            </div>
          </div>

          <nav className="-mx-1 mb-4 flex gap-1 overflow-x-auto pb-1 lg:hidden" aria-label="Quick pages">
            {navItems.map((item) => (
              <NavLink
                key={item.to + item.label}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                    isActive ? 'bg-sanilvo-500 text-white' : 'bg-white/5 text-slate-300'
                  }`
                }
              >
                <NavIcon name={item.icon} />
                {item.label}
              </NavLink>
            ))}
          </nav>

          {children}
        </div>

        <aside className="hidden w-[240px] shrink-0 border-l border-white/10 bg-slate-950 px-5 py-6 xl:sticky xl:top-14 xl:flex xl:h-[calc(100vh-3.5rem)] xl:flex-col xl:self-start xl:overflow-y-auto">
          {activityPanel}
        </aside>
      </div>

      {railOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end xl:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/50"
            aria-label="Close activity"
            onClick={() => setRailOpen(false)}
          />
          <div className="relative z-10 h-full w-[min(100%,20rem)] overflow-y-auto border-l border-white/10 bg-slate-950 px-5 py-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-semibold text-white">Activity</p>
              <button
                type="button"
                onClick={() => setRailOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {activityPanel}
          </div>
        </div>
      )}
    </div>
  );
}
