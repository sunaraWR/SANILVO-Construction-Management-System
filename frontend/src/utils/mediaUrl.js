const API_BASE = import.meta.env.VITE_API_URL || '';

/**
 * Resolve media paths for display.
 * - `/uploads/*` are served by the API (use VITE_API_URL when set)
 * - `/portfolio/*` and other public assets stay on the frontend origin
 */
export function getMediaUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads/')) {
    return `${API_BASE}${path}`;
  }
  return path;
}

export default API_BASE;
