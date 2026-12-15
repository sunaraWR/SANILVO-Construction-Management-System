import { useEffect, useState } from 'react';

import { getMediaUrl } from '../utils/mediaUrl';

export default function PhotoGalleryCarousel({
  items = [],
  autoPlayMs = 5000,
  className = '',
  imageClassName = 'h-64 sm:h-72',
  onSelect,
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [items]);

  useEffect(() => {
    if (items.length <= 1 || !autoPlayMs) return undefined;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % items.length);
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [items.length, autoPlayMs]);

  useEffect(() => {
    if (items.length <= 1) return;
    const next = items[(index + 1) % items.length]?.image_url;
    if (!next) return;
    const img = new Image();
    img.src = next;
  }, [index, items]);

  if (items.length === 0) return null;

  const current = items[index];
  const go = (dir) => setIndex((i) => (i + dir + items.length) % items.length);

  return (
    <div className={`relative overflow-hidden rounded-xl bg-stone-900 ${className}`}>
      <button
        type="button"
        className="relative block w-full text-left"
        onClick={() => onSelect?.(current)}
        aria-label={onSelect ? `Open details for ${current.title || 'project'}` : undefined}
      >
        <img
          key={current.id ?? index}
          src={getMediaUrl(current.image_url)}
          alt={current.title || 'Project photo'}
          className={`w-full object-cover ${imageClassName}`}
          decoding="async"
          fetchPriority="high"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-4 pt-12">
          {current.title && (
            <p className="font-display text-lg font-bold text-white">{current.title}</p>
          )}
          {current.description && (
            <p className="mt-1 line-clamp-2 text-sm text-white/85">{current.description}</p>
          )}
          {onSelect && (
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-amber-300">
              Click for project details &amp; all photos
            </p>
          )}
        </div>
      </button>

      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
            className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70"
            aria-label="Previous photo"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
            className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70"
            aria-label="Next photo"
          >
            ›
          </button>
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
            {items.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(i);
                }}
                aria-label={`Go to photo ${i + 1}`}
                className={`h-2 rounded-full transition ${
                  i === index ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
