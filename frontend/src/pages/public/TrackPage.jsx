import { ReviewForm } from '../../components/ClientFeedback';
import { useState } from 'react';
import MilestoneTimeline from '../../components/MilestoneTimeline';
import LazyModelViewer from '../../components/LazyModelViewer';
import ErrorBoundary from '../../components/ErrorBoundary';
import { resolveTrackProjectModelKey } from '../../components/projectModelKeys';
import api from '../../services/api';
import { getMediaUrl } from '../../utils/mediaUrl';
import { DISCIPLINES, formatDateTime } from '../../utils/constants';

export default function TrackPage() {
  const [projectId, setProjectId] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!projectId.trim()) return;
    setLoading(true);
    setError('');
    setData(null);
    try {
      const result = await api.lookupProject(projectId.trim());
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
      <div className="page-shell max-w-3xl">
        <h1 className="section-title text-slate-900">Track Your Project</h1>
        <p className="page-lead text-slate-900">
          Enter the reference ID from your inquiry confirmation (e.g. LD-xxxx-xxxx). The same ID is
          used for tracking — no separate Project ID. No login required.
        </p>

        <form
          onSubmit={handleLookup}
          className="mt-10 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-4"
        >
          <input
            value={projectId}
            onChange={(e) => setProjectId(e.target.value.toUpperCase())}
            placeholder="e.g. LD-xxxx-xxxx"
            className="w-full flex-1 rounded-xl border border-stone-300 bg-white px-5 py-3.5 font-mono text-sm uppercase text-slate-900 placeholder-slate-600 transition-all duration-200 focus:border-amber-500/50 focus:outline-none focus:ring-1 focus:ring-sanilvo-600"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-bold tracking-wide text-slate-950 shadow-lg shadow-amber-500/10 transition-all duration-200 hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60 sm:shrink-0"
          >
            {loading ? 'Searching...' : 'Track'}
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-800">
            {error}
          </div>
        )}

        {data && (
          <div className="mt-10 space-y-8">
            <div className="rounded-lg border border-stone-300 bg-white p-6 text-slate-900 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-sm text-amber-800">{data.project.project_id}</p>
                  <h2 className="section-subtitle text-slate-900 mt-1">{data.project.title}</h2>
                  <p className="mt-1 text-sm text-slate-700">
                    {DISCIPLINES[data.project.discipline]} · Supervisor:{' '}
                    {data.project.supervisor_name || 'TBA'}
                  </p>
                </div>
                <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold capitalize text-amber-800">
                  {data.project.status}
                </span>
              </div>

              <div className="mt-8">
                <h3 className="mb-4 text-sm font-semibold uppercase text-slate-700">
                  Build Milestones
                </h3>
                <MilestoneTimeline currentPhase={data.project.current_phase} tone="sanilvo" />
              </div>
            </div>

            <ErrorBoundary message="3D preview could not load. Tracking details still work.">
              <LazyModelViewer
                phaseEngine
                phase={data.project.current_phase}
                discipline={data.project.discipline}
                projectKey={resolveTrackProjectModelKey(data.project) || 'colombo_house'}
                modelUrl={data.project.model_url ? getMediaUrl(data.project.model_url) : undefined}
                projectTitle={data.project.title}
                variant="dark"
                className="h-72"
                eagerLoad
              />
            </ErrorBoundary>

            <div className="rounded-lg border border-stone-300 bg-white p-6 text-slate-900 shadow-sm">
              <h3 className="font-semibold text-slate-900">Site Updates</h3>
              {data.updates.length === 0 ? (
                <p className="mt-4 text-sm text-slate-700">No updates posted yet.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {data.updates.map((update, index) => (
                    <div key={`${update.created_at}-${index}`} className="border-l-2 border-amber-400 pl-4">
                      <p className="text-sm text-slate-700">{update.description}</p>
                      {update.photo_url && (
                        <img
                          src={getMediaUrl(update.photo_url)}
                          alt="Site progress"
                          className="mt-2 max-h-48 rounded-lg object-cover"
                        />
                      )}
                      <p className="mt-1 text-xs text-slate-700">
                        {update.supervisor_name} · {formatDateTime(update.created_at)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {data.project.status === 'completed' && <ReviewForm projectId={data.project.project_id} />}
          </div>
        )}
      </div>
  );
}
