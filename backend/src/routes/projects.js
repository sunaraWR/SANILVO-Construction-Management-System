const express = require('express');
const pool = require('../config/db');
const { generateProjectId, createNotification } = require('../utils/helpers');
const { syncInquirySupervisorsFromProject, setInquirySupervisorAssignments } = require('../inquirySchema');
const { authenticate, authorize } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const {
  requireStaffProjectAccess,
  syncProjectSupervisorJunction,
  resolvePortfolioModelUrl,
  supervisorAssignedToProject,
} = require('../utils/projectAccess');

const router = express.Router();

const lookupLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Too many lookup attempts.',
});

router.get('/lookup/:projectId', lookupLimiter, async (req, res) => {
  try {
    const code = String(req.params.projectId || '')
      .trim()
      .toUpperCase();
    if (!code) {
      return res.status(400).json({ error: 'Reference ID is required' });
    }

    let [projects] = await pool.query(
      `SELECT p.id, p.project_id, p.title, p.discipline, p.current_phase, p.status, p.start_date, p.end_date,
              u.name AS supervisor_name
       FROM projects p
       LEFT JOIN users u ON p.supervisor_id = u.id
       WHERE p.project_id = ?`,
      [code]
    );

    // Same client reference from inquiry submit (LD-…) — resolve via linked inquiry
    if (!projects[0] && code.startsWith('LD-')) {
      [projects] = await pool.query(
        `SELECT p.id, p.project_id, p.title, p.discipline, p.current_phase, p.status, p.start_date, p.end_date,
                u.name AS supervisor_name
         FROM inquiries i
         JOIN projects p ON p.inquiry_id = i.id
         LEFT JOIN users u ON p.supervisor_id = u.id
         WHERE UPPER(i.lead_id) = ?
         ORDER BY p.created_at DESC
         LIMIT 1`,
        [code]
      );

      if (!projects[0]) {
        const [leads] = await pool.query('SELECT lead_id, status FROM inquiries WHERE UPPER(lead_id) = ?', [
          code,
        ]);
        if (leads[0]) {
          return res.status(404).json({
            error:
              'Your inquiry was received. Project tracking will be available once our team activates your job — use the same reference ID.',
          });
        }
      }
    }

    if (!projects[0]) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const project = projects[0];
    const projectPk = project.id;
    project.model_url = await resolvePortfolioModelUrl(pool, project);
    delete project.id;

    const [updates] = await pool.query(
      `SELECT su.description, su.photo_url, su.created_at, u.name AS supervisor_name
       FROM site_updates su
       JOIN users u ON su.supervisor_id = u.id
       WHERE su.project_id = ?
       ORDER BY su.created_at DESC`,
      [projectPk]
    );

    res.json({ project, updates });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    let query = `
      SELECT p.*, u.name AS supervisor_name, i.budget_bracket
      FROM projects p
      LEFT JOIN users u ON p.supervisor_id = u.id
      LEFT JOIN inquiries i ON p.inquiry_id = i.id
    `;
    const params = [];

    if (req.user.role === 'supervisor') {
      query += ` WHERE (
        p.supervisor_id = ?
        OR EXISTS (
          SELECT 1 FROM project_supervisors ps
          WHERE ps.project_id = p.id AND ps.supervisor_id = ?
        )
      )`;
      params.push(req.user.id, req.user.id);
    } else if (req.user.role === 'staff') {
      query += ` WHERE p.inquiry_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM inquiries i
        LEFT JOIN inquiry_staff ist ON ist.inquiry_id = i.id
        WHERE i.id = p.inquiry_id
          AND (i.assigned_staff_id = ? OR ist.staff_id = ?)
      )`;
      params.push(req.user.id, req.user.id);
    }

    query += ' ORDER BY p.created_at DESC';
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const { title, discipline, supervisor_id: bodySupervisorId, inquiry_id, location, start_date, end_date } =
      req.body;
    let supervisor_id = bodySupervisorId;
    if (!title || !discipline) {
      return res.status(400).json({ error: 'Title and discipline are required' });
    }

    const allowed = ['custom_build', 'renovation', 'landscaping', 'luxury_pool'];
    const normalizedDiscipline =
      discipline === 'other' ? 'custom_build' : discipline;
    if (!allowed.includes(normalizedDiscipline)) {
      return res.status(400).json({ error: 'Invalid discipline' });
    }

    // Keep the client's inquiry reference (LD-…) as the trackable Project ID when converting a lead
    let projectId = generateProjectId();
    if (inquiry_id) {
      const [inq] = await pool.query(
        'SELECT lead_id, supervisor_id, assigned_staff_id FROM inquiries WHERE id = ?',
        [inquiry_id]
      );
      if (!inq[0]) {
        return res.status(404).json({ error: 'Linked inquiry not found' });
      }
      if (req.user.role === 'staff') {
        const [assignedRows] = await pool.query(
          `SELECT assigned_staff_id FROM inquiries WHERE id = ?`,
          [inquiry_id]
        );
        const [teamRows] = await pool.query(
          'SELECT staff_id FROM inquiry_staff WHERE inquiry_id = ? AND staff_id = ?',
          [inquiry_id, req.user.id]
        );
        const primaryStaff = assignedRows[0]?.assigned_staff_id;
        if (primaryStaff !== req.user.id && teamRows.length === 0) {
          return res.status(403).json({
            error: 'Lead must be assigned to you before you can convert it to a project',
          });
        }
      }
      if (inq[0]?.lead_id) {
        projectId = String(inq[0].lead_id).toUpperCase();
      }
      if (!supervisor_id && inq[0]?.supervisor_id) {
        supervisor_id = inq[0].supervisor_id;
      }
      const [inquirySupervisors] = await pool.query(
        'SELECT supervisor_id FROM inquiry_supervisors WHERE inquiry_id = ?',
        [inquiry_id]
      );
      if (inquirySupervisors.length > 0) {
        supervisor_id = inquirySupervisors[0].supervisor_id;
      }
    }

    const [result] = await pool.query(
      `INSERT INTO projects (project_id, title, discipline, supervisor_id, inquiry_id, location, start_date, end_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        title,
        normalizedDiscipline,
        supervisor_id || null,
        inquiry_id || null,
        location || null,
        start_date || null,
        end_date || null,
      ]
    );

    if (inquiry_id) {
      await pool.query('UPDATE inquiries SET status = ? WHERE id = ?', ['won', inquiry_id]);
      const [inquirySupervisors] = await pool.query(
        'SELECT supervisor_id FROM inquiry_supervisors WHERE inquiry_id = ? ORDER BY supervisor_id',
        [inquiry_id]
      );
      const supervisorIds = inquirySupervisors.length
        ? inquirySupervisors.map((row) => row.supervisor_id)
        : supervisor_id
          ? [supervisor_id]
          : [];
      if (supervisorIds.length) {
        await setInquirySupervisorAssignments(pool, inquiry_id, supervisorIds);
      }
    }

    if (supervisor_id) {
      await syncProjectSupervisorJunction(pool, result.insertId, supervisor_id);
    }

    await createNotification(pool, 'new_project', `New project created: ${title} (${projectId})`, {
      project_id: projectId,
    });

    res.status(201).json({ id: result.insertId, project_id: projectId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'A project with this reference ID already exists',
      });
    }
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/phase', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const { current_phase } = req.body;
    const phases = ['planning', 'foundation', 'structure', 'mep', 'finishing', 'handover'];
    if (!phases.includes(current_phase)) {
      return res.status(400).json({ error: 'Invalid phase' });
    }

    if (!(await requireStaffProjectAccess(pool, req, res, req.params.id))) return;

    const [result] = await pool.query('UPDATE projects SET current_phase = ? WHERE id = ?', [
      current_phase,
      req.params.id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await createNotification(
      pool,
      'phase_change',
      `Project #${req.params.id} moved to ${current_phase}`,
      { project_id: req.params.id, phase: current_phase }
    );

    res.json({ message: 'Phase updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const { title, discipline, supervisor_id, status, location, start_date, end_date } = req.body;
    const updates = [];
    const values = [];

    if (title !== undefined) {
      const nextTitle = title?.trim();
      if (!nextTitle) return res.status(400).json({ error: 'Project title is required' });
      updates.push('title = ?');
      values.push(nextTitle);
    }
    if (discipline !== undefined) {
      const allowed = ['custom_build', 'renovation', 'landscaping', 'luxury_pool'];
      const normalizedDiscipline = discipline === 'other' ? 'custom_build' : discipline;
      if (!allowed.includes(normalizedDiscipline)) {
        return res.status(400).json({ error: 'Invalid discipline' });
      }
      updates.push('discipline = ?');
      values.push(normalizedDiscipline);
    }
    if (supervisor_id !== undefined) {
      updates.push('supervisor_id = ?');
      values.push(supervisor_id || null);
    }
    if (status !== undefined) {
      const valid = ['active', 'completed', 'on_hold'];
      if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
      updates.push('status = ?');
      values.push(status);
    }
    if (location !== undefined) {
      updates.push('location = ?');
      values.push(location);
    }
    if (start_date !== undefined) {
      updates.push('start_date = ?');
      values.push(start_date || null);
    }
    if (end_date !== undefined) {
      updates.push('end_date = ?');
      values.push(end_date || null);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    if (!(await requireStaffProjectAccess(pool, req, res, req.params.id))) return;

    values.push(req.params.id);
    const [result] = await pool.query(
      `UPDATE projects SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (supervisor_id !== undefined) {
      await syncInquirySupervisorsFromProject(
        pool,
        req.params.id,
        supervisor_id ? [Number(supervisor_id)] : []
      );
      if (supervisor_id) {
        await syncProjectSupervisorJunction(pool, Number(req.params.id), Number(supervisor_id));
      }
    }

    await createNotification(pool, 'project_update', `Project #${req.params.id} updated`, {
      project_id: req.params.id,
    });

    res.json({ message: 'Project updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    if (!(await requireStaffProjectAccess(pool, req, res, req.params.id))) return;

    const [allocations] = await pool.query(
      'SELECT id FROM resource_allocations WHERE project_id = ?',
      [req.params.id]
    );
    if (allocations.length > 0) {
      return res.status(400).json({
        error: 'Release all resource allocations before deleting this project.',
      });
    }

    await pool.query('DELETE FROM site_updates WHERE project_id = ?', [req.params.id]);
    const [result] = await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await createNotification(pool, 'project_deleted', `Project #${req.params.id} removed`, {
      project_id: req.params.id,
    });

    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
