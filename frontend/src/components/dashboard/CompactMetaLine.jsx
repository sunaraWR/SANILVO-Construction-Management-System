/** Inline metadata separated by dots — keeps list headers on one line. */
export default function CompactMetaLine({ items, className = '' }) {
  const visible = items.filter(Boolean);
  if (!visible.length) return null;
  return (
    <p className={`truncate text-xs text-slate-400 ${className}`}>
      {visible.map((item, index) => (
        <span key={index}>
          {index > 0 && <span className="mx-1.5 text-slate-600">·</span>}
          {item}
        </span>
      ))}
    </p>
  );
}
