const CONTENT_PATHS = [
  '/about',
  '/services',
  '/projects',
  '/inquiry',
  '/contact',
  '/track',
  '/staff/login',
];

/** Soft atmospheric still — 2nd pool image, muted under dark glass. */
const SOFT_IMAGE = '/slide-2.png';

/**
 * Route-aware page backgrounds:
 * - Home keeps its own full-page slider
 * - Public content + staff dashboard share soft pool image under dark glass
 */
export default function PageAtmosphere({ pathname }) {
  if (pathname === '/' || pathname === '/projects' || pathname.startsWith('/dashboard')) return null;

  const useSoft = CONTENT_PATHS.some(p => pathname === p || pathname.startsWith(p + '/'));
  if (!useSoft) return null;
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-slate-900" aria-hidden="true">
      <div className="absolute inset-0 bg-cover bg-center opacity-20" style={{ backgroundImage: 'url(' + SOFT_IMAGE + ')' }} />
    </div>
  );
}
