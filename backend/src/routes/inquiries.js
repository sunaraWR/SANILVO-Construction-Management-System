const express = require('express');
const pool = require('../config/db');
const { generateLeadId, createNotification } = require('../utils/helpers');
const { authenticate, authorize } = require('../middleware/auth');
const {
  ensureInquiryAssignmentColumns,
  ensureInquiryStaffTable,
  ensureInquirySupervisorsTable,
  ensureProjectSupervisorsTable,
  ensureAssignmentAuditTables,
  INQUIRY_SELECT,
  STAFF_INQUIRY_VISIBILITY_SQL,
  enrichInquiries,
  setInquiryStaffAssignments,
  setInquirySupervisorAssignments,
  inquiryHasStaffAssignment,
  inquiryIsUnassigned,
  ensureAssignmentBaseline,
  recordAssignmentChange,
  loadBaselines,
  loadRecentChanges,
  idsEqual,
} = require('../inquirySchema');

const router = express.Router();

let schemaReady = false;
async function ensureSchema() {
  if (schemaReady) return;
  await ensureInquiryAssignmentColumns(pool);
  await ensureInquiryStaffTable(pool);
  await ensureInquirySupervisorsTable(pool);
  await ensureProjectSupervisorsTable(pool);
  await ensureAssignmentAuditTables(pool);
  schemaReady = true;
}

async function getInquiryById(id) {
  const [rows] = await pool.query(`${INQUIRY_SELECT} WHERE i.id = ?`, [id]);
  const [formatted] = await enrichInquiries(pool, rows);
  return formatted || null;
}

function staffCanViewInquiry(user, inquiry) {
  if (user.role === 'admin') return true;
  if (user.role !== 'staff') return false;
  if (inquiryIsUnassigned(inquiry)) return true;
  return inquiryHasStaffAssignment(inquiry, user.id);
}

function staffCanEditInquiry(user, inquiry) {
  if (user.role === 'admin') return true;
  if (user.role !== 'staff') return false;
  return inquiryHasStaffAssignment(inquiry, user.id);
}

const { validateInquiryPayload } = require('../utils/validation');
const { createRateLimiter } = require('../middleware/rateLimit');

const publicFormLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many submissions. Try again later.',
});

router.post('/', publicFormLimiter, async (req, res) => {
  try {
    await ensureSchema();
    const validated = validateInquiryPayload(req.body);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }
    const {
      client_name,
      email,
      phone,
      location,
      discipline,
      discipline_custom,
      scope,
      budget_bracket,
    } = validated.data;

    const leadId = generateLeadId();
    await pool.query(
      `INSERT INTO inquiries (lead_id, client_name, email, phone, location, discipline, discipline_custom, scope, budget_bracket)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        leadId,
        client_name,
        email,
        phone,
        location,
        discipline,
        discipline_custom,
        scope,
        budget_bracket,
      ]
    );

    await createNotification(
      pool,
      'new_inquiry',
      `New inquiry from ${client_name} (${leadId}) — awaiting admin assignment`,
      { lead_id: leadId }
    );

    res.status(201).json({ message: 'Inquiry submitted successfully', lead_id: leadId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    await ensureSchema();
    let query = `${INQUIRY_SELECT}`;
    const params = [];

    query += ' ORDER BY i.created_at DESC';
    const [rows] = await pool.query(query, params);
    res.json(await enrichInquiries(pool, rows));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/changes', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    await ensureSchema();
    const inquiry = await getInquiryById(req.params.id);
    if (!inquiry) return res.status(404).json({ error: 'Inquiry not found' });
    if (!staffCanViewInquiry(req.user, inquiry)) {
      return res.status(403).json({ error: 'Not assigned to this lead' });
    }
    const changes = await loadRecentChanges(pool, req.params.id, 20);
    res.json(changes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/status', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    await ensureSchema();
    const inquiry = await getInquiryById(req.params.id);
    if (!inquiry) return res.status(404).json({ error: 'Inquiry not found' });
    if (!staffCanViewInquiry(req.user, inquiry)) {
      return res.status(403).json({ error: 'Not assigned to this lead' });
    }
    if (!staffCanEditInquiry(req.user, inquiry)) {
      return res.status(403).json({ error: 'Lead must be assigned to you before you can update it' });
    }

    const { status } = req.body;
    const valid = ['new', 'contacted', 'quoted', 'won', 'lost'];
    if (!valid.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    await pool.query('UPDATE inquiries SET status = ? WHERE id = ?', [status, req.params.id]);

    await createNotification(
      pool,
      'lead_status',
      `Lead ${inquiry.lead_id} status updated to ${status}`,
      { inquiry_id: req.params.id, status }
    );

    res.json({ message: 'Status updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/assignment', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    await ensureSchema();
    const inquiry = await getInquiryById(req.params.id);
    if (!inquiry) return res.status(404).json({ error: 'Inquiry not found' });
    if (!staffCanViewInquiry(req.user, inquiry)) {
      return res.status(403).json({ error: 'Not assigned to this lead' });
    }

    const { assigned_staff_id, assigned_staff_ids, supervisor_id, supervisor_ids } = req.body;
    const baselineMap = await loadBaselines(pool, [Number(req.params.id)]);
    const baseline = baselineMap.get(Number(req.params.id));
    let changed = false;
    let latestStaffIds = inquiry.assigned_staff_ids || [];
    let latestSupervisorIds = inquiry.supervisor_ids || [];

    if (req.user.role === 'admin') {
      if (assigned_staff_ids !== undefined) {
        const previous = [...latestStaffIds];
        latestStaffIds = await setInquiryStaffAssignments(
          pool,
          Number(req.params.id),
          assigned_staff_ids || []
        );
        changed = true;
        if (!baseline) {
          await ensureAssignmentBaseline(
            pool,
            Number(req.params.id),
            latestStaffIds,
            latestSupervisorIds,
            req.user.id
          );
        } else if (!idsEqual(previous, latestStaffIds)) {
          const message = await recordAssignmentChange(pool, {
            inquiryId: Number(req.params.id),
            user: req.user,
            fieldType: 'staff',
            previousIds: previous,
            newIds: latestStaffIds,
            leadId: inquiry.lead_id,
            baseline,
          });
          await createNotification(pool, 'assignment_change', message, {
            inquiry_id: inquiry.id,
            lead_id: inquiry.lead_id,
          });
        }
      } else if (assigned_staff_id !== undefined) {
        const ids =
          assigned_staff_id === null || assigned_staff_id === ''
            ? []
            : [Number(assigned_staff_id)];
        const previous = [...latestStaffIds];
        latestStaffIds = await setInquiryStaffAssignments(pool, Number(req.params.id), ids);
        changed = true;
        if (!baseline) {
          await ensureAssignmentBaseline(
            pool,
            Number(req.params.id),
            latestStaffIds,
            latestSupervisorIds,
            req.user.id
          );
        } else if (!idsEqual(previous, latestStaffIds)) {
          const message = await recordAssignmentChange(pool, {
            inquiryId: Number(req.params.id),
            user: req.user,
            fieldType: 'staff',
            previousIds: previous,
            newIds: latestStaffIds,
            leadId: inquiry.lead_id,
            baseline,
          });
          await createNotification(pool, 'assignment_change', message, {
            inquiry_id: inquiry.id,
            lead_id: inquiry.lead_id,
          });
        }
      }
    } else if (assigned_staff_id !== undefined || assigned_staff_ids !== undefined) {
      return res.status(403).json({ error: 'Only admin can assign staff members' });
    }

    const supervisorPayload =
      supervisor_ids !== undefined
        ? supervisor_ids
        : supervisor_id !== undefined
          ? supervisor_id === null || supervisor_id === ''
            ? []
            : [Number(supervisor_id)]
          : undefined;

    if (supervisorPayload !== undefined) {
      if (!staffCanEditInquiry(req.user, inquiry)) {
        return res.status(403).json({
          error: 'Lead must be assigned to you before you can update supervisors',
        });
      }

      const previous = [...latestSupervisorIds];
      latestSupervisorIds = await setInquirySupervisorAssignments(
        pool,
        Number(req.params.id),
        supervisorPayload || []
      );
      changed = true;

      if (req.user.role === 'admin' && !baseline) {
        await ensureAssignmentBaseline(
          pool,
          Number(req.params.id),
          latestStaffIds,
          latestSupervisorIds,
          req.user.id
        );
      } else if (!idsEqual(previous, latestSupervisorIds)) {
        const message = await recordAssignmentChange(pool, {
          inquiryId: Number(req.params.id),
          user: req.user,
          fieldType: 'supervisors',
          previousIds: previous,
          newIds: latestSupervisorIds,
          leadId: inquiry.lead_id,
          baseline,
        });
        await createNotification(pool, 'assignment_change', message, {
          inquiry_id: inquiry.id,
          lead_id: inquiry.lead_id,
        });
      }
    }

    if (!changed) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    const updated = await getInquiryById(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM inquiries WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }
    res.json({ message: 'Inquiry deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
