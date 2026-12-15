import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { DISCIPLINES, roleHome } from '../../utils/constants';
import { getMediaUrl } from '../../utils/mediaUrl';
import { resolveProjectModelKey } from '../../components/projectModelKeys';
import DashboardListToolbar from '../../components/dashboard/DashboardListToolbar';
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader';
function previewLabel(project) {
  if (project.model_url) {
    return project.model_url.split('/').pop();
  }
  const key = resolveProjectModelKey(project);
  if (key) {
    return `Built-in preview (${key.replace(/_/g, ' ')})`;
  }
  return null;
}

function previewBadge(project) {
  if (project.model_url) {
    return { text: 'Custom 3D', className: 'bg-emerald-500/15 text-emerald-300' };
  }
  if (project.model_hidden) {
    return { text: '3D hidden', className: 'bg-slate-500/20 text-slate-400' };
  }
  if (resolveProjectModelKey(project)) {
    return { text: 'Built-in 3D', className: 'bg-sanilvo-500/15 text-sanilvo-300' };
  }
  return null;
}

export default function ModelPreviewsPage() {
  const { user } = useAuth();
  const portfolioPath = `${roleHome(user?.role)}/portfolio`;
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [status, setStatus] = useState(null);
  const [search, setSearch] = useState('');
  const fileRefs = useRef({});

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.getPortfolio();
      setProjects(data);
    } catch {
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (projectId, file) => {
    if (!file) return;
    setBusyId(projectId);
    setStatus(null);
    try {
      const formData = new FormData();
      formData.append('model', file);
      await api.uploadPortfolioModel(projectId, formData);
      setStatus({ type: 'success', message: '3D model uploaded successfully.' });
      await load();
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setBusyId(null);
      if (fileRefs.current[projectId]) fileRefs.current[projectId].value = '';
    }
  };

  const handleRemove = async (project) => {
    const hasCustomFile = Boolean(project.model_url);
    const hasBuiltIn = Boolean(resolveProjectModelKey(project));

    if (hasCustomFile) {
      if (
        !window.confirm(
          'Remove the custom 3D model file? The built-in preview will be used on the public site again (unless you hid it).'
        )
      ) {
        return;
      }
      setBusyId(project.id);
      setStatus(null);
      try {
        await api.deletePortfolioModel(project.id);
        setStatus({ type: 'success', message: 'Custom 3D model removed.' });
        await load();
      } catch (err) {
        setStatus({ type: 'error', message: err.message });
      } finally {
        setBusyId(null);
      }
      return;
    }

    if (hasBuiltIn) {
      if (
        !window.confirm(
          'Hide the built-in 3D preview on the public Portfolio page? You can restore it later.'
        )
      ) {
        return;
      }
      setBusyId(project.id);
      setStatus(null);
      try {
        await api.setPortfolioModelHidden(project.id, true);
        setStatus({ type: 'success', message: 'Built-in 3D preview hidden on the public site.' });
        await load();
      } catch (err) {
        setStatus({ type: 'error', message: err.message });
      } finally {
        setBusyId(null);
      }
    }
  };

  const handleRestore = async (projectId) => {
    setBusyId(projectId);
    setStatus(null);
    try {
      await api.setPortfolioModelHidden(projectId, false);
      setStatus({ type: 'success', message: 'Built-in 3D preview restored on the public site.' });
      await load();
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => {
      const hay = [p.title, DISCIPLINES[p.discipline] || p.discipline, previewLabel(p)]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [projects, search]);

  return (
    <div>
      <DashboardPageHeader
        title="3D Model Previews"
        description={
          <>
            Manage 3D previews for each portfolio project. Use <strong className="text-sanilvo-300">Replace</strong>{' '}
            to upload a custom <span className="font-mono">.glb</span> /{' '}
            <span className="font-mono">.gltf</span>, and <strong className="text-sanilvo-300">Remove</strong> to
            delete a custom file or hide the preview on the public site.
          </>
        }
        action={
          <Link to={portfolioPath} className="btn-amber shrink-0 text-sm">
            Add Portfolio Project for 3D
          </Link>
        }
      />

      {status && (
        <div
          className={`mt-4 rounded-lg border p-3 text-sm ${
            status.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-300'
          }`}
        >
          {status.message}
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-slate-400">Loading portfolio projects...</p>
      ) : projects.length === 0 ? (
        <div className="mt-8 rounded-lg border border-white/10 bg-white/5 p-6 text-center">
          <p className="text-sm text-slate-400">No portfolio projects yet — add one to manage 3D previews.</p>
          <Link to={portfolioPath} className="btn-amber mt-4 inline-block text-sm">
            Add Portfolio Project for 3D
          </Link>
        </div>
      ) : (
        <>
          <DashboardListToolbar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search projects by title or discipline…"
            resultCount={filteredProjects.length}
            totalCount={projects.length}
          />
          {filteredProjects.length === 0 ? (
            <p className="mt-6 text-sm text-slate-400">No projects match your search.</p>
          ) : (
        <div className="mt-6 space-y-3">
          {filteredProjects.map((project) => {
            const label = previewLabel(project);
            const badge = previewBadge(project);
            const hasCustomFile = Boolean(project.model_url);
            const hasBuiltIn = Boolean(resolveProjectModelKey(project));
            const hasSitePreview = hasBuiltIn || hasCustomFile;
            const isHidden = Boolean(project.model_hidden);
            const canRemove = hasCustomFile || (hasBuiltIn && !isHidden);
            const canRestore = isHidden && hasBuiltIn && !hasCustomFile;
            const isBusy = busyId === project.id;

            return (
              <div key={project.id} className="card flex flex-col gap-4 sm:flex-row sm:items-center">
                <img
                  src={getMediaUrl(project.image_url)}
                  alt={project.title}
                  className="h-24 w-full rounded-lg object-cover sm:h-20 sm:w-28"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="dash-section-title">{project.title}</h2>
                    {badge && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${badge.className}`}
                      >
                        {badge.text}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-sanilvo-300">{DISCIPLINES[project.discipline]}</p>
                  <p className="mt-2 text-xs text-slate-400">
                    {hasCustomFile ? (
                      <>
                        Custom file:{' '}
                        <a
                          href={getMediaUrl(project.model_url)}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-sanilvo-300 underline"
                        >
                          {label}
                        </a>
                      </>
                    ) : isHidden && hasBuiltIn ? (
                      <span className="text-slate-500">
                        Built-in preview hidden on public site — click Restore to show again.
                      </span>
                    ) : label ? (
                      <span className="text-slate-300">{label}</span>
                    ) : (
                      'No 3D preview on the public site yet — upload a custom .glb/.gltf file.'
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={(el) => {
                      fileRefs.current[project.id] = el;
                    }}
                    type="file"
                    accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                    className="hidden"
                    onChange={(e) => handleUpload(project.id, e.target.files?.[0])}
                  />
                  {hasSitePreview ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => fileRefs.current[project.id]?.click()}
                        title={
                          hasCustomFile
                            ? 'Choose a new custom .glb/.gltf file'
                            : 'Replace the built-in preview with a custom .glb/.gltf file'
                        }
                        className="rounded-lg border border-sanilvo-400/40 px-3 py-2 text-sm font-medium text-sanilvo-300 transition hover:border-sanilvo-400 hover:bg-sanilvo-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isBusy ? 'Working...' : 'Replace'}
                      </button>
                      {canRestore ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRestore(project.id)}
                          title="Show built-in 3D preview on the public site again"
                          className="rounded-lg border border-emerald-500/40 px-3 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Restore
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy || !canRemove}
                          onClick={() => handleRemove(project)}
                          title={
                            hasCustomFile
                              ? 'Delete custom file — built-in preview is used again'
                              : 'Hide built-in preview on the public Portfolio page'
                          }
                          className="rounded-lg border border-red-500/30 px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Remove
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => fileRefs.current[project.id]?.click()}
                      title="Upload a custom .glb or .gltf for this project"
                      className="btn-amber text-sm disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {isBusy ? 'Working...' : 'Upload Model'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
          )}
        </>
      )}
    </div>
  );
}
