export const DISCIPLINES = {
  custom_build: 'Custom Builds',
  renovation: 'Interior Design',
  landscaping: 'Landscape Architecture',
  luxury_pool: 'Luxury Pool Installations',
  other: 'Other',
};

/** Portfolio / services / project forms — excludes inquiry-only `other`. Keep explicit (never derive only). */
export const SERVICE_DISCIPLINES = {
  custom_build: DISCIPLINES.custom_build,
  renovation: DISCIPLINES.renovation,
  landscaping: DISCIPLINES.landscaping,
  luxury_pool: DISCIPLINES.luxury_pool,
};

export const SERVICE_DISCIPLINE_ENTRIES = Object.entries(SERVICE_DISCIPLINES);

export function getDisciplineLabel(discipline, disciplineCustom) {
  if (discipline === 'other') return disciplineCustom?.trim() || DISCIPLINES.other;
  return DISCIPLINES[discipline] || discipline;
}

export const BUDGET_BRACKETS = {
  under_5m: 'Under LKR 5 Million',
  '5m_15m': 'LKR 5M – 15M',
  '15m_30m': 'LKR 15M – 30M',
  over_30m: 'Over LKR 30 Million',
};

export const LEAD_STATUSES = {
  new: 'New',
  contacted: 'Contacted',
  quoted: 'Quoted',
  won: 'Won',
  lost: 'Lost',
};

export const PROJECT_PHASES = [
  'planning',
  'foundation',
  'structure',
  'mep',
  'finishing',
  'handover',
];

export const PHASE_LABELS = {
  planning: 'Planning',
  foundation: 'Foundation',
  structure: 'Structure',
  mep: 'MEP',
  finishing: 'Finishing',
  handover: 'Handover',
};

export const RESOURCE_GROUPS = {
  labor: {
    label: 'Labor Resources',
    description: 'Skilled trades, general labor, and professional staff',
  },
  materials: {
    label: 'Material Resources',
    description: 'Raw supplies and finished products delivered to site',
  },
  equipment: {
    label: 'Equipment & Tools',
    description: 'Heavy plant, hand tools, and safety gear',
  },
  financial_time: {
    label: 'Financial & Time',
    description: 'Budget capital (payroll, permits, supplies) and milestone schedule',
  },
  other: {
    label: 'Other',
    description: 'Resources that do not fit the categories above',
  },
};

/** @type {Record<string, { label: string, group: keyof typeof RESOURCE_GROUPS, examples: string }>} */
export const RESOURCE_TYPES = {
  labor_skilled: {
    label: 'Skilled Trades',
    group: 'labor',
    examples: 'Electricians, plumbers, carpenters',
  },
  labor_general: {
    label: 'General Labor & Operators',
    group: 'labor',
    examples: 'Laborers, machine operators',
  },
  labor_professional: {
    label: 'Professionals',
    group: 'labor',
    examples: 'Architects, engineers, project managers',
  },
  material_raw: {
    label: 'Raw Materials',
    group: 'materials',
    examples: 'Concrete, steel, timber, bricks',
  },
  material_finished: {
    label: 'Finished Products',
    group: 'materials',
    examples: 'Windows, doors, fixtures',
  },
  equipment_heavy: {
    label: 'Heavy Machinery',
    group: 'equipment',
    examples: 'Cranes, excavators, bulldozers',
  },
  equipment_tools: {
    label: 'Hand Tools & PPE',
    group: 'equipment',
    examples: 'Power drills, saws, safety gear',
  },
  financial_budget: {
    label: 'Budget Allocation',
    group: 'financial_time',
    examples: 'Payroll, permits, materials spend — e.g. LKR 5M–15M project capital',
  },
  schedule_milestone: {
    label: 'Schedule / Milestone',
    group: 'financial_time',
    examples: 'Time allocated to finish phases without delay',
  },
  other: {
    label: 'Other',
    group: 'other',
    examples: 'Sub-contractor, specialist hire, or anything not listed',
  },
};

/** Maps legacy DB values from earlier sprints */
export const LEGACY_RESOURCE_TYPES = {
  machinery: 'equipment_heavy',
  equipment: 'equipment_tools',
  labor_crew: 'labor_general',
};

export function normalizeResourceType(type) {
  return LEGACY_RESOURCE_TYPES[type] || type;
}

export function getResourceTypeLabel(type) {
  const key = normalizeResourceType(type);
  return RESOURCE_TYPES[key]?.label || 'Other';
}

/** Category column — includes custom text when type is Other */
export function getResourceCategoryDisplay(type, typeCustom) {
  const key = normalizeResourceType(type);
  if (key === 'other' && typeCustom?.trim()) {
    return typeCustom.trim();
  }
  return getResourceTypeLabel(type);
}

export function getResourceGroupKey(type) {
  const key = normalizeResourceType(type);
  return RESOURCE_TYPES[key]?.group || 'other';
}

export function getResourceGroupLabel(type) {
  return RESOURCE_GROUPS[getResourceGroupKey(type)]?.label || 'Resources';
}

export const RESOURCE_GROUP_TABS = [
  { key: 'all', label: 'All' },
  ...Object.entries(RESOURCE_GROUPS).map(([key, meta]) => ({ key, label: meta.label })),
];

export const RESOURCE_STATUS_LABELS = {
  available: 'Available',
  in_use: 'In Use',
  maintenance: 'Maintenance',
};

export const NAV_ICONS = {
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

export const ROLE_NAV_GROUPS = {
  admin: [
    {
      label: 'Overview',
      items: [{ to: '/dashboard/admin', label: 'Dashboard', end: true, icon: 'overview' }],
    },
    {
      label: 'Clients',
      items: [
        { to: '/dashboard/admin/leads', label: 'Leads (Inquiry Form)', hint: 'Pipeline from the public Inquiry Form', icon: 'leads' },
        { to: '/dashboard/admin/messages', label: 'Contact', hint: 'Contact Inbox', icon: 'messages' },
      ],
    },
    {
      label: 'Operations',
      items: [
        { to: '/dashboard/admin/projects', label: 'Projects', hint: 'Active Projects', icon: 'projects' },
        { to: '/dashboard/admin/resources', label: 'Resources', hint: 'Resource Matrix', icon: 'resources' },
        { to: '/dashboard/admin/field', label: 'Field Logs', hint: 'Supervisor Field Log', icon: 'field' },
      ],
    },
    {
      label: 'Showcase',
      items: [
        { to: '/dashboard/admin/portfolio', label: 'Portfolio', icon: 'portfolio' },
        { to: '/dashboard/admin/models', label: '3D Models', icon: 'models' },
      ],
    },
    {
      label: 'Admin',
      items: [{ to: '/dashboard/admin/staff', label: 'Staff & Access', icon: 'staff' }],
    },
    {
      label: 'Account',
      items: [{ to: '/dashboard/admin/profile', label: 'Profile', icon: 'profile' }],
    },
  ],
  staff: [
    {
      label: 'Overview',
      items: [{ to: '/dashboard/operations', label: 'Dashboard', end: true, icon: 'overview' }],
    },
    {
      label: 'Clients',
      items: [
        { to: '/dashboard/operations/leads', label: 'Leads (Inquiry Form)', hint: 'Pipeline from the public Inquiry Form', icon: 'leads' },
        { to: '/dashboard/operations/messages', label: 'Contact', hint: 'Contact Inbox', icon: 'messages' },
      ],
    },
    {
      label: 'Operations',
      items: [
        { to: '/dashboard/operations/projects', label: 'Projects', hint: 'Active Projects', icon: 'projects' },
        { to: '/dashboard/operations/resources', label: 'Resources', hint: 'Resource Matrix', icon: 'resources' },
        { to: '/dashboard/operations/field', label: 'Field Logs', hint: 'Supervisor Field Log', icon: 'field' },
      ],
    },
    {
      label: 'Showcase',
      items: [
        { to: '/dashboard/operations/portfolio', label: 'Portfolio', icon: 'portfolio' },
        { to: '/dashboard/operations/models', label: '3D Models', icon: 'models' },
      ],
    },
    {
      label: 'Account',
      items: [{ to: '/dashboard/operations/profile', label: 'Profile', icon: 'profile' }],
    },
  ],
  supervisor: [
    {
      label: 'Field',
      items: [
        { to: '/dashboard/supervisor', label: 'Dashboard', end: true, icon: 'overview' },
        { to: '/dashboard/supervisor/projects', label: 'Projects', hint: 'My Projects', icon: 'projects' },
        { to: '/dashboard/supervisor/field', label: 'Check-in', hint: 'Site Check-in', icon: 'field' },
      ],
    },
    {
      label: 'Account',
      items: [{ to: '/dashboard/supervisor/profile', label: 'Profile', icon: 'profile' }],
    },
  ],
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateStr) =>
  new Date(dateStr).toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const ROLE_WORKSPACES = {
  admin: {
    label: 'Administrator',
    badge: 'Admin Console',
    title: 'Administration Console',
    description: 'Full control over staff access, projects, resources, and company operations.',
  },
  staff: {
    label: 'Management / Technical Staff',
    badge: 'Operations Desk',
    title: 'Operations Workstation',
    description: 'Manage leads, projects, resource planning, and client communications.',
  },
  supervisor: {
    label: 'On-Site Supervisor',
    badge: 'Field Portal',
    title: 'Field Supervisor Portal',
    description: 'View assigned projects and post daily site updates with photos.',
  },
};

// Each role has its own separate dashboard area (RBAC).
export const ROLE_HOME = {
  admin: '/dashboard/admin',
  staff: '/dashboard/operations',
  supervisor: '/dashboard/supervisor',
};

export function roleHome(role) {
  return ROLE_HOME[role] || '/dashboard/operations';
}

// Navigation shown inside each role's area — see ROLE_NAV_GROUPS below.
