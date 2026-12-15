import { useEffect, useState } from 'react';
import api from '../services/api';
import PhotoGalleryCarousel from './PhotoGalleryCarousel';
import ReviewCarousel from './ReviewCarousel';

export default function ServiceReviewGallery({ discipline }) {
  const [reviews, setReviews] = useState([]);
  const [gallery, setGallery] = useState([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.getReviews(discipline).catch(() => []),
      api.getPortfolio(discipline).catch(() => []),
    ]).then(([r, g]) => {
      if (cancelled) return;
      setReviews(Array.isArray(r) ? r : []);
      setGallery(Array.isArray(g) ? g : []);
    });
    return () => {
      cancelled = true;
    };
  }, [discipline]);

  if (gallery.length === 0 && reviews.length === 0) return null;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
      {gallery.length > 0 && (
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-700">
            Photo Gallery
          </h3>
          <div className="flex flex-1 flex-col">
            <PhotoGalleryCarousel items={gallery} imageClassName="h-56 sm:h-64 lg:h-full lg:min-h-[16rem]" />
          </div>
        </div>
      )}
      {reviews.length > 0 && (
        <div className="flex min-w-0 flex-1 flex-col rounded-xl border border-stone-300 bg-white p-6 text-slate-700">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            Client Reviews
          </h3>
          <div className="mt-3 flex flex-1 flex-col">
            <ReviewCarousel reviews={reviews} variant="light" />
          </div>
        </div>
      )}
    </div>
  );
}
