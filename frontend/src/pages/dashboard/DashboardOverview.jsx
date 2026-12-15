import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  FolderKanban,
  Inbox,
  Mail,
  RefreshCw,
  Truck,
  Users,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ROLE_WORKSPACES, roleHome } from '../../utils/constants';
import QuickActions from '../../components/dashboard/QuickActions';
import { DashboardCardSkeleton } from '../../components/dashboard/DashboardLoading';

const allStatCards = [
  {
    key: 'activeProjects',
    label: 'Active Projects',
    suffix: '/projects',
    icon: FolderKanban,
    roles: ['admin', 'staff'],
    getValue: (s) => s.activeProjects,
  },
  {
    key: 'openLeads',
    label: 'Open Leads',
    suffix: '/leads',
    icon: Inbox,
    roles: ['admin', 'staff'],
    getValue: (s) => s.openLeads,
  },
  {
    key: 'contactMessages',
    label: 'Contact Inbox',
    suffix: '/messages',
    icon: Mail,
    roles: ['admin', 'staff'],
    getValue: (s) => s.contactMessages ?? 0,
  },
  {
    key: 'resources',
    label: 'Active Allocations',
    suffix: '/resources',
    icon: Truck,
    roles: ['admin', 'staff'],
    getValue: (s) => `${s.resourcesInUse}/${s.totalResources}`,
  },
  {
    key: 'fleetUtilization',
    label: 'Fleet Utilization',
    suffix: '/resources',
    icon: Truck,
    roles: ['admin', 'staff'],
    getValue: (s) =>
      `${s.fleetUtilization ?? (s.totalResources ? Math.round((s.resourcesInUse / s.totalResources) * 100) : 0)}%`,
  },
  {
    key: 'pendingInquiries',
    label: 'New Inquiries',
    suffix: '/leads',
    icon: Inbox,
    roles: ['admin', 'staff'],
    getValue: (s) => s.pendingInquiries,
  },
  {
    key: 'myAssignedLeads',
    label: 'My Assigned Leads',
    suffix: '/leads',
    icon: Inbox,
    roles: ['staff'],
    getValue: (s) => s.myAssignedLeads ?? 0,
  },
  {
    key: 'unassignedLeads',
    label: 'Unassigned Queue',
    suffix: '/leads',
    icon: Inbox,
    roles: ['admin', 'staff'],
    getValue: (s) => s.unassignedLeads ?? 0,
  },
  {
    key: 'staffCount',
    label: 'Staff Members',
    suffix: '/staff',
    icon: Users,
    roles: ['admin'],
    getValue: (s) => s.staffCount ?? 0,
  },
  {
    key: 'assignedProjects',
    label: 'My Assigned Projects',
    suffix: '/projects',
    icon: FolderKanban,
    roles: ['supervisor'],
    getValue: (s) => s.assignedProjects ?? s.activeProjects,
  },
  {
    key: 'siteUpdates',
    label: 'Site Updates Posted',
    suffix: '/field',
    icon: AlertCircle,
    roles: ['supervisor'],
    getValue: (s) => s.siteUpdates ?? 0,
  },
];

export default function DashboardOverview() {
  const { user } = useAuth();
  const workspace = ROLE_WORKSPACES[user?.role] || ROLE_WORKSPACES.staff;
  const base = roleHome(user?.role);
  const [stats, setStats] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const refresh = useCallback((manual = false) => {
    if (manual) setRefreshing(true);
    setLoadError(null);
    api
      .getDashboardStats()
      .then((s) => {
        setStats(s);
        setLastUpdated(new Date());
      })
      .catch((err) => setLoadError(err.message || 'Could not load dashboard data'))
      .finally(() => setRefreshing(false));
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(() => refresh(), 15000);
    return () => clearInterval(interval);
  }, [refresh]);

  const cards = useMemo(() => {
    if (!stats) return [];
    return allStatCards
      .filter((card) => card.roles.includes(user?.role))
      .map((card) => ({
        label: card.label,
        link: `${base}${card.suffix}`,
        icon: card.icon,
        value: card.getValue(stats),
      }));
  }, [stats, user?.role, base]);

  const pipelineBars = useMemo(() => {
    if (!stats) return [];
    const rows = [];
    const max = Math.max(
      stats.openLeads || 0,
      stats.pendingInquiries || 0,
      stats.activeProjects || stats.assignedProjects || 0,
      stats.resourcesInUse || 0,
      stats.contactMessages || 0,
      stats.siteUpdates || 0,
      1
    );
    const add = (label, value, color) => {
      const n = Number(value) || 0;
      rows.push({ label, value: n, pct: (n / max) * 100, color });
    };
    if (['admin', 'staff'].includes(user?.role)) {
      add('Open leads', stats.openLeads, 'bg-sanilvo-400');
      add('New inquiries', stats.pendingInquiries, 'bg-amber-400');
      add('Active projects', stats.activeProjects, 'bg-emerald-400');
      add('Resources on site', stats.resourcesInUse, 'bg-sky-400');
      add('Contact messages', stats.contactMessages, 'bg-rose-400');
    } else {
      add('Assigned projects', stats.assignedProjects ?? stats.activeProjects, 'bg-sanilvo-400');
      add('Site updates posted', stats.siteUpdates, 'bg-emerald-400');
    }
    return rows;
  }, [stats, user?.role]);

  return (
    <div>
      {loadError && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {loadError} — check that the API is running, then refresh.
        </div>
      )}
      <div className="dash-welcome-banner">
        <div>
          <p className="text-sm text-sanilvo-200">
            Hello, welcome back
            {user?.name ? (
              <>
                <span className="text-slate-500"> · </span>
                <span className="font-medium text-white">{user.name}</span>
              </>
            ) : null}
          </p>
          <h1 className="dash-page-title mt-1.5">{workspace.title}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{workspace.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-sanilvo-500/20 px-3 py-1 text-xs font-semibold text-sanilvo-200">
            {workspace.badge}
          </span>
          {lastUpdated && (
            <button
              type="button"
              onClick={() => refresh(true)}
              disabled={refreshing}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sanilvo-400/40 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Updated {lastUpdated.toLocaleTimeString()}
            </button>
          )}
        </div>
      </div>

      {!stats ? (
        <DashboardCardSkeleton count={cards.length || 4} />
      ) : (
        <div className="mt-5 grid gap-px overflow-hidden rounded-lg border border-slate-700 bg-slate-700 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link key={card.label} to={card.link} className="dash-stat-card group">
                <div className="flex items-center justify-between gap-2 text-sm text-slate-300">
                  <span>{card.label}</span>
                  <Icon aria-hidden className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-sanilvo-300" />
                </div>
                <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-white">{card.value}</p>
              </Link>
            );
          })}
        </div>
      )}

      {stats && pipelineBars.length > 0 && (
        <div className="card mt-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="dash-section-title">Operations snapshot</h2>
            <span className="text-xs text-slate-500">Live counts</span>
          </div>
          <div className="mt-5 space-y-4">
            {pipelineBars.map((row) => (
              <div key={row.label}>
                <div className="mb-1 flex justify-between text-xs text-slate-400">
                  <span>{row.label}</span>
                  <span className="text-slate-200">{row.value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-950/50">
                  <div
                    className={`h-full rounded-full ${row.color}`}
                    style={{ width: `${Math.min(100, row.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <QuickActions />
    </div>
  );
}
