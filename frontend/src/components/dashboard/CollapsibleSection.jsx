import { ChevronDown } from 'lucide-react';

export default function CollapsibleSection({
  title,
  summary,
  open,
  onToggle,
  children,
  className = '',
}) {
  return (
    <div className={`rounded-lg border border-white/10 bg-slate-950/30 ${className}`}>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition hover:bg-white/5"
      >
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-200">{title}</p>
          {summary && !open && (
            <p className="mt-0.5 truncate text-xs text-slate-500">{summary}</p>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {open && <div className="border-t border-white/10 px-3 py-3">{children}</div>}
    </div>
  );
}
