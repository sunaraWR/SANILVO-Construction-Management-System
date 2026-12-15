/**
 * Shared search + optional chip filters for dashboard list pages.
 * Does not remove data — only filters what is shown.
 */
export default function DashboardListToolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search…',
  filters = [],
  filterValue,
  onFilterChange,
  resultCount,
  totalCount,
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <input
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={searchPlaceholder}
        className="input-field max-w-md flex-1 py-2 text-sm"
        aria-label="Search list"
      />
      {filters.length > 0 && (
        <div className="flex flex-wrap rounded-lg border border-white/10 bg-slate-950/40 p-0.5">
          {filters.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => onFilterChange(opt.key)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                filterValue === opt.key
                  ? 'bg-sanilvo-500/25 text-sanilvo-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
              {typeof opt.count === 'number' ? ` (${opt.count})` : ''}
            </button>
          ))}
        </div>
      )}
      {typeof resultCount === 'number' && typeof totalCount === 'number' && (
        <p className="text-xs text-slate-500">
          Showing {resultCount} of {totalCount}
        </p>
      )}
    </div>
  );
}
