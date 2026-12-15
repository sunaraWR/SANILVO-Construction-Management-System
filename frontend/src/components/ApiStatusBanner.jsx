import { useEffect, useState } from 'react';
import API_BASE from '../utils/mediaUrl';

export default function ApiStatusBanner() {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(`${API_BASE}/api/health`, { signal: controller.signal });
        clearTimeout(timeout);
        if (!mounted) return;
        setStatus(res.ok ? 'online' : 'offline');
      } catch {
        if (mounted) setStatus('offline');
      }
    };
    check();
    const interval = setInterval(check, 30000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  if (status !== 'offline') return null;

  return (
    <div className="border-b border-amber-500/30 bg-amber-500/15 px-4 py-2 text-center text-sm text-amber-100">
      Backend API is not reachable. Start it with{' '}
      <code className="rounded bg-slate-950/50 px-1 text-amber-300">cd backend && npm run dev</code>
    </div>
  );
}
