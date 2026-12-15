import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { BUDGET_BRACKETS, LEAD_STATUSES, formatDateTime, getDisciplineLabel } from '../../utils/constants';
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader';
import DashboardFilterTabs from '../../components/dashboard/DashboardFilterTabs';
import DashboardListToolbar from '../../components/dashboard/DashboardListToolbar';
import CompactMetaLine from '../../components/dashboard/CompactMetaLine';
import CollapsibleSection from '../../components/dashboard/CollapsibleSection';

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'quoted', label: 'Quoted' },
  { key: 'won', label: 'Won' },
  { key: 'lost', label: 'Lost' },
];

function leadStaffIds(lead) {
  if (lead.assigned_staff_ids?.length) return lead.assigned_staff_ids;
  return lead.assigned_staff_id ? [lead.assigned_staff_id] : [];
}

function isLeadUnassigned(lead) {
  return leadStaffIds(lead).length === 0;
}

function isLeadAssignedToUser(lead, userId) {
  if (!userId) return false;
  return leadStaffIds(lead).includes(userId);
}

function AssignmentBadge({ lead, userId }) {
  const staffNames = lead.assigned_staff_names || lead.assigned_staff_name;
  if (isLeadUnassigned(lead)) {
    return (
      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-200">
        Unassigned — team queue
      </span>
    );
  }
  if (isLeadAssignedToUser(lead, userId)) {
    return (
      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-200">
        Assigned to you
      </span>
    );
  }
  return (
    <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-medium text-sky-200">
      Staff: {staffNames}
    </span>
  );
}

function leadSupervisorIds(lead) {
  if (lead.supervisor_ids?.length) return lead.supervisor_ids;
  return lead.supervisor_id ? [lead.supervisor_id] : [];
}

function leadHasProject(lead) {
  return Boolean(lead.project_created || lead.linked_project_id || lead.status === 'won');
}

function LeadPipelineStatus({ lead, canEdit, onStatusChange }) {
  if (leadHasProject(lead)) {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-200">
            Quoted
          </span>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-200">
            Project created
          </span>
        </div>
        {lead.linked_project_id && (
          <p className="font-mono text-xs text-sanilvo-300">Project ID: {lead.linked_project_id}</p>
        )}
      </div>
    );
  }

  if (canEdit) {
    return (
      <select
        value={lead.status}
        onChange={(e) => onStatusChange(lead.id, e.target.value)}
        className="input-field text-sm"
      >
        {Object.entries(LEAD_STATUSES).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    );
  }

  return (
    <p className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300">
      {LEAD_STATUSES[lead.status] || lead.status}
    </p>
  );
}

function AssignmentAuditPanel({ lead, changes, loading, onToggle, expanded }) {
  if (!lead.baseline_staff_names && !lead.baseline_supervisor_names && !lead.assignment_change_count) {
    return null;
  }

  return (
    <CollapsibleSection
      title="Change log"
      summary={
        lead.assignment_modified
          ? `${lead.assignment_change_count} change${lead.assignment_change_count === 1 ? '' : 's'} from original`
          : 'Admin original assignment on file'
      }
      open={expanded}
      onToggle={onToggle}
      className="!border-amber-500/10"
    >
      {lead.baseline_staff_names?.length > 0 || lead.baseline_supervisor_names?.length > 0 ? (
        <p className="text-xs text-slate-400">
          Original — Staff: {lead.baseline_staff_names?.join(', ') || 'none'} · Supervisors:{' '}
          {lead.baseline_supervisor_names?.join(', ') || 'none'}
        </p>
      ) : null}
      <div className="mt-2 space-y-1.5">
        {loading ? (
          <p className="text-xs text-slate-500">Loading…</p>
        ) : changes.length === 0 ? (
          <p className="text-xs text-slate-500">No changes recorded.</p>
        ) : (
          changes.map((entry) => (
            <div key={entry.id} className="rounded bg-white/5 px-2 py-1.5 text-xs text-slate-300">
              <p>{entry.message}</p>
              <p className="text-slate-500">{formatDateTime(entry.created_at)}</p>
            </div>
          ))
        )}
      </div>
    </CollapsibleSection>
  );
}

function LeadCard({
  lead,
  userId,
  isAdmin,
  canEdit,
  staffMembers,
  supervisors,
  converting,
  auditExpanded,
  auditChanges,
  auditLoading,
  onToggleAudit,
  onStatusChange,
  onAssignmentChange,
  onConvert,
  onDelete,
}) {
  const [manageOpen, setManageOpen] = useState(false);
  const [scopeOpen, setScopeOpen] = useState(false);
  const assignedIds = leadStaffIds(lead);
  const supervisorIds = leadSupervisorIds(lead);

  const toggleStaffMember = (staffId) => {
    const next = assignedIds.includes(staffId)
      ? assignedIds.filter((id) => id !== staffId)
      : [...assignedIds, staffId];
    onAssignmentChange(lead.id, { assigned_staff_ids: next });
  };

  const toggleSupervisor = (supervisorId) => {
    const next = supervisorIds.includes(supervisorId)
      ? supervisorIds.filter((id) => id !== supervisorId)
      : [...supervisorIds, supervisorId];
    onAssignmentChange(lead.id, { supervisor_ids: next });
  };

  const statusLabel = leadHasProject(lead)
    ? 'Project created'
    : LEAD_STATUSES[lead.status] || lead.status;

  const teamSummary = [
    lead.assigned_staff_names || lead.assigned_staff_name
      ? `Staff: ${lead.assigned_staff_names || lead.assigned_staff_name}`
      : 'Staff: unassigned',
    `Supervisors: ${lead.supervisor_names || lead.supervisor_name || 'none'}`,
  ].join(' · ');

  return (
    <div
      className={`card-compact ${
        isLeadAssignedToUser(lead, userId)
          ? 'border-emerald-400/30'
          : isLeadUnassigned(lead)
            ? 'border-amber-400/20'
            : ''
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs text-sanilvo-300">{lead.lead_id}</span>
            <AssignmentBadge lead={lead} userId={userId} />
            {lead.assignment_modified && (
              <span className="badge-amber">Modified</span>
            )}
            <span className="badge-muted">{statusLabel}</span>
          </div>
          <h3 className="mt-1 font-display text-base font-bold text-white">{lead.client_name}</h3>
          <CompactMetaLine
            className="mt-1"
            items={[lead.email, lead.phone, lead.location]}
          />
          <CompactMetaLine
            className="mt-0.5"
            items={[
              getDisciplineLabel(lead.discipline, lead.discipline_custom),
              BUDGET_BRACKETS[lead.budget_bracket],
              formatDateTime(lead.created_at),
            ]}
          />
          <CompactMetaLine className="mt-0.5" items={[teamSummary]} />
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <CollapsibleSection
          title="Scope"
          summary={lead.scope?.slice(0, 80) || 'View inquiry details'}
          open={scopeOpen}
          onToggle={() => setScopeOpen((v) => !v)}
        >
          <p className="text-sm text-slate-200">{lead.scope}</p>
        </CollapsibleSection>

        {(canEdit || isAdmin) && (
          <CollapsibleSection
            title={canEdit ? 'Manage lead' : 'Assignment (admin)'}
            summary={teamSummary}
            open={manageOpen}
            onToggle={() => setManageOpen((v) => !v)}
          >
            <div className="space-y-3">
              {isAdmin && (
                <div>
                  <p className="mb-2 text-xs font-medium text-slate-400">Staff</p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3">
                    {staffMembers.map((s) => (
                      <label
                        key={s.id}
                        className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-200"
                      >
                        <input
                          type="checkbox"
                          checked={assignedIds.includes(s.id)}
                          onChange={() => toggleStaffMember(s.id)}
                          className="rounded border-white/20 bg-slate-800 text-sanilvo-500"
                        />
                        <span className="truncate">{s.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {canEdit && (
                <div>
                  <p className="mb-2 text-xs font-medium text-slate-400">Supervisors</p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3">
                    {supervisors.map((s) => (
                      <label
                        key={s.id}
                        className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-200"
                      >
                        <input
                          type="checkbox"
                          checked={supervisorIds.includes(s.id)}
                          onChange={() => toggleSupervisor(s.id)}
                          className="rounded border-white/20 bg-slate-800 text-sanilvo-500"
                        />
                        <span className="truncate">{s.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-1 text-xs font-medium text-slate-400">Status</p>
                <LeadPipelineStatus lead={lead} canEdit={canEdit} onStatusChange={onStatusChange} />
              </div>

              {!canEdit && !isAdmin && (
                <p className="text-xs text-amber-200/90">
                  View only until admin assigns this lead to you.
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {canEdit && !leadHasProject(lead) && lead.status !== 'lost' && (
                  <button
                    type="button"
                    onClick={() => onConvert(lead)}
                    disabled={converting === lead.id}
                    className="btn-amber text-xs disabled:opacity-60"
                  >
                    {converting === lead.id ? 'Creating…' : 'Create project'}
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onDelete(lead.id)}
                    className="text-xs text-red-400 hover:underline"
                  >
                    Delete lead
                  </button>
                )}
              </div>
            </div>
          </CollapsibleSection>
        )}

        {isAdmin && (
          <AssignmentAuditPanel
            lead={lead}
            changes={auditChanges}
            loading={auditLoading}
            expanded={auditExpanded}
            onToggle={onToggleAudit}
          />
        )}
      </div>
    </div>
  );
}

function LeadSection({ title, description, leads, ...cardProps }) {
  if (leads.length === 0) return null;
  return (
    <section className="mt-6 space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="dash-section-title">
          {title}
          <span className="ml-2 font-normal text-slate-400">({leads.length})</span>
        </h2>
        {description && <p className="text-xs text-slate-500">{description}</p>}
      </div>
      {leads.map((lead) => (
        <LeadCard key={lead.id} lead={lead} {...cardProps} />
      ))}
    </section>
  );
}

export default function LeadsPage() {
  const { isAdmin, user } = useAuth();
  const [leads, setLeads] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState(null);
  const [auditLeadId, setAuditLeadId] = useState(null);
  const [auditChanges, setAuditChanges] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([
      api.getInquiries(),
      api.getSupervisors().catch(() => []),
      isAdmin ? api.getStaffMembers().catch(() => []) : Promise.resolve([]),
    ])
      .then(([inquiryRows, supervisorRows, staffRows]) => {
        setLeads(inquiryRows);
        setSupervisors(supervisorRows);
        setStaffMembers(staffRows);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [isAdmin]);

  const filteredLeads = useMemo(() => {
    let list = statusFilter === 'all' ? leads : leads.filter((lead) => lead.status === statusFilter);
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((lead) => {
      const hay = [
        lead.client_name,
        lead.email,
        lead.phone,
        lead.location,
        lead.id,
        lead.message,
        lead.assigned_staff_names,
        lead.assigned_staff_name,
        getDisciplineLabel(lead.discipline, lead.discipline_custom),
        LEAD_STATUSES[lead.status] || lead.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [leads, statusFilter, search]);

  const tabCounts = useMemo(() => {
    const counts = { all: leads.length };
    FILTER_TABS.forEach((tab) => {
      if (tab.key !== 'all') counts[tab.key] = leads.filter((l) => l.status === tab.key).length;
    });
    return counts;
  }, [leads]);

  const myLeads = useMemo(
    () => filteredLeads.filter((lead) => isLeadAssignedToUser(lead, user?.id)),
    [filteredLeads, user?.id]
  );

  const unassignedLeads = useMemo(
    () => filteredLeads.filter((lead) => isLeadUnassigned(lead)),
    [filteredLeads]
  );

  const teamLeads = useMemo(
    () =>
      filteredLeads.filter(
        (lead) => !isLeadUnassigned(lead) && !isLeadAssignedToUser(lead, user?.id)
      ),
    [filteredLeads, user?.id]
  );

  const updateStatus = async (id, status) => {
    try {
      await api.updateInquiryStatus(id, status);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const updateAssignment = async (id, payload) => {
    try {
      await api.updateInquiryAssignment(id, payload);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const convertToProject = async (lead) => {
    setConverting(lead.id);
    try {
      const result = await api.createProject({
        title: `${lead.client_name} — ${getDisciplineLabel(lead.discipline, lead.discipline_custom)}`,
        discipline: lead.discipline === 'other' ? 'custom_build' : lead.discipline,
        inquiry_id: lead.id,
        location: lead.location || 'TBC',
        supervisor_id: lead.supervisor_ids?.[0] || lead.supervisor_id || null,
        supervisor_ids: leadSupervisorIds(lead),
      });
      await api.updateInquiryStatus(lead.id, 'won');
      alert(
        `Project activated.\nClient tracking ID: ${result.project_id}\nSupervisor and staff assignments carry through to Active Projects.`
      );
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setConverting(null);
    }
  };

  const deleteLead = async (id) => {
    if (!confirm('Delete this lead permanently?')) return;
    try {
      await api.deleteInquiry(id);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleAudit = async (leadId) => {
    if (auditLeadId === leadId) {
      setAuditLeadId(null);
      setAuditChanges([]);
      return;
    }
    setAuditLeadId(leadId);
    setAuditLoading(true);
    try {
      const changes = await api.getInquiryChanges(leadId);
      setAuditChanges(changes);
    } catch {
      setAuditChanges([]);
    } finally {
      setAuditLoading(false);
    }
  };

  const cardProps = {
    userId: user?.id,
    isAdmin,
    staffMembers,
    supervisors,
    converting,
    auditChanges,
    auditLoading,
    onToggleAudit: () => {},
    onStatusChange: updateStatus,
    onAssignmentChange: updateAssignment,
    onConvert: convertToProject,
    onDelete: deleteLead,
  };

  const pageDescription = isAdmin
    ? 'Assign team, track status, and review assignment changes.'
    : 'Update assigned leads, set supervisors, and convert to projects when ready.';

  return (
    <div>
      <DashboardPageHeader title="Leads (Inquiry Form)" description={pageDescription} />

      <DashboardListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search name, email, phone, location, ID…"
        resultCount={filteredLeads.length}
        totalCount={leads.length}
      />

      <div className="mt-4">
        <DashboardFilterTabs
          tabs={FILTER_TABS}
          value={statusFilter}
          onChange={setStatusFilter}
          counts={tabCounts}
        />
      </div>

      {loading ? (
        <p className="mt-8 text-slate-400">Loading leads...</p>
      ) : filteredLeads.length === 0 ? (
        <p className="mt-8 text-slate-400">
          {search.trim()
            ? 'No leads match your search. Clear the search box to see all leads.'
            : statusFilter === 'all'
            ? 'No inquiries yet. They will appear here when submitted from the public site.'
            : `No leads with status "${LEAD_STATUSES[statusFilter] || statusFilter}".`}
        </p>
      ) : isAdmin ? (
        <div className="mt-6 space-y-2">
          {filteredLeads.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              {...cardProps}
              canEdit
              auditExpanded={auditLeadId === lead.id}
              onToggleAudit={() => toggleAudit(lead.id)}
            />
          ))}
        </div>
      ) : (
        <>
          <LeadSection
            title="Assigned to you"
            description="Add or replace supervisors, update status, and convert to project when ready."
            leads={myLeads}
            {...cardProps}
            canEdit
            auditExpanded={null}
            onToggleAudit={() => {}}
          />
          <LeadSection
            title="Unassigned team queue"
            description="Monitor new inquiries here — read-only until admin assigns you."
            leads={unassignedLeads}
            {...cardProps}
            canEdit={false}
            auditExpanded={null}
            onToggleAudit={() => {}}
          />
          <LeadSection
            title="Team pipeline"
            description="Leads owned by colleagues — view only."
            leads={teamLeads}
            {...cardProps}
            canEdit={false}
            auditExpanded={null}
            onToggleAudit={() => {}}
          />
        </>
      )}
    </div>
  );
}
