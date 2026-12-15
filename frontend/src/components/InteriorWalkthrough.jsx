import { useEffect, useState } from 'react';

/** US-18: immersive fullscreen interior / project visual walkthrough from gallery photos. */
export default function InteriorWalkthrough({ projectTitle, images = [], onClose }) {
  const [index, setIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + images.length) % images.length);
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % images.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [images.length, onClose]);

  useEffect(() => {
    if (!autoPlay || images.length <= 1) return undefined;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % images.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [autoPlay, images.length]);

  if (!images.length) return null;

  const current = images[index];
  const progress = ((index + 1) / images.length) * 100;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-gradient-to-b from-slate-950 via-[#0f172a] to-slate-950"
      role="dialog"
      aria-modal="true"
      aria-label={`Interior walkthrough — ${projectTitle}`}
    >
      <div className="flex items-center justify-between border-b border-amber-500/20 bg-slate-900/75 px-4 py-3 backdrop-blur-md sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400/90">
            Interior Visual Walkthrough
          </p>
          <h2 className="font-display text-lg font-bold text-slate-100 sm:text-xl">{projectTitle}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="rounded-lg border border-amber-500/30 bg-slate-950/50 px-3 py-1.5 text-xs font-medium text-amber-200/90 transition hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-amber-300"
          >
            {autoPlay ? 'Pause tour' : 'Auto-play'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-slate-950/60 text-2xl text-slate-200 transition hover:border-amber-500/40 hover:text-amber-300"
            aria-label="Close walkthrough"
          >
            ×
          </button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.06)_0%,_transparent_55%)] px-4 py-6">
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setIndex((i) => (i - 1 + images.length) % images.length)}
              className="absolute left-2 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-amber-500/25 bg-slate-950/70 text-3xl text-amber-100 backdrop-blur-sm transition hover:border-amber-500/50 hover:bg-amber-500/15 sm:left-6"
              aria-label="Previous room"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % images.length)}
              className="absolute right-2 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-amber-500/25 bg-slate-950/70 text-3xl text-amber-100 backdrop-blur-sm transition hover:border-amber-500/50 hover:bg-amber-500/15 sm:right-6"
              aria-label="Next room"
            >
              ›
            </button>
          </>
        )}

        <img
          key={current.url}
          src={current.url}
          alt={current.caption || projectTitle}
          className="max-h-[calc(100vh-11rem)] w-full max-w-6xl rounded-xl object-contain shadow-2xl ring-1 ring-amber-500/15 transition-opacity duration-500"
          decoding="async"
        />
      </div>

      <div className="border-t border-amber-500/15 bg-slate-900/80 px-4 py-4 backdrop-blur-md sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="h-1 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-400 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              {current.section && (
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-400/90">
                  {current.section}
                </p>
              )}
              <p className="text-sm text-slate-200">{current.caption}</p>
            </div>
            <p className="text-xs text-slate-500">
              Stop {index + 1} of {images.length} · Use arrow keys to navigate
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function buildWalkthroughImages(project, mediaUrl) {
  if (!project) return [];

  if (project.gallerySections?.length) {
    return project.gallerySections.flatMap((section) =>
      (section.images || [])
        .filter(Boolean)
        .map((url, i) => ({
          url: mediaUrl(url),
          caption: `${section.title || 'Interior'} · View ${i + 1}`,
          section: section.title,
        }))
    );
  }

  const urls = (project.gallery?.length ? project.gallery : [project.image_url]).filter(Boolean);
  return urls.map((url, i) => ({
    url: mediaUrl(url),
    caption: `${project.title || 'Project'} · Angle ${i + 1} of ${urls.length}`,
    section: i === 0 ? 'Entry' : 'Interior & detail',
  }));
}
