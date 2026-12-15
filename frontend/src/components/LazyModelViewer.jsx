import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import ErrorBoundary from './ErrorBoundary';
import { isWebGLAvailable } from '../utils/webgl';

const ModelViewer = lazy(() => import('./ModelViewer'));

function ModelFallback({ className, variant = 'light', message = 'Loading 3D viewer...' }) {
  const isDark = variant === 'dark';
  return (
    <div
      className={`flex flex-col items-center justify-center ${
        isDark
          ? 'rounded-none border-0 bg-slate-950/40'
          : 'rounded-xl border border-stone-200 bg-gradient-to-b from-sky-100 to-sanilvo-50'
      } ${className || 'h-80'}`}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
      <p className={`mt-3 text-sm ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>{message}</p>
      <p className={`mt-1 text-xs ${isDark ? 'text-slate-500' : 'text-stone-400'}`}>
        First load may take a few seconds
      </p>
    </div>
  );
}

function ModelErrorFallback({ className, variant = 'light' }) {
  const isDark = variant === 'dark';
  return (
    <div
      className={`flex flex-col items-center justify-center px-4 text-center ${
        isDark
          ? 'rounded-none border-0 bg-slate-950/40'
          : 'rounded-xl border border-stone-200 bg-gradient-to-b from-sky-100 to-sanilvo-50'
      } ${className || 'h-80'}`}
    >
      <p className={`text-sm font-medium ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
        3D preview unavailable on this device
      </p>
      <p className={`mt-2 text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
        Portfolio photos still work — try another browser if you need the interactive model.
      </p>
    </div>
  );
}

export default function LazyModelViewer(props) {
  const { className = 'h-80', variant = 'light', eagerLoad = false, ...viewerProps } = props;
  const containerRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(eagerLoad);
  const [inView, setInView] = useState(eagerLoad);
  const [webglOk] = useState(() => isWebGLAvailable());

  useEffect(() => {
    import('./ModelViewer');
  }, []);

  useEffect(() => {
    if (eagerLoad) {
      setShouldLoad(true);
      setInView(true);
    }
  }, [eagerLoad]);

  useEffect(() => {
    if (eagerLoad) return undefined;

    const el = containerRef.current;
    if (!el) return undefined;

    // Always allow load even if IntersectionObserver is missing
    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting;
        setInView(visible);
        if (visible) setShouldLoad(true);
      },
      { rootMargin: '160px', threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [eagerLoad]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        setInView(false);
        return;
      }
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const visible = rect.bottom > 0 && rect.top < window.innerHeight;
        setInView(visible);
        if (visible) setShouldLoad(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return (
    <div ref={containerRef} className={className}>
      {!webglOk ? (
        <ModelErrorFallback className="h-full w-full" variant={variant} />
      ) : (
      <ErrorBoundary
        fallback={<ModelErrorFallback className="h-full w-full" variant={variant} />}
        message="3D preview could not load."
      >
        {shouldLoad ? (
          <Suspense fallback={<ModelFallback className="h-full w-full" variant={variant} />}>
            <ModelViewer
              {...viewerProps}
              variant={variant}
              className="h-full w-full"
              active={inView && !document.hidden}
            />
          </Suspense>
        ) : (
          <ModelFallback className="h-full w-full" variant={variant} />
        )}
      </ErrorBoundary>
      )}
    </div>
  );
}
