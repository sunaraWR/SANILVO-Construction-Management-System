import { Link } from 'react-router-dom';
import {
  Box,
  ExternalLink,
  FolderKanban,
  HardHat,
  Images,
  Inbox,
  Mail,
  Truck,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { roleHome } from '../../utils/constants';

const actions = [
  { suffix: '/leads', label: 'Leads (Inquiry Form)', desc: 'Inquiry pipeline', icon: Inbox, roles: ['admin', 'staff'] },
  { suffix: '/messages', label: 'Contact', desc: 'Form messages', icon: Mail, roles: ['admin', 'staff'] },
  { suffix: '/projects', label: 'Projects', desc: 'Milestones & phases', icon: FolderKanban, roles: ['admin', 'staff', 'supervisor'] },
  { suffix: '/resources', label: 'Resources', desc: 'Workers & equipment', icon: Truck, roles: ['admin', 'staff'] },
  { suffix: '/field', label: 'Field Logs', desc: 'Supervisor site updates', icon: HardHat, roles: ['admin', 'staff'] },
  { suffix: '/field', label: 'Check-in', desc: 'Post site progress', icon: HardHat, roles: ['supervisor'] },
  { suffix: '/portfolio', label: 'Portfolio', desc: 'Public showcase', icon: Images, roles: ['admin', 'staff', 'supervisor'] },
  { suffix: '/models', label: '3D Models', desc: 'Project previews', icon: Box, roles: ['admin', 'staff'] },
  { to: '/track', label: 'Track Preview', desc: 'Client ID lookup', icon: ExternalLink, roles: ['admin', 'staff'] },
  { suffix: '/staff', label: 'Staff', desc: 'Team access', icon: UserCog, roles: ['admin'] },
];

export default function QuickActions() {
  const { user } = useAuth();
  const base = roleHome(user?.role);
  const visible = actions
    .filter((a) => a.roles.includes(user?.role))
    .map((a) => ({ ...a, to: a.to ?? `${base}${a.suffix}` }));

  return (
    <div className="card-compact mt-6">
      <h2 className="dash-section-title">Quick actions</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.to + action.label}
              to={action.to}
              title={action.desc}
              className="flex items-center gap-2.5 rounded-lg border border-white/10 px-3 py-2.5 transition hover:border-sanilvo-400/40 hover:bg-sanilvo-500/10"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sanilvo-500/15 text-sanilvo-300">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-100">{action.label}</p>
                <p className="truncate text-[11px] text-slate-500">{action.desc}</p>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
