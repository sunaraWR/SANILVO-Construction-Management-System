import { NavLink } from 'react-router-dom';
import {
  Box,
  FolderKanban,
  HardHat,
  Images,
  Inbox,
  LayoutDashboard,
  Mail,
  Truck,
  User,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_NAV_GROUPS, ROLE_WORKSPACES, roleHome } from '../../utils/constants';
import { getMediaUrl } from '../../utils/mediaUrl';

const ICON_MAP = {
  LayoutDashboard,
  Inbox,
  Mail,
  FolderKanban,
  Truck,
  HardHat,
  Images,
  Box,
  UserCog,
  User,
};

const ICON_KEY = {
  overview: 'LayoutDashboard',
  leads: 'Inbox',
  messages: 'Mail',
  projects: 'FolderKanban',
  resources: 'Truck',
  field: 'HardHat',
  portfolio: 'Images',
  models: 'Box',
  staff: 'UserCog',
  profile: 'User',
};

function NavIcon({ name }) {
  const Icon = ICON_MAP[ICON_KEY[name] || name] || LayoutDashboard;
  return <Icon className="h-4 w-4 shrink-0" aria-hidden />;
}

export default function StaffPortalNav() {
  const { user } = useAuth();
  const workspace = ROLE_WORKSPACES[user?.role] || ROLE_WORKSPACES.staff;
  const groups = ROLE_NAV_GROUPS[user?.role] || ROLE_NAV_GROUPS.staff;
  const profilePath = `${roleHome(user?.role)}/profile`;
  const avatarSrc = user?.avatar_url ? getMediaUrl(user.avatar_url) : null;

  return (
    <div className="border-b border-sanilvo-300/25 bg-slate-950/45 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 lg:py-3">
          <NavLink to={profilePath} className="flex min-w-0 items-center gap-3 hover:opacity-90">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt=""
                className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-sanilvo-500/40"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 ring-1 ring-white/10">
                <User className="h-4 w-4 text-slate-400" aria-hidden />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-sanilvo-300">
                {workspace.badge}
              </p>
              <p className="truncate text-sm text-slate-200">{user?.name}</p>
            </div>
          </NavLink>
          <p className="hidden text-[11px] text-slate-500 sm:block">
            Use the sections below to move between tasks
          </p>
        </div>

        <nav
          className="-mx-1 flex items-stretch gap-2 overflow-x-auto pb-1 lg:gap-3"
          aria-label="Dashboard sections"
        >
          {groups.map((group) => (
            <div
              key={group.label}
              className="flex shrink-0 flex-col gap-1 border-r border-white/10 pr-2 last:border-0 last:pr-0 lg:pr-3"
            >
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {group.label}
              </p>
              <div className="flex gap-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to + item.label}
                    to={item.to}
                    end={item.end}
                    title={item.hint || item.label}
                    className={({ isActive }) =>
                      `flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition sm:px-3 sm:text-sm ${
                        isActive
                          ? 'border-sanilvo-400/50 bg-sanilvo-500/15 text-sanilvo-100'
                          : 'border-transparent text-slate-400 hover:border-white/10 hover:bg-white/5 hover:text-sanilvo-200'
                      }`
                    }
                  >
                    <NavIcon name={item.icon} />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}
