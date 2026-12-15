import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../../services/api';
import { DISCIPLINES, SERVICE_DISCIPLINES } from '../../utils/constants';
import { getMediaUrl } from '../../utils/mediaUrl';
import DashboardListToolbar from '../../components/dashboard/DashboardListToolbar';
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader';
const emptyForm = {
  title: '',
  discipline: 'custom_build',
  description: '',
  image_url: '',
  gallery_urls: '',
  featured: true,
};

export default function PortfolioManagePage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [sectionedGallery, setSectionedGallery] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [search, setSearch] = useState('');
  const coverInputRef = useRef(null);
  const galleryInputRef = useRef(null);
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

  const startCreate = () => {
    setEditingId(null);
    setSectionedGallery(false);
    setForm(emptyForm);
    setShowForm(true);
    setStatus(null);
  };

  const startEdit = (project) => {
    setEditingId(project.id);
    // Prefer stored gallery_urls only — never flatten gallery_sections into the form
    // (saving flattened URLs would duplicate images on sectioned projects).
    let galleryLines = [];
    const raw = project.gallery_urls;
    if (Array.isArray(raw)) {
      galleryLines = raw;
    } else if (typeof raw === 'string' && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        galleryLines = Array.isArray(parsed) ? parsed : raw.split(/[\n,]/).map((u) => u.trim()).filter(Boolean);
      } catch {
        galleryLines = raw.split(/[\n,]/).map((u) => u.trim()).filter(Boolean);
      }
    } else if (!project.gallerySections?.length && Array.isArray(project.gallery)) {
      galleryLines = project.gallery;
    }

    setSectionedGallery(Boolean(project.gallerySections?.length));
    setForm({
      title: project.title || '',
      discipline: project.discipline || 'custom_build',
      description: project.description || '',
      image_url: project.image_url || '',
      gallery_urls: galleryLines
        .filter((url) => url && url !== project.image_url)
        .join('\n'),
      featured: Boolean(project.featured),
    });
    setShowForm(true);
    setStatus(null);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setSectionedGallery(false);
    setForm(emptyForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    const payload = {
      title: form.title.trim(),
      discipline: form.discipline,
      description: form.description.trim(),
      image_url: form.image_url.trim(),
      featured: form.featured,
    };
    if (!sectionedGallery || form.gallery_urls.trim()) {
      payload.gallery_urls = form.gallery_urls;
    }
    try {
      if (editingId) {
        await api.updatePortfolioProject(editingId, payload);
        setStatus({ type: 'success', message: 'Portfolio project updated.' });
      } else {
        await api.createPortfolioProject(payload);
        setStatus({ type: 'success', message: 'Portfolio project created.' });
      }
      cancelForm();
      await load();
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setStatus(null);
    try {
      const formData = new FormData();
      formData.append('images', file);
      const { urls } = await api.uploadPortfolioImages(formData);
      if (urls?.[0]) {
        setForm((prev) => ({ ...prev, image_url: urls[0] }));
        setStatus({ type: 'success', message: 'Cover image uploaded.' });
      }
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploadingGallery(true);
    setStatus(null);
    try {
      const formData = new FormData();
      [...files].forEach((file) => formData.append('images', file));
      const { urls } = await api.uploadPortfolioImages(formData);
      if (urls?.length) {
        const existing = form.gallery_urls
          .split(/[\n,]/)
          .map((u) => u.trim())
          .filter(Boolean);
        setForm((prev) => ({
          ...prev,
          gallery_urls: [...existing, ...urls].join('\n'),
        }));
        setStatus({ type: 'success', message: `${urls.length} gallery image(s) uploaded.` });
      }
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setUploadingGallery(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this portfolio project? This also removes any uploaded 3D model.')) {
      return;
    }
    setStatus(null);
    try {
      await api.deletePortfolioProject(id);
      setStatus({ type: 'success', message: 'Portfolio project deleted.' });
      if (editingId === id) cancelForm();
      await load();
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    }
  };

  const galleryPreviewUrls = form.gallery_urls
    .split(/[\n,]/)
    .map((u) => u.trim())
    .filter(Boolean);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => {
      const hay = [p.title, p.description, DISCIPLINES[p.discipline] || p.discipline]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [projects, search]);

  return (
    <div>
      <DashboardPageHeader
        title="Portfolio Projects"
        description="Create, edit, and delete public portfolio story cards. Upload photos with the file picker — they are saved on the server automatically."
        action={
          <button type="button" onClick={startCreate} className="btn-amber text-sm">
            Add Portfolio Project
          </button>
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

      {showForm && (
        <form onSubmit={handleSubmit} className="card mt-6 grid gap-4 sm:grid-cols-2">
          <h2 className="dash-section-title sm:col-span-2">
            {editingId ? 'Edit Portfolio Project' : 'New Portfolio Project'}
          </h2>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium">Title</label>
            <input
              className="input-field"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
              placeholder="e.g. Luxury Timber-Decked Pool Finish - Godagama, Sri Lanka"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Discipline</label>
            <select
              className="input-field"
              value={form.discipline}
              onChange={(e) => setForm({ ...form, discipline: e.target.value })}
            >
              {Object.entries(SERVICE_DISCIPLINES).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              />
              Featured on Portfolio
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium">Cover Image</label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={coverInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={handleCoverUpload}
              />
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => coverInputRef.current?.click()}
                className="rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/5 disabled:opacity-60"
              >
                {uploadingCover ? 'Uploading...' : 'Choose Cover Photo'}
              </button>
              {form.image_url && (
                <img
                  src={getMediaUrl(form.image_url)}
                  alt="Cover preview"
                  className="h-16 w-24 rounded-lg object-cover"
                />
              )}
            </div>
            <label className="mb-1 mt-3 block text-sm font-medium text-slate-400">Cover Image URL</label>
            <input
              className="input-field font-mono text-sm"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              required
              placeholder="/uploads/portfolio/… or /portfolio/example-1.png"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium">Gallery Images</label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={handleGalleryUpload}
              />
              <button
                type="button"
                disabled={uploadingGallery}
                onClick={() => galleryInputRef.current?.click()}
                className="rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/5 disabled:opacity-60"
              >
                {uploadingGallery ? 'Uploading...' : 'Choose Gallery Photos'}
              </button>
              <span className="text-xs text-slate-500">Select one or more images</span>
            </div>
            {galleryPreviewUrls.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {galleryPreviewUrls.map((url) => (
                  <img
                    key={url}
                    src={getMediaUrl(url)}
                    alt=""
                    className="h-14 w-20 rounded object-cover"
                  />
                ))}
              </div>
            )}
            <label className="mb-1 mt-3 block text-sm font-medium text-slate-400">Gallery Image URLs</label>
            <textarea
              className="input-field font-mono text-sm"
              rows={4}
              value={form.gallery_urls}
              onChange={(e) => setForm({ ...form, gallery_urls: e.target.value })}
              placeholder={'One URL per line, e.g.\n/uploads/portfolio/…\n/portfolio/example-2.png'}
            />
            {sectionedGallery && !form.gallery_urls.trim() && (
              <p className="mt-1 text-xs text-slate-500">
                This project uses a sectioned gallery — leave blank to keep existing photos, or add URLs to
                replace the flat gallery list only.
              </p>
            )}
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium">Description</label>
            <textarea
              className="input-field"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={saving} className="btn-amber disabled:opacity-60">
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Project'}
            </button>
            <button type="button" onClick={cancelForm} className="rounded-lg border px-4 py-2 text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-slate-400">Loading portfolio projects...</p>
      ) : projects.length === 0 ? (
        <p className="mt-8 text-sm text-slate-400">No portfolio projects yet. Add the first one.</p>
      ) : (
        <>
          <DashboardListToolbar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search portfolio by title or discipline…"
            resultCount={filteredProjects.length}
            totalCount={projects.length}
          />
          {filteredProjects.length === 0 ? (
            <p className="mt-6 text-sm text-slate-400">No portfolio projects match your search.</p>
          ) : (
        <div className="mt-6 space-y-3">
          {filteredProjects.map((project) => (
            <div key={project.id} className="card flex flex-col gap-4 sm:flex-row sm:items-start">
              <img
                src={getMediaUrl(project.image_url)}
                alt={project.title}
                className="h-28 w-full rounded-lg object-cover sm:h-24 sm:w-32"
              />
              <div className="min-w-0 flex-1">
                <h2 className="dash-section-title">{project.title}</h2>
                <p className="mt-1 text-xs text-sanilvo-300">{DISCIPLINES[project.discipline]}</p>
                <p className="mt-2 line-clamp-2 text-sm text-slate-300">{project.description}</p>
                <p className="mt-2 text-xs text-slate-500">
                  {(project.gallery?.length || 0)} gallery image(s)
                  {project.model_url ? ' · Custom 3D model attached' : ''}
                  {project.featured ? ' · Featured' : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(project)}
                  className="rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/5"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(project.id)}
                  className="rounded-lg border border-red-500/30 px-3 py-2 text-sm font-medium text-red-300 hover:bg-red-500/10"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
          )}
        </>
      )}
    </div>
  );
}
