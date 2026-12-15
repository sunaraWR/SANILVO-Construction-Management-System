import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  DISCIPLINES,
  SERVICE_DISCIPLINES,
  PHASE_LABELS,
  PROJECT_PHASES,
  formatDate,
} from '../../utils/constants';
import MilestoneTimeline from '../../components/MilestoneTimeline';
import DashboardListToolbar from '../../components/dashboard/DashboardListToolbar';
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader';

const emptyProjectForm = {
  title: '',
  discipline: 'custom_build',
  location: '',
  start_date: '',
  end_date: '',
  supervisor_id: '',
  status: 'active',
};

export default function ProjectsPage() {
  const { isStaff, isSupervisor } = useAuth();
  const [projects, setProjects] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [form, setForm] = useState(emptyProjectForm);
  const [editForm, setEditForm] = useState(emptyProjectForm);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const load = () => {
    setLoading(true);
    Promise.all([
      api.getProjects(),
      isStaff ? api.getSupervisors().catch(() => []) : Promise.resolve([]),
    ])
      .then(([p, s]) => {
        setProjects(p);
        setSupervisors(s);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const updatePhase = async (id, phase) => {
    try {
      await api.updateProjectPhase(id, phase);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const assignSupervisor = async (projectId, supervisorId) => {
    try {
      await api.updateProject(projectId, {
        supervisor_id: supervisorId ? Number(supervisorId) : null,
      });
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const updateStatus = async (projectId, status) => {
    const project = projects.find((p) => p.id === projectId);
    let releaseAllocations = false;

    if (status === 'completed') {
      if (!window.confirm(`Mark "${project?.title || 'this project'}" as completed?`)) {
        load();
        return;
      }
      releaseAllocations = window.confirm(
        'Release all resource allocations for this project now? (Recommended — keeps the Resource Matrix clear.)'
      );
    }

    try {
      await api.updateProject(projectId, { status });
      if (status === 'completed' && releaseAllocations) {
        await api.releaseProjectAllocations(projectId);
      }
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const copyProjectId = async (projectId) => {
    try {
      await navigator.clipboard.writeText(projectId);
      setCopiedId(projectId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      alert(`Project ID: ${projectId}`);
    }
  };

  const startEdit = (project) => {
    setEditingId(project.id);
    setShowForm(false);
    setEditForm({
      title: project.title || '',
      discipline: project.discipline || 'custom_build',
      location: project.location || '',
      start_date: project.start_date ? project.start_date.slice(0, 10) : '',
      end_date: project.end_date ? project.end_date.slice(0, 10) : '',
      supervisor_id: project.supervisor_id ? String(project.supervisor_id) : '',
      status: project.status || 'active',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm(emptyProjectForm);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      await api.updateProject(editingId, {
        title: editForm.title.trim(),
        discipline: editForm.discipline,
        location: editForm.location.trim(),
        start_date: editForm.start_date || null,
        end_date: editForm.end_date || null,
        supervisor_id: editForm.supervisor_id ? Number(editForm.supervisor_id) : null,
        status: editForm.status,
      });
      cancelEdit();
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const removeProject = async (project) => {
    if (
      !window.confirm(
        `Remove project "${project.title}" (${project.project_id})?\n\nThis cannot be undone.`
      )
    ) {
      return;
    }
    try {
      await api.deleteProject(project.id);
      if (editingId === project.id) cancelEdit();
      load();
    } catch (err) {
      const msg = err.message || '';
      if (/allocation/i.test(msg)) {
        const releaseFirst = window.confirm(
          `${msg}\n\nRelease all resource allocations for this project and try again?`
        );
        if (releaseFirst) {
          try {
            await api.releaseProjectAllocations(project.id);
            await api.deleteProject(project.id);
            if (editingId === project.id) cancelEdit();
            load();
          } catch (innerErr) {
            alert(innerErr.message);
          }
        }
      } else {
        alert(msg);
      }
    }
  };

  const createProject = async (e) => {
    e.preventDefault();
    try {
      const result = await api.createProject({
        title: form.title,
        discipline: form.discipline,
        location: form.location,
        start_date: form.start_date,
        end_date: form.end_date,
        supervisor_id: form.supervisor_id ? Number(form.supervisor_id) : null,
      });
      alert(`Project created: ${result.project_id}\nShare this ID with the client for tracking.`);
      setShowForm(false);
      setForm(emptyProjectForm);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const renderProjectFormFields = (values, setValues, idPrefix) => (
    <>
      <input
        placeholder="Project title"
        value={values.title}
        onChange={(e) => setValues({ ...values, title: e.target.value })}
        required
        className="input-field sm:col-span-2"
      />
      <select
        value={values.discipline}
        onChange={(e) => setValues({ ...values, discipline: e.target.value })}
        className="input-field"
      >
        {Object.entries(SERVICE_DISCIPLINES).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <select
        value={values.supervisor_id}
        onChange={(e) => setValues({ ...values, supervisor_id: e.target.value })}
        className="input-field"
      >
        <option value="">Assign supervisor (optional)</option>
        {supervisors.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <input
        placeholder="Location"
        value={values.location}
        onChange={(e) => setValues({ ...values, location: e.target.value })}
        className="input-field"
      />
      <input
        type="date"
        value={values.start_date}
        onChange={(e) => setValues({ ...values, start_date: e.target.value })}
        className="input-field"
      />
      <input
        type="date"
        value={values.end_date}
        onChange={(e) => setValues({ ...values, end_date: e.target.value })}
        className="input-field"
      />
      {idPrefix === 'edit' && (
        <select
          value={values.status}
          onChange={(e) => setValues({ ...values, status: e.target.value })}
          className="input-field sm:col-span-2"
        >
          <option value="active">Active</option>
          <option value="on_hold">On Hold</option>
          <option value="completed">Completed</option>
        </select>
      )}
    </>
  );

  const filteredProjects = useMemo(() => {
    let list = projects;
    if (statusFilter !== 'all') {
      list = list.filter((p) => (p.status || 'active') === statusFilter);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((p) => {
        const hay = [
          p.title,
          p.project_id,
          p.location,
          p.supervisor_name,
          DISCIPLINES[p.discipline] || p.discipline,
          PHASE_LABELS[p.current_phase] || p.current_phase,
          p.status,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
    }
    return list;
  }, [projects, search, statusFilter]);

  const statusCounts = useMemo(() => {
    const counts = { all: projects.length, active: 0, completed: 0, on_hold: 0 };
    projects.forEach((p) => {
      const s = p.status || 'active';
      if (counts[s] != null) counts[s] += 1;
      else counts.active += 1;
    });
    return counts;
  }, [projects]);

  const projectFilters = [
    { key: 'all', label: 'All', count: statusCounts.all },
    { key: 'active', label: 'Active', count: statusCounts.active },
    { key: 'on_hold', label: 'On hold', count: statusCounts.on_hold },
    { key: 'completed', label: 'Completed', count: statusCounts.completed },
  ];

  return (
    <div>
      <DashboardPageHeader
        title={isSupervisor ? 'My Assigned Projects' : 'Active Projects'}
        description={
          isSupervisor
            ? 'Projects assigned to you — view milestones and current phase.'
            : 'Manage building lifecycles and milestones.'
        }
        action={
          isStaff ? (
            <button
              type="button"
              onClick={() => {
                setShowForm(!showForm);
                cancelEdit();
              }}
              className="btn-amber"
            >
              {showForm ? 'Cancel' : '+ New Project'}
            </button>
          ) : null
        }
      />

      {showForm && isStaff && (
        <form onSubmit={createProject} className="card mt-6 grid gap-4 sm:grid-cols-2">
          <h2 className="dash-section-title sm:col-span-2">New project</h2>
          {renderProjectFormFields(form, setForm, 'create')}
          <button type="submit" className="btn-amber sm:col-span-2">
            Create Project
          </button>
        </form>
      )}

      {!loading && projects.length > 0 && (
        <DashboardListToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search title, ID, location, supervisor…"
          filters={projectFilters}
          filterValue={statusFilter}
          onFilterChange={setStatusFilter}
          resultCount={filteredProjects.length}
          totalCount={projects.length}
        />
      )}

      {loading ? (
        <p className="mt-8 text-slate-400">Loading projects...</p>
      ) : projects.length === 0 ? (
        <p className="mt-8 text-slate-400">No projects yet. Create one from a lead or use + New Project.</p>
      ) : filteredProjects.length === 0 ? (
        <p className="mt-8 text-slate-400">No projects match your search or filter.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {filteredProjects.map((project) => (
            <div key={project.id} className="card">
              {editingId === project.id ? (
                <form onSubmit={saveEdit} className="grid gap-4 sm:grid-cols-2">
                  <h2 className="dash-section-title sm:col-span-2">
                    Edit project · <span className="font-mono text-sm text-sanilvo-300">{project.project_id}</span>
                  </h2>
                  {renderProjectFormFields(editForm, setEditForm, 'edit')}
                  <div className="flex flex-wrap gap-2 sm:col-span-2">
                    <button type="submit" disabled={savingEdit} className="btn-amber disabled:opacity-60">
                      {savingEdit ? 'Saving…' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="rounded-lg border border-white/10 px-4 py-2 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono text-xs text-sanilvo-300">{project.project_id}</p>
                        <button
                          type="button"
                          onClick={() => copyProjectId(project.project_id)}
                          className="rounded bg-white/10 px-2 py-0.5 text-xs text-slate-300 hover:bg-white/10"
                        >
                          {copiedId === project.project_id ? 'Copied!' : 'Copy ID'}
                        </button>
                        <span className="rounded-full bg-sanilvo-500/15 px-2 py-0.5 text-xs capitalize text-sanilvo-300">
                          {project.status}
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-semibold leading-snug text-white">{project.title}</h3>
                      <p className="mt-1.5 text-sm text-slate-400">
                        {DISCIPLINES[project.discipline]} · {project.location || 'No location'}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {formatDate(project.start_date)} — {formatDate(project.end_date)}
                      </p>
                    </div>
                    {isStaff && (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(project)}
                          className="rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/5"
                        >
                          Edit Project
                        </button>
                        <button
                          type="button"
                          onClick={() => removeProject(project)}
                          className="rounded-lg border border-red-500/30 px-3 py-2 text-sm font-medium text-red-300 hover:bg-red-500/10"
                        >
                          Remove Project
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                      {isStaff && (
                        <>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-400">Supervisor</label>
                            <select
                              value={project.supervisor_id || ''}
                              onChange={(e) => assignSupervisor(project.id, e.target.value)}
                              className="input-field text-sm"
                            >
                              <option value="">Unassigned</option>
                              {supervisors.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-400">Milestone</label>
                            <select
                              value={project.current_phase}
                              onChange={(e) => updatePhase(project.id, e.target.value)}
                              className="input-field text-sm"
                            >
                              {PROJECT_PHASES.map((p) => (
                                <option key={p} value={p}>
                                  {PHASE_LABELS[p]}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-400">Status</label>
                            <select
                              value={project.status}
                              onChange={(e) => updateStatus(project.id, e.target.value)}
                              className="input-field text-sm"
                            >
                              <option value="active">Active</option>
                              <option value="on_hold">On Hold</option>
                              <option value="completed">Completed</option>
                            </select>
                          </div>
                        </>
                      )}
                      {!isStaff && (
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-400">Current Phase</label>
                          <p className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm">
                            {PHASE_LABELS[project.current_phase]}
                          </p>
                        </div>
                      )}
                  </div>
                  <div className="mt-6 border-t border-white/5 pt-4">
                    <MilestoneTimeline currentPhase={project.current_phase} tone="sanilvo" />
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
