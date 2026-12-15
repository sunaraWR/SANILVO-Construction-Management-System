export function DashboardCardSkeleton({ count = 4 }) {
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card animate-pulse space-y-3">
          <div className="h-6 w-16 rounded bg-white/10" />
          <div className="h-9 w-24 rounded bg-white/10" />
          <div className="h-4 w-32 rounded bg-white/10" />
        </div>
      ))}
    </div>
  );
}

export function DashboardTableSkeleton({ rows = 5 }) {
  return (
    <div className="card mt-8 animate-pulse space-y-3">
      <div className="h-5 w-40 rounded bg-white/10" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 rounded bg-white/5" />
      ))}
    </div>
  );
}

export default function DashboardLoading({ message = 'Loading…' }) {
  return <p className="mt-8 text-sm text-slate-400">{message}</p>;
}
