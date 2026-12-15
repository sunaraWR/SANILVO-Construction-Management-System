export default function DashboardEmptyState({ title, description, action }) {
  return (
    <div className="card mt-8 text-center">
      <p className="font-medium text-slate-200">{title}</p>
      {description && <p className="mt-2 text-sm text-slate-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
