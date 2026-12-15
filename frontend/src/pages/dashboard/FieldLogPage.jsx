import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getMediaUrl } from '../../utils/mediaUrl';
import { formatDateTime } from '../../utils/constants';
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader';
import DashboardListToolbar from '../../components/dashboard/DashboardListToolbar';

function SupervisorCheckInForm({ projects, selectedProject, onProjectChange, onPosted }) {
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const fileInputRef = useRef(null);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  };

  const clearPhoto = () => {
    setPhoto(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProject || !description.trim()) return;

    setLoading(true);
    setStatus(null);
    try {
      const formData = new FormData();
      formData.append('project_id', selectedProject);
      formData.append('description', description);
      if (photo) formData.append('photo', photo);

      await api.postSiteUpdate(formData);
      setDescription('');
      clearPhoto();
      setStatus({
        type: 'success',
        message: photo
          ? 'Synced to office — update and photo saved successfully.'
          : 'Synced to office — update saved successfully.',
      });
      onPosted();
    } catch (err) {
      setStatus({
        type: 'error',
        message: `Sync failed — ${err.message}. Check your connection and try again.`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card mt-6 space-y-4">
      {status && (
        <div
          role="status"
          className={`rounded-lg border p-3 text-sm ${
            status.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-300'
          }`}
        >
          {status.message}
        </div>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium">Project</label>
        <select
          value={selectedProject}
          onChange={(e) => onProjectChange(e.target.value)}
          required
          className="input-field text-base"
        >
          <option value="">Select assigned project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title} ({p.project_id})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Site Update</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          rows={4}
          placeholder="Describe today's progress..."
          className="input-field text-base"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Job Site Photo (optional)</label>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handlePhotoChange}
          className="input-field text-base file:mr-3 file:rounded-md file:border-0 file:bg-sanilvo-500 file:px-3 file:py-1 file:text-white"
        />
        {photoPreview && (
          <div className="mt-3 flex items-center gap-3">
            <img
              src={photoPreview}
              alt="Selected site"
              className="h-20 w-20 rounded-lg object-cover"
            />
            <button
              type="button"
              onClick={clearPhoto}
              className="text-xs font-medium text-red-400 hover:underline"
            >
              Remove photo
            </button>
          </div>
        )}
        <p className="mt-1 text-xs text-slate-500">
          Tip: your phone camera opens directly for a quick site snap.
        </p>
      </div>

      <button
        type="submit"
        disabled={loading || !selectedProject}
        className="btn-amber w-full py-3 text-base disabled:opacity-60"
      >
        {loading ? 'Syncing to office…' : 'Post Site Update'}
      </button>
    </form>
  );
}

function FieldLogEntry({ entry, canManage, onUpdated, onDeleted }) {
  const [editing, setEditing] = useState(false);
  const [description, setDescription] = useState(entry.description);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setDescription(entry.description);
    setEditing(false);
    setPhoto(null);
    setPhotoPreview(null);
    setRemovePhoto(false);
  }, [entry.id, entry.description, entry.photo_url]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setPhoto(file);
    setRemovePhoto(false);
    setPhotoPreview(
      file ? URL.createObjectURL(file) : entry.photo_url ? getMediaUrl(entry.photo_url) : null
    );
  };

  const handleSave = async () => {
    if (!description.trim()) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('description', description.trim());
      if (photo) formData.append('photo', photo);
      else if (removePhoto) formData.append('remove_photo', 'true');
      await api.updateSiteUpdate(entry.id, formData);
      setEditing(false);
      onUpdated();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this supervisor field log permanently?')) return;
    try {
      await api.deleteSiteUpdate(entry.id);
      onDeleted();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="rounded-lg border border-white/10 bg-slate-900/30 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-sanilvo-300">
            Supervisor · {entry.supervisor_name}
          </p>
          <p className="mt-1 text-xs text-slate-500">{formatDateTime(entry.created_at)}</p>
        </div>
        {canManage && !editing && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="text-xs font-medium text-sanilvo-300 hover:underline"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="text-xs font-medium text-red-400 hover:underline"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="mt-3 space-y-3">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="input-field text-sm"
          />
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Photo</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="input-field text-sm file:mr-3 file:rounded-md file:border-0 file:bg-sanilvo-500 file:px-3 file:py-1 file:text-white"
            />
            {entry.photo_url && !photo && !removePhoto && (
              <button
                type="button"
                onClick={() => {
                  setRemovePhoto(true);
                  setPhotoPreview(null);
                }}
                className="mt-2 text-xs font-medium text-red-400 hover:underline"
              >
                Remove current photo
              </button>
            )}
          </div>
          {(photoPreview || (entry.photo_url && !removePhoto && !photo)) && (
            <img
              src={photoPreview || getMediaUrl(entry.photo_url)}
              alt="Site"
              className="max-h-48 w-full rounded-lg object-cover sm:w-auto"
            />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !description.trim()}
              className="btn-amber text-sm disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setDescription(entry.description);
                setPhoto(null);
                setPhotoPreview(null);
                setRemovePhoto(false);
              }}
              className="btn-amber-outline text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-3 text-sm text-slate-200">{entry.description}</p>
          {entry.photo_url && (
            <img
              src={getMediaUrl(entry.photo_url)}
              alt="Site"
              className="mt-3 max-h-48 w-full rounded-lg object-cover sm:w-auto"
            />
          )}
        </>
      )}
    </div>
  );
}

export default function FieldLogPage() {
  const { isSupervisor, isStaff, user } = useAuth();
  const canManageLogs = isStaff && !isSupervisor;
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [updates, setUpdates] = useState([]);
  const [loadingUpdates, setLoadingUpdates] = useState(false);
  const [logSearch, setLogSearch] = useState('');

  useEffect(() => {
    api.getProjects().then(setProjects).catch(() => setProjects([]));
  }, []);

  useEffect(() => {
    if (projects.length === 1 && !selectedProject) {
      setSelectedProject(String(projects[0].id));
    }
  }, [projects, selectedProject]);

  const loadUpdates = async (projectId) => {
    if (!projectId) {
      setUpdates([]);
      return;
    }
    setLoadingUpdates(true);
    try {
      const rows = await api.getSiteUpdates(projectId);
      setUpdates(rows);
    } catch {
      setUpdates([]);
    } finally {
      setLoadingUpdates(false);
    }
  };

  useEffect(() => {
    loadUpdates(selectedProject);
    setLogSearch('');
  }, [selectedProject]);

  const selectedProjectMeta = projects.find((p) => String(p.id) === String(selectedProject));

  const filteredUpdates = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return updates;
    return updates.filter((entry) => {
      const hay = [entry.description, entry.supervisor_name, formatDateTime(entry.created_at)]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [updates, logSearch]);

  return (
    <div>
      <DashboardPageHeader
        title={isSupervisor ? 'Site Check-in' : 'Supervisor Field Log'}
        description={
          isSupervisor
            ? 'Post daily progress updates and photos for your assigned projects.'
            : 'Review supervisor field logs uploaded from site. Office staff can edit or remove entries when needed — new logs are posted by supervisors only.'
        }
      />

      {!isSupervisor && (
        <div className="card mt-6">
          <label className="mb-1 block text-sm font-medium">Project</label>
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            className="input-field text-base"
          >
            <option value="">Select a project to view supervisor logs</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.project_id})
              </option>
            ))}
          </select>
          {selectedProjectMeta?.supervisor_name && (
            <p className="mt-2 text-sm text-slate-400">
              Assigned supervisor:{' '}
              <span className="text-slate-200">{selectedProjectMeta.supervisor_name}</span>
            </p>
          )}
        </div>
      )}

      {isSupervisor && (
        <SupervisorCheckInForm
          projects={projects}
          selectedProject={selectedProject}
          onProjectChange={setSelectedProject}
          onPosted={() => loadUpdates(selectedProject)}
        />
      )}

      {selectedProject && (
        <div className="card mt-6">
          <h2 className="dash-section-title">
            {isSupervisor ? 'Recent Updates' : 'Supervisor field logs'}
          </h2>
          {!loadingUpdates && updates.length > 0 && (
            <DashboardListToolbar
              search={logSearch}
              onSearchChange={setLogSearch}
              searchPlaceholder="Search logs by text or supervisor…"
              resultCount={filteredUpdates.length}
              totalCount={updates.length}
            />
          )}
          <div className="mt-4 space-y-3">
            {loadingUpdates ? (
              <p className="text-sm text-slate-400">Loading field logs…</p>
            ) : updates.length === 0 ? (
              <p className="text-sm text-slate-400">
                {isSupervisor
                  ? 'No updates yet — post your first site check-in above.'
                  : 'No supervisor field logs for this project yet.'}
              </p>
            ) : filteredUpdates.length === 0 ? (
              <p className="text-sm text-slate-400">No logs match your search.</p>
            ) : (
              filteredUpdates.map((entry) => (
                <FieldLogEntry
                  key={entry.id}
                  entry={entry}
                  canManage={
                    canManageLogs || (isSupervisor && entry.supervisor_id === user?.id)
                  }
                  onUpdated={() => loadUpdates(selectedProject)}
                  onDeleted={() => loadUpdates(selectedProject)}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
