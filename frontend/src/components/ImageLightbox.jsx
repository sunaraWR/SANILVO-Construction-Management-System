import { useEffect } from 'react';

export default function ImageLightbox({ images = [], index = 0, onClose, onIndexChange }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onIndexChange((index - 1 + images.length) % images.length);
      if (e.key === 'ArrowRight') onIndexChange((index + 1) % images.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [images.length, index, onClose, onIndexChange]);

  if (!images.length) return null;

  const current = images[index];
  const go = (dir) => onIndexChange((index + dir + images.length) % images.length);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-2xl text-white backdrop-blur transition hover:bg-white/20"
        aria-label="Close photo viewer"
      >
        ×
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
            className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white backdrop-blur transition hover:bg-white/20 sm:left-6"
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
            className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white backdrop-blur transition hover:bg-white/20 sm:right-6"
            aria-label="Next photo"
          >
            ›
          </button>
        </>
      )}

      <div className="flex max-h-full max-w-5xl flex-col items-center" onClick={(e) => e.stopPropagation()}>
        <img
          key={current.url}
          src={current.url}
          alt={current.caption || 'Project photo'}
          className="max-h-[78vh] w-auto max-w-full rounded-lg object-contain"
          decoding="async"
        />
        <div className="mt-4 text-center">
          {current.caption && <p className="text-sm font-medium text-white">{current.caption}</p>}
          {images.length > 1 && (
            <p className="mt-1 text-xs text-white/60">
              {index + 1} of {images.length}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
