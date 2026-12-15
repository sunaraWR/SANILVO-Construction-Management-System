import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import {
  BUDGET_BRACKETS,
  RESOURCE_GROUPS,
  RESOURCE_TYPES,
  formatDate,
  getResourceGroupKey,
  getResourceCategoryDisplay,
  normalizeResourceType,
} from '../../utils/constants';
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader';
import DashboardEmptyState from '../../components/dashboard/DashboardEmptyState';
import { DashboardTableSkeleton } from '../../components/dashboard/DashboardLoading';
import FormField from '../../components/dashboard/FormField';

function aggregateRows(rows) {
  const map = new Map();
  for (const row of rows) {
    const key = [
      row.resource_name,
      row.resource_type,
      row.resource_type_custom || '',
      row.start_date,
      row.end_date,
      row.budget_amount || '',
    ].join('|');
    if (!map.has(key)) {
      map.set(key, { ...row, ids: [row.id], count: 1 });
    } else {
      const group = map.get(key);
      group.ids.push(row.id);
      group.count += 1;
    }
  }
  return [...map.values()];
}

function groupByProject(rows) {
  const projects = new Map();
  for (const row of rows) {
    const key = row.project_internal_id ?? row.project_id;
    if (!projects.has(key)) {
      projects.set(key, {
        project_internal_id: key,
        project_code: row.project_code,
        project_title: row.project_title,
        project_status: row.project_status,
        supervisor_name: row.supervisor_name,
        rows: [],
      });
    }
    projects.get(key).rows.push(row);
  }
  return [...projects.values()].map((project) => ({
    ...project,
    rows: aggregateRows(project.rows),
  }));
}

function ProjectAllocationGroups({ rows, onRelease, onReleaseProject, showBudget, completedOnly }) {
  if (rows.length === 0) return null;

  const groups = groupByProject(rows).filter((project) =>
    completedOnly ? project.project_status === 'completed' : project.project_status !== 'completed'
  );

  if (groups.length === 0) return null;

  return (
    <div className="mt-4 space-y-4">
      {groups.map((project) => {
        const isCompleted = project.project_status === 'completed';
        const allocationCount = project.rows.reduce((n, row) => n + row.count, 0);

        return (
        <div
          key={project.project_internal_id}
          className="card overflow-hidden p-0"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 bg-white/5 px-4 py-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium text-white">{project.project_title}</p>
                {isCompleted && (
                  <span className="rounded-full bg-slate-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Completed
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {project.project_code ? `${project.project_code} · ` : ''}
                Supervisor: {project.supervisor_name || '—'}
                <span className="mx-2 text-slate-600">·</span>
                {allocationCount} allocation{allocationCount === 1 ? '' : 's'}
              </p>
            </div>
            {isCompleted && onReleaseProject && (
              <button
                type="button"
                onClick={() => onReleaseProject(project.project_internal_id, project.project_title)}
                className="rounded-lg border border-red-500/30 px-3 py-1.5 text-sm font-medium text-red-300 hover:bg-red-500/10"
              >
                Release all
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left text-sm text-slate-200">
              <thead>
                <tr className="border-b border-white/10 bg-white/5 text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="w-[36%] px-3 py-2 font-semibold">Resource</th>
                  <th className="w-[24%] px-3 py-2 font-semibold">Category</th>
                  {showBudget && <th className="w-[16%] px-3 py-2 font-semibold">Budget</th>}
                  <th className={`${showBudget ? 'w-[16%]' : 'w-[28%]'} px-3 py-2 font-semibold`}>Dates</th>
                  <th className="w-[12%] px-3 py-2 font-semibold" />
                </tr>
              </thead>
              <tbody>
                {project.rows.map((a) => (
                  <tr key={a.ids.join('-')} className="border-b border-white/5 last:border-0 hover:bg-white/5">
                    <td className="truncate px-3 py-2 font-medium text-white">
                      {a.resource_name}
                      {a.count > 1 && (
                        <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-normal text-slate-400">
                          ×{a.count}
                        </span>
                      )}
                    </td>
                    <td className="truncate px-3 py-2 text-slate-400">
                      {getResourceCategoryDisplay(a.resource_type, a.resource_type_custom)}
                    </td>
                    {showBudget && (
                      <td className="truncate px-3 py-2 text-slate-300">{a.budget_amount || '—'}</td>
                    )}
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-400">
                      {formatDate(a.start_date)} — {formatDate(a.end_date)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onRelease(a.ids)}
                        className="text-xs font-medium text-red-400 hover:underline"
                      >
                        {a.count > 1 ? `Release (${a.count})` : 'Release'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        );
      })}
    </div>
  );
}

export default function ResourcesPage() {
  const [allocations, setAllocations] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [projects, setProjects] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [inventorySubmitting, setInventorySubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [inventoryForm, setInventoryForm] = useState({
    name: '',
    type: 'equipment_heavy',
    type_custom: '',
    identifier: '',
    status: 'available',
  });
  const [registryQuery, setRegistryQuery] = useState('');
  const [registryStatus, setRegistryStatus] = useState('all');
  const [form, setForm] = useState({
    resource_name: '',
    resource_type: 'equipment_heavy',
    resource_type_custom: '',
    project_id: '',
    supervisor_id: '',
    budget_amount: '',
    start_date: '',
    end_date: '',
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      api.getAllocations(),
      api.getProjects(),
      api.getSupervisors().catch(() => []),
      api.getResources().catch(() => []),
    ])
      .then(([a, p, s, r]) => {
        setAllocations(a);
        setProjects(p.filter((proj) => proj.status === 'active'));
        setSupervisors(s);
        setInventory(r);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const selectedProject = useMemo(
    () => projects.find((p) => String(p.id) === String(form.project_id)),
    [projects, form.project_id]
  );

  useEffect(() => {
    if (selectedProject?.supervisor_id && !form.supervisor_id) {
      setForm((f) => ({ ...f, supervisor_id: String(selectedProject.supervisor_id) }));
    }
  }, [selectedProject, form.supervisor_id]);

  const isBudgetCategory =
    form.resource_type === 'financial_budget' || form.resource_type === 'schedule_milestone';

  const { siteAllocations, budgetAllocations } = useMemo(() => {
    const site = [];
    const budget = [];
    for (const row of allocations) {
      const type = normalizeResourceType(row.resource_type);
      if (getResourceGroupKey(type) === 'financial_time') budget.push(row);
      else site.push(row);
    }
    return { siteAllocations: site, budgetAllocations: budget };
  }, [allocations]);

  const handleProjectChange = (projectId) => {
    const project = projects.find((p) => String(p.id) === String(projectId));
    setForm((f) => ({
      ...f,
      project_id: projectId,
      supervisor_id: project?.supervisor_id ? String(project.supervisor_id) : '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await api.createAllocation({
        ...form,
        supervisor_id: Number(form.supervisor_id),
      });
      setSuccess('Allocation saved.');
      setForm({
        resource_name: '',
        resource_type: form.resource_type,
        resource_type_custom: form.resource_type === 'other' ? form.resource_type_custom : '',
        project_id: form.project_id,
        supervisor_id: form.supervisor_id,
        budget_amount: '',
        start_date: '',
        end_date: '',
      });
      load();
    } catch (err) {
      setError(err.details ? `${err.message}: ${err.details}` : err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRelease = async (ids) => {
    const list = Array.isArray(ids) ? ids : [ids];
    const message =
      list.length > 1
        ? `Remove all ${list.length} matching allocations?`
        : 'Remove this allocation?';
    if (!confirm(message)) return;
    try {
      for (const id of list) {
        await api.deleteAllocation(id);
      }
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleReleaseProject = async (projectInternalId, projectTitle) => {
    if (
      !confirm(
        `Release all resource allocations for "${projectTitle}"? This frees resources for other active projects.`
      )
    ) {
      return;
    }
    try {
      const result = await api.releaseProjectAllocations(projectInternalId);
      setSuccess(result.message || 'All allocations released.');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleInventorySubmit = async (e) => {
    e.preventDefault();
    setInventorySubmitting(true);
    setError('');
    try {
      await api.createResource({
        name: inventoryForm.name.trim(),
        type: inventoryForm.type,
        type_custom:
          inventoryForm.type === 'other' ? inventoryForm.type_custom.trim() : undefined,
        identifier: inventoryForm.identifier.trim(),
        status: inventoryForm.status,
      });
      setSuccess('Resource added to registry.');
      setInventoryForm({
        name: '',
        type: 'equipment_heavy',
        type_custom: '',
        identifier: '',
        status: 'available',
      });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setInventorySubmitting(false);
    }
  };

  const handleDeleteResource = async (resource) => {
    if (!confirm(`Remove ${resource.name} (${resource.identifier}) from the registry?`)) return;
    try {
      await api.deleteResource(resource.id);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const { activeSite, activeBudget } = useMemo(() => {
    const active = (row) => row.project_status !== 'completed';
    return {
      activeSite: siteAllocations.filter(active),
      activeBudget: budgetAllocations.filter(active),
    };
  }, [siteAllocations, budgetAllocations]);

  const hasCompletedAllocations = useMemo(
    () => allocations.some((row) => row.project_status === 'completed'),
    [allocations]
  );

  const registryGroups = useMemo(() => {
    const q = registryQuery.trim().toLowerCase();
    const filtered = inventory.filter((resource) => {
      const status = (resource.status || '').replace('_', ' ');
      if (registryStatus !== 'all' && resource.status !== registryStatus) return false;
      if (!q) return true;
      const haystack = [
        resource.name,
        resource.identifier,
        getResourceCategoryDisplay(resource.type, resource.type_custom),
        status,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const map = new Map();
    for (const resource of filtered) {
      const category = getResourceCategoryDisplay(resource.type, resource.type_custom);
      if (!map.has(category)) map.set(category, []);
      map.get(category).push(resource);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [inventory, registryQuery, registryStatus]);

  return (
    <div>
      <DashboardPageHeader
        title="Resource Matrix"
        description="Create an allocation with the project, supervisor, resource, budget (if applicable), and schedule. Release completed project allocations to keep this view clear."
      />

      {success && (
        <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          {success}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card mt-6 max-w-3xl space-y-5">
        <h2 className="dash-section-title">New allocation</h2>

        <FormField label="Project">
          <select
            value={form.project_id}
            onChange={(e) => handleProjectChange(e.target.value)}
            required
            className="input-field"
          >
            <option value="">Select project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.project_id})
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Supervisor for this allocation"
          hint="On-site supervisor responsible while this resource is on the project"
        >
          <select
            value={form.supervisor_id}
            onChange={(e) => setForm({ ...form, supervisor_id: e.target.value })}
            required
            className="input-field"
          >
            <option value="">Select supervisor</option>
            {supervisors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Resource name">
          <input
            type="text"
            value={form.resource_name}
            onChange={(e) => setForm({ ...form, resource_name: e.target.value })}
            required
            className="input-field"
            placeholder={
              form.resource_type === 'other'
                ? 'Describe what you need — e.g. specialist sub-contractor, temporary hire'
                : isBudgetCategory
                  ? 'e.g. Materials & labour budget, Q3 payroll'
                  : 'e.g. Mobile crane, Plumbing crew, Ready-mix concrete'
            }
          />
        </FormField>

        <FormField label="Category">
          <select
            value={form.resource_type}
            onChange={(e) =>
              setForm({
                ...form,
                resource_type: e.target.value,
                resource_type_custom: e.target.value === 'other' ? form.resource_type_custom : '',
              })
            }
            required
            className="input-field"
          >
            {Object.entries(RESOURCE_GROUPS).map(([groupKey, groupMeta]) => (
              <optgroup key={groupKey} label={groupMeta.label}>
                {Object.entries(RESOURCE_TYPES)
                  .filter(([, meta]) => meta.group === groupKey)
                  .map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </FormField>

        {form.resource_type === 'other' && (
          <FormField
            label="Specify type"
            hint="Describe this resource — e.g. specialist sub-contractor, temporary hire, survey crew"
          >
            <input
              type="text"
              value={form.resource_type_custom}
              onChange={(e) => setForm({ ...form, resource_type_custom: e.target.value })}
              required
              className="input-field"
              placeholder="e.g. Specialist waterproofing sub-contractor"
            />
          </FormField>
        )}

        <FormField
          label="Budget amount (LKR)"
          hint={
            selectedProject?.budget_bracket
              ? `Client inquiry bracket: ${BUDGET_BRACKETS[selectedProject.budget_bracket]}${
                  form.resource_type === 'financial_budget' ? ' — required for budget allocations' : ''
                }`
              : form.resource_type === 'financial_budget'
                ? 'Required when category is Budget Allocation'
                : 'Optional — record cost for this allocation'
          }
        >
          <input
            type="text"
            value={form.budget_amount}
            onChange={(e) => setForm({ ...form, budget_amount: e.target.value })}
            required={form.resource_type === 'financial_budget'}
            className="input-field"
            placeholder="e.g. LKR 8,000,000"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Start date">
            <input
              type="date"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              required
              className="input-field"
            />
          </FormField>
          <FormField label="End date">
            <input
              type="date"
              value={form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              required
              className="input-field"
            />
          </FormField>
        </div>

        <button type="submit" className="btn-amber" disabled={submitting || projects.length === 0}>
          {submitting ? 'Saving…' : 'Save allocation'}
        </button>
      </form>

      {loading ? (
        <DashboardTableSkeleton rows={4} />
      ) : (
        <>
          <div className="mt-6">
            <h2 className="dash-section-title">Site resource allocations</h2>
            <p className="mt-1 text-xs text-slate-500">Active and on-hold projects only — release completed projects below.</p>
            {activeSite.length === 0 ? (
              <DashboardEmptyState title="No active site allocations" description="None for active or on-hold projects." />
            ) : (
              <ProjectAllocationGroups
                rows={activeSite}
                onRelease={handleRelease}
                showBudget={false}
                completedOnly={false}
              />
            )}
          </div>

          <div className="mt-6">
            <h2 className="dash-section-title">Budget & schedule allocations</h2>
            {activeBudget.length === 0 ? (
              <DashboardEmptyState title="No active budget allocations" description="None for active or on-hold projects." />
            ) : (
              <ProjectAllocationGroups
                rows={activeBudget}
                onRelease={handleRelease}
                showBudget
                completedOnly={false}
              />
            )}
          </div>

          {hasCompletedAllocations && (
            <div className="card mt-6 border-amber-500/20">
              <h2 className="dash-section-title">Completed projects</h2>
              <p className="mt-1 text-sm text-slate-400">
                Release allocations from finished projects to keep the matrix clear and free resources.
              </p>
              <ProjectAllocationGroups
                rows={allocations}
                onRelease={handleRelease}
                onReleaseProject={handleReleaseProject}
                showBudget
                completedOnly
              />
            </div>
          )}
        </>
      )}

      <div className="mt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="dash-section-title">Resource registry</h2>
            <p className="mt-1 text-xs text-slate-500">
              Master inventory — {inventory.length} entr{inventory.length === 1 ? 'y' : 'ies'}. Allocations above draw
              from these.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={registryQuery}
              onChange={(e) => setRegistryQuery(e.target.value)}
              placeholder="Search name, ID, category…"
              className="input-field w-52 py-2 text-sm sm:w-64"
            />
            <div className="flex rounded-lg border border-white/10 bg-slate-950/40 p-0.5">
              {[
                { key: 'all', label: 'All' },
                { key: 'available', label: 'Available' },
                { key: 'in_use', label: 'In use' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setRegistryStatus(opt.key)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                    registryStatus === opt.key
                      ? 'bg-sanilvo-500/25 text-sanilvo-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleInventorySubmit} className="card mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <FormField label="Name">
            <input
              value={inventoryForm.name}
              onChange={(e) => setInventoryForm({ ...inventoryForm, name: e.target.value })}
              required
              className="input-field"
            />
          </FormField>
          <FormField label="Category">
            <select
              value={inventoryForm.type}
              onChange={(e) => setInventoryForm({ ...inventoryForm, type: e.target.value })}
              className="input-field"
            >
              {Object.entries(RESOURCE_TYPES).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </FormField>
          {inventoryForm.type === 'other' && (
            <FormField label="Specify type">
              <input
                value={inventoryForm.type_custom}
                onChange={(e) =>
                  setInventoryForm({ ...inventoryForm, type_custom: e.target.value })
                }
                required
                className="input-field"
              />
            </FormField>
          )}
          <FormField label="Identifier">
            <input
              value={inventoryForm.identifier}
              onChange={(e) => setInventoryForm({ ...inventoryForm, identifier: e.target.value })}
              required
              className="input-field"
              placeholder="e.g. EX-03"
            />
          </FormField>
          <div className="flex items-end">
            <button type="submit" className="btn-amber w-full" disabled={inventorySubmitting}>
              {inventorySubmitting ? 'Saving…' : 'Add resource'}
            </button>
          </div>
        </form>

        {inventory.length === 0 ? (
          <DashboardEmptyState
            className="mt-4"
            title="No registry entries"
            description="Add equipment, labour, or materials above."
          />
        ) : registryGroups.length === 0 ? (
          <DashboardEmptyState
            className="mt-4"
            title="No matches"
            description="Try another search or status filter — all registry data is still saved."
          />
        ) : (
          <div className="mt-4 space-y-3">
            {registryGroups.map(([category, rows]) => (
              <details
                key={category}
                open
                className="overflow-hidden rounded-xl border border-white/10 bg-slate-900/40"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-white/5 px-3 py-2.5 text-sm font-medium text-white marker:content-none [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-2">
                    <span className="text-slate-400">▸</span>
                    {category}
                  </span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-normal text-slate-300">
                    {rows.length}
                  </span>
                </summary>
                <div className="overflow-x-auto border-t border-white/10">
                  <table className="w-full table-fixed text-left text-sm text-slate-200">
                    <thead>
                      <tr className="border-b border-white/10 text-[11px] uppercase tracking-wide text-slate-500">
                        <th className="w-[42%] px-3 py-1.5 font-semibold">Name</th>
                        <th className="w-[18%] px-3 py-1.5 font-semibold">ID</th>
                        <th className="w-[22%] px-3 py-1.5 font-semibold">Status</th>
                        <th className="w-[18%] px-3 py-1.5 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((resource) => {
                        const statusLabel = (resource.status || '').replace('_', ' ');
                        const available = resource.status === 'available';
                        return (
                          <tr
                            key={resource.id}
                            className="border-b border-white/5 last:border-0 hover:bg-white/[0.04]"
                          >
                            <td className="truncate px-3 py-1.5 font-medium text-white" title={resource.name}>
                              {resource.name}
                            </td>
                            <td className="truncate px-3 py-1.5 font-mono text-xs text-slate-400">
                              {resource.identifier}
                            </td>
                            <td className="px-3 py-1.5">
                              <span
                                className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                                  available
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-200'
                                }`}
                              >
                                {statusLabel}
                              </span>
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteResource(resource)}
                                className="text-xs font-medium text-red-400 hover:underline"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
