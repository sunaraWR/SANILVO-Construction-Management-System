export default function DashboardFilterTabs({ tabs, value, onChange, counts = {} }) {
  return (
    <div className="dash-filter-tabs" role="tablist">
      {tabs.map((tab) => {
        const active = value === tab.key;
        const count = counts[tab.key];
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={active ? 'dash-filter-tab dash-filter-tab-active' : 'dash-filter-tab'}
          >
            {tab.label}
            {count != null && (
              <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-white/20' : 'bg-white/10'}`}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
