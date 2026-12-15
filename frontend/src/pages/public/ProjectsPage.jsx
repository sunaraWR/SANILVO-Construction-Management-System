import './projects.css';
import { useEffect, useMemo, useState } from 'react';

import { Link, useSearchParams } from 'react-router-dom';

import LazyModelViewer from '../../components/LazyModelViewer';
import { resolveProjectModelKey } from '../../components/projectModelKeys';

import ImageLightbox from '../../components/ImageLightbox';
import InteriorWalkthrough, { buildWalkthroughImages } from '../../components/InteriorWalkthrough';

import PhotoGalleryCarousel from '../../components/PhotoGalleryCarousel';

import ReviewCarousel from '../../components/ReviewCarousel';

import api from '../../services/api';
import { getMediaUrl } from '../../utils/mediaUrl';
import { DISCIPLINES, SERVICE_DISCIPLINES, SERVICE_DISCIPLINE_ENTRIES } from '../../utils/constants';
import ErrorBoundary from '../../components/ErrorBoundary';

const mediaUrl = (url) => (url ? getMediaUrl(url) : url);



const disciplinePhase = {

  custom_build: 'structure',

  renovation: 'finishing',

  landscaping: 'handover',

  luxury_pool: 'foundation',

};

const PORTFOLIO_FILTERS = SERVICE_DISCIPLINE_ENTRIES?.length
  ? SERVICE_DISCIPLINE_ENTRIES
  : Object.entries(SERVICE_DISCIPLINES || {});

function getProjectGalleryItems(project) {
  if (!project) return [];

  if (project.gallerySections?.length) {
    return project.gallerySections.flatMap((section) =>
      (section.images || [])
        .filter(Boolean)
        .map((url, i) => ({
          url,
          caption: `${section.title || 'Gallery'} · Photo ${i + 1}`,
        }))
    );
  }

  const urls = (project.gallery?.length ? project.gallery : [project.image_url]).filter(Boolean);
  return urls.map((url, i) => ({
    url,
    caption: `${project.title || 'Project'} · Angle ${i + 1} of ${urls.length}`,
  }));
}

function hasPublic3dPreview(project) {
  if (!project) return false;
  if (project.model_url) return true;
  if (project.model_hidden) return false;
  return Boolean(resolveProjectModelKey(project));
}

export default function ProjectsPage() {

  const [searchParams, setSearchParams] = useSearchParams();

  const [portfolio, setPortfolio] = useState([]);

  const [reviews, setReviews] = useState([]);

  const [filter, setFilter] = useState(searchParams.get('discipline') || '');

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('');
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    const results = portfolio.filter(p => [p.title, p.description, p.location, DISCIPLINES[p.discipline]]
      .join(' ').toLowerCase().includes(term));
    if (sort) results.sort((a,b) => (sort === 'asc' ? 1 : -1) * String(a.title).localeCompare(String(b.title)));
    return results;
  }, [portfolio, query, sort]);

  const [selected, setSelected] = useState(null);

  const [lightbox, setLightbox] = useState(null);
  const [walkthrough, setWalkthrough] = useState(null);

  const [previewIndex, setPreviewIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Keep project filter in sync when arriving from Services dropdown (?discipline=...)
  useEffect(() => {
    const fromUrl = searchParams.get('discipline') || '';
    const valid =
      !fromUrl ||
      Object.prototype.hasOwnProperty.call(SERVICE_DISCIPLINES || {}, fromUrl);
    setFilter(valid ? fromUrl : '');
  }, [searchParams]);

  const applyFilter = (key) => {
    setFilter(key);
    if (key) {
      setSearchParams({ discipline: key }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(false);

    Promise.all([
      api.getPortfolio(filter || undefined),
      api.getReviews(filter || undefined).catch(() => []),
    ])
      .then(([p, r]) => {
        if (cancelled) return;
        setPortfolio(Array.isArray(p) ? p : []);
        setReviews(Array.isArray(r) && r.length ? r : []);
      })
      .catch(() => {
        if (cancelled) return;
        setPortfolio([]);
        setReviews([]);
        setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filter]);



  useEffect(() => {
    setPreviewIndex(0);
  }, [filter, portfolio.length]);

  const previewablePortfolio = useMemo(
    () => portfolio.filter(hasPublic3dPreview),
    [portfolio]
  );

  const activePreview = previewablePortfolio[previewIndex] || previewablePortfolio[0] || null;

  const goToPreview = (index, { scroll = true } = {}) => {
    if (!previewablePortfolio.length) return;
    const next =
      ((index % previewablePortfolio.length) + previewablePortfolio.length) %
      previewablePortfolio.length;
    setPreviewIndex(next);
    if (scroll) {
      document.getElementById('model-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const shiftPreview = (delta) => {
    goToPreview(previewIndex + delta, { scroll: false });
  };



  const sectionOffsets = useMemo(() => {
    if (!selected?.gallerySections?.length) return {};
    let offset = 0;
    return selected.gallerySections.reduce((acc, section) => {
      acc[section.title] = offset;
      offset += section.images.length;
      return acc;
    }, {});
  }, [selected]);



  const openLightbox = (project, startIndex = 0) => {
    const images = getProjectGalleryItems(project);
    setLightbox({ images, index: startIndex });
  };



  return (

    <>

      <div className="project-book">
        <section className="book-cover">
          <div>
            <p className="book-label">Sanilvo / Portfolio</p>
            <h1>Our projects</h1>
            <a href="#catalogue">Browse the collection ↓</a>
          </div>
          <img src="/portfolio/colombo-house-1.png" alt="Colombo house project" />
        </section>
        <div className="book-body" id="catalogue">
          <div className="book-tools">
            <label>Project type
              <select value={filter} onChange={e=>applyFilter(e.target.value)}>
                <option value="">All projects</option>
                {PORTFOLIO_FILTERS.map(([key,label])=><option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label>Search
              <input type="search" placeholder="Project name or keyword" value={query} onChange={e=>setQuery(e.target.value)} />
            </label>
            <label>Sort by
              <select value={sort} onChange={e=>setSort(e.target.value)}>
                <option value="">Portfolio order</option>
                <option value="asc">Name A-Z</option>
                <option value="desc">Name Z-A</option>
              </select>
            </label>
            <button onClick={()=>{applyFilter('');setQuery('');setSort('')}}>Reset</button>
          </div>
          {loading ? <p role="status">Loading projects...</p> : loadError ?
            <p role="alert">Projects are unavailable right now. <button className="underline" onClick={()=>window.location.reload()}>Try again</button></p> :
            <>
              <p className="book-count" role="status">{matches.length} {matches.length===1?'project':'projects'} · {matches.filter(hasPublic3dPreview).length} with 3D previews</p>
              {!matches.length && <p>No matches. Try another keyword or reset the filters.</p>}
              <div className="book-grid">
                {matches.map(project=>(
                  <button className="book-entry" key={project.id} onClick={()=>setSelected(project)}>
                    <span className="book-photo"><img src={mediaUrl(project.image_url || getProjectGalleryItems(project)[0]?.url)} alt="" loading="lazy" /></span>
                    <span className="book-label">{DISCIPLINES[project.discipline] || 'Project'}</span>
                    <strong>{project.title}<span aria-hidden="true">↗</span></strong>
                    <span className="line-clamp-2 text-sm text-slate-600">{project.description}</span>
                  </button>
                ))}
              </div>
            </>}
        </div>
        <div className="book-extras mx-auto max-w-7xl px-4 lg:px-8">
        {!loading && !loadError && <div className="p-6 text-white md:p-10">

          <h2 className="section-subtitle">Client Reviews</h2>

          <div className="mt-6">

            <ReviewCarousel reviews={reviews} variant="dark" wide />
            <Link className="mt-6 inline-block text-amber-300 underline" to="/track">Completed a project? Track it to leave a review</Link>

          </div>

        </div>}
        {previewablePortfolio.length > 0 && <div id="model-preview" className="mt-16 scroll-mt-28">

          <h2 className="section-title text-center text-white drop-shadow-md">3D Model Preview</h2>

          <p className="mx-auto mt-4 max-w-xl text-center text-white/90">

            Rotate and inspect architectural previews for each project. Use the arrows on the
            preview, or open a project gallery and tap View 3D Model Preview.

          </p>

          {activePreview ? (
            <>
              <div className="relative mx-auto mt-8 max-w-3xl overflow-hidden rounded-2xl border border-white/5 shadow-2xl">
                {previewablePortfolio.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => shiftPreview(-1)}
                      className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-slate-950/60 text-2xl leading-none text-white backdrop-blur-sm transition-all duration-200 hover:border-amber-500/50 hover:text-amber-400"
                      aria-label="Previous 3D preview"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftPreview(1)}
                      className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-slate-950/60 text-2xl leading-none text-white backdrop-blur-sm transition-all duration-200 hover:border-amber-500/50 hover:text-amber-400"
                      aria-label="Next 3D preview"
                    >
                      ›
                    </button>
                  </>
                )}
                <ErrorBoundary
                  message="3D preview could not load. Portfolio photos still work."
                >
                  <LazyModelViewer
                    phase={disciplinePhase[activePreview.discipline] || 'finishing'}
                    discipline={activePreview.discipline}
                    projectKey={resolveProjectModelKey(activePreview) || 'colombo_house'}
                    projectTitle={activePreview.title}
                    modelUrl={activePreview.model_url || null}
                    variant="dark"
                    className="h-96"
                    eagerLoad
                  />
                </ErrorBoundary>
              </div>

              <p className="mt-4 text-center font-display text-lg font-semibold text-white">
                {activePreview.title}
              </p>
              <p className="mt-1 text-center text-sm text-amber-400">
                {DISCIPLINES[activePreview.discipline]}
                {previewablePortfolio.length > 1 && (
                  <span className="text-slate-500">
                    {' '}
                    · {previewIndex + 1} of {previewablePortfolio.length}
                  </span>
                )}
              </p>
            </>
          ) : (
            <p className="mt-8 text-center text-slate-400">
              No 3D previews available for this filter yet.
            </p>
          )}

        </div>}
        </div>
        <div className="book-contact"><h2>Planning a project?</h2><Link to="/inquiry">Discuss your plans ↗</Link></div>
      </div>
      {selected && (

        <div

          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"

          onClick={() => setSelected(null)}

        >

          <div
            className="max-h-[90vh] max-w-4xl overflow-y-auto rounded-2xl border border-amber-500/25 bg-slate-950 p-6 text-slate-100 shadow-2xl ring-1 ring-white/10"
            onClick={(e) => e.stopPropagation()}
          >

            <h2 className="section-subtitle">{selected.title}</h2>

            <p className="mt-1 text-sm font-medium text-amber-400">{DISCIPLINES[selected.discipline]}</p>

            <p className="mt-3 leading-relaxed text-slate-200">{selected.description}</p>

            <div className="mt-5">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-amber-200/80">
                Project Details · All Angles
              </h3>
              {selected.gallerySections?.length ? (
                <div className="space-y-8">
                  {selected.gallerySections.map((section) => (
                    <div key={section.title}>
                      <h4 className="mb-3 font-display text-lg font-semibold text-white">
                        {section.title}
                      </h4>
                      <div className="flex gap-3 overflow-x-auto pb-2">
                        {section.images.map((url, i) => (
                            <button
                              key={`${selected.id}-${section.title}-${i}`}
                              type="button"
                              onClick={() => openLightbox(selected, sectionOffsets[section.title] + i)}
                              className="group shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10 transition hover:ring-2 hover:ring-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                              aria-label={`View ${section.title} photo ${i + 1} full size`}
                            >
                              <img
                                src={mediaUrl(url)}
                                alt={`${selected.title} — ${section.title} ${i + 1}`}
                                className="h-48 w-72 object-cover sm:h-56 sm:w-80"
                                loading="lazy"
                                decoding="async"
                              />
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  <PhotoGalleryCarousel
                    items={(selected.gallery?.length ? selected.gallery : [selected.image_url]).map(
                      (url, i) => ({
                        id: `${selected.id}-${i}`,
                        image_url: mediaUrl(url),
                        title: `Angle ${i + 1} of ${selected.gallery?.length || 1}`,
                        description: selected.title,
                      })
                    )}
                    autoPlayMs={0}
                    imageClassName="h-80 sm:h-[32rem]"
                  />
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {(selected.gallery?.length ? selected.gallery : [selected.image_url]).map(
                      (url, i) => (
                        <button
                          key={`${selected.id}-grid-${i}`}
                          type="button"
                          onClick={() => openLightbox(selected, i)}
                          className="group overflow-hidden rounded-lg ring-1 ring-white/10 transition hover:ring-2 hover:ring-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          aria-label={`View photo ${i + 1} full size`}
                        >
                          <img
                            src={mediaUrl(url)}
                            alt={`${selected.title} angle ${i + 1}`}
                            className="h-36 w-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        </button>
                      )
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {buildWalkthroughImages(selected, mediaUrl).length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setWalkthrough({
                      title: selected.title,
                      images: buildWalkthroughImages(selected, mediaUrl),
                    });
                    setSelected(null);
                  }}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
                >
                  Launch Interior Walkthrough
                </button>
              )}
              {hasPublic3dPreview(selected) && (
                <button
                  type="button"
                  onClick={() => {
                    const idx = previewablePortfolio.findIndex((p) => p.id === selected.id);
                    setSelected(null);
                    if (idx >= 0) goToPreview(idx);
                  }}
                  className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-medium text-amber-400 transition hover:bg-amber-500/20"
                >
                  View 3D Model Preview ↓
                </button>
              )}
              <button onClick={() => setSelected(null)} className="btn-amber">
                Close
              </button>
            </div>

          </div>

        </div>

      )}

      {walkthrough && (
        <InteriorWalkthrough
          projectTitle={walkthrough.title}
          images={walkthrough.images}
          onClose={() => setWalkthrough(null)}
        />
      )}

      {lightbox && (
        <ImageLightbox
          images={lightbox.images}
          index={lightbox.index}
          onClose={() => setLightbox(null)}
          onIndexChange={(nextIndex) =>
            setLightbox((prev) => ({
              ...prev,
              index: typeof nextIndex === 'function' ? nextIndex(prev.index) : nextIndex,
            }))
          }
        />
      )}

    </>

  );

}


