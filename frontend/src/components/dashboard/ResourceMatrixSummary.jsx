import {
  RESOURCE_GROUPS,
  RESOURCE_TYPES,
  getResourceGroupKey,
  normalizeResourceType,
} from '../../utils/constants';

export default function ResourceMatrixSummary({ resources, allocations }) {
  const normalized = resources.map((r) => ({ ...r, type: normalizeResourceType(r.type) }));

  const byGroup = Object.entries(RESOURCE_GROUPS).map(([groupKey, meta]) => {
    const items = normalized.filter((r) => getResourceGroupKey(r.type) === groupKey);
    const inUse = items.filter((r) => r.status === 'in_use').length;
    return {
      groupKey,
      label: meta.label,
      description: meta.description,
      total: items.length,
      inUse,
      available: items.length - inUse,
    };
  });

  return (
    <div className="mt-8 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {byGroup.map((group) => (
          <div key={group.groupKey} className="card">
            <p className="text-sm font-medium text-sanilvo-200">{group.label}</p>
            <p className="mt-1 text-[11px] leading-snug text-slate-500">{group.description}</p>
            <p className="mt-3 font-display text-2xl font-bold text-white">
              {group.inUse}
              <span className="text-lg text-slate-500"> / {group.total}</span>
            </p>
            <p className="text-xs text-slate-500">allocated / in use</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-sanilvo-400 transition-all"
                style={{ width: group.total ? `${(group.inUse / group.total) * 100}%` : '0%' }}
              />
            </div>
            <p className="mt-2 text-xs text-emerald-300/90">{group.available} available</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-white">Active allocations</p>
          <p className="text-sm text-slate-400">
            {allocations.length} scheduled across labor, materials, equipment & time
          </p>
        </div>
        {allocations.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">No resources scheduled — use the form above.</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {allocations.slice(0, 10).map((a) => (
              <span
                key={a.id}
                className="rounded-full border border-sanilvo-500/25 bg-sanilvo-500/10 px-3 py-1 text-xs font-medium text-sanilvo-200"
              >
                {a.identifier} → {a.project_title}
              </span>
            ))}
            {allocations.length > 10 && (
              <span className="text-xs text-slate-500">+{allocations.length - 10} more</span>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(RESOURCE_TYPES).map(([typeKey, meta]) => {
          const count = normalized.filter((r) => r.type === typeKey).length;
          if (count === 0) return null;
          return (
            <div
              key={typeKey}
              className="rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm"
            >
              <p className="font-medium text-slate-200">{meta.label}</p>
              <p className="mt-0.5 text-xs text-slate-500">{meta.examples}</p>
              <p className="mt-2 text-xs text-sanilvo-300">{count} registered</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
