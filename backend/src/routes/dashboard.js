const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { requireSanilvoOrgEmail } = require('../utils/validation');

const router = express.Router();

const NOTIFICATION_EVENTS_BY_ROLE = {
  staff: new Set([
    'new_inquiry',
    'lead_status',
    'assignment_change',
    'contact',
    'resource_allocated',
    'resource_released',
    'new_project',
    'phase_change',
    'project_update',
    'project_deleted',
    'system',
  ]),
  supervisor: new Set(['site_update', 'phase_change', 'new_project', 'system']),
};

router.get('/stats', authenticate, async (req, res) => {
  try {
    const { role, id: userId } = req.user;

    if (role === 'supervisor') {
      const [[{ assignedProjects }]] = await pool.query(
        `SELECT COUNT(*) AS assignedProjects FROM projects p
         WHERE p.status = 'active'
           AND (
             p.supervisor_id = ?
             OR EXISTS (
               SELECT 1 FROM project_supervisors ps
               WHERE ps.project_id = p.id AND ps.supervisor_id = ?
             )
           )`,
        [userId, userId]
      );
      const [[{ siteUpdates }]] = await pool.query(
        'SELECT COUNT(*) AS siteUpdates FROM site_updates WHERE supervisor_id = ?',
        [userId]
      );

      return res.json({
        activeProjects: assignedProjects,
        assignedProjects,
        siteUpdates,
        openLeads: 0,
        resourcesInUse: 0,
        totalResources: 0,
        pendingInquiries: 0,
        unassignedLeads: 0,
        myAssignedLeads: 0,
        contactMessages: 0,
      });
    }

    const openLeadFilter =
      role === 'staff'
        ? `status IN ('new', 'contacted', 'quoted') AND (
            (NOT EXISTS (SELECT 1 FROM inquiry_staff ist WHERE ist.inquiry_id = inquiries.id) AND assigned_staff_id IS NULL)
            OR assigned_staff_id = ?
            OR EXISTS (SELECT 1 FROM inquiry_staff ist WHERE ist.inquiry_id = inquiries.id AND ist.staff_id = ?)
          )`
        : "status IN ('new', 'contacted', 'quoted')";
    const openLeadParams = role === 'staff' ? [userId, userId] : [];

    const pendingFilter =
      role === 'staff'
        ? `status = 'new' AND (
            (NOT EXISTS (SELECT 1 FROM inquiry_staff ist WHERE ist.inquiry_id = inquiries.id) AND assigned_staff_id IS NULL)
            OR assigned_staff_id = ?
            OR EXISTS (SELECT 1 FROM inquiry_staff ist WHERE ist.inquiry_id = inquiries.id AND ist.staff_id = ?)
          )`
        : "status = 'new'";
    const pendingParams = role === 'staff' ? [userId, userId] : [];

    const [[{ activeProjects }]] = await pool.query(
      "SELECT COUNT(*) AS activeProjects FROM projects WHERE status = 'active'"
    );
    const [[{ resourcesInUse }]] = await pool.query(
      `SELECT COUNT(DISTINCT ra.resource_id) AS resourcesInUse
       FROM resource_allocations ra
       INNER JOIN projects p ON p.id = ra.project_id
       WHERE p.status != 'completed'`
    );
    const [[{ totalResources }]] = await pool.query(
      'SELECT COUNT(*) AS totalResources FROM resources'
    );
    const [[{ openLeads }]] = await pool.query(
      `SELECT COUNT(*) AS openLeads FROM inquiries WHERE ${openLeadFilter}`,
      openLeadParams
    );
    const [[{ pendingInquiries }]] = await pool.query(
      `SELECT COUNT(*) AS pendingInquiries FROM inquiries WHERE ${pendingFilter}`,
      pendingParams
    );
    const [[{ contactMessages }]] = await pool.query(
      'SELECT COUNT(*) AS contactMessages FROM contact_messages'
    );
    const [[{ staffCount }]] = await pool.query(
      'SELECT COUNT(*) AS staffCount FROM users'
    );

    let unassignedLeads = 0;
    let myAssignedLeads = 0;
    if (role === 'staff') {
      const [[unassigned]] = await pool.query(
        `SELECT COUNT(*) AS unassignedLeads FROM inquiries i
         WHERE i.status IN ('new', 'contacted', 'quoted')
         AND NOT EXISTS (SELECT 1 FROM inquiry_staff ist WHERE ist.inquiry_id = i.id)
         AND i.assigned_staff_id IS NULL`
      );
      const [[mine]] = await pool.query(
        `SELECT COUNT(DISTINCT i.id) AS myAssignedLeads FROM inquiries i
         LEFT JOIN inquiry_staff ist ON ist.inquiry_id = i.id
         WHERE i.status IN ('new', 'contacted', 'quoted')
         AND (i.assigned_staff_id = ? OR ist.staff_id = ?)`,
        [userId, userId]
      );
      unassignedLeads = unassigned.unassignedLeads;
      myAssignedLeads = mine.myAssignedLeads;
    } else if (role === 'admin') {
      const [[unassigned]] = await pool.query(
        `SELECT COUNT(*) AS unassignedLeads FROM inquiries i
         WHERE i.status IN ('new', 'contacted', 'quoted')
         AND NOT EXISTS (SELECT 1 FROM inquiry_staff ist WHERE ist.inquiry_id = i.id)
         AND i.assigned_staff_id IS NULL`
      );
      unassignedLeads = unassigned.unassignedLeads;
    }

    const fleetUtilization = totalResources
      ? Math.round((resourcesInUse / totalResources) * 100)
      : 0;

    res.json({
      activeProjects,
      openLeads,
      resourcesInUse,
      totalResources,
      pendingInquiries,
      staffCount,
      fleetUtilization,
      unassignedLeads,
      myAssignedLeads,
      contactMessages,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/notifications', authenticate, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM notifications ORDER BY created_at DESC LIMIT 30'
    );
    const allowed = NOTIFICATION_EVENTS_BY_ROLE[req.user.role];
    const filtered = allowed
      ? rows.filter((row) => allowed.has(row.event_type))
      : rows;
    res.json(filtered);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/supervisors', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email FROM users WHERE role = 'supervisor' ORDER BY name"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/staff', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email FROM users WHERE role = 'staff' ORDER BY name"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/users', authenticate, authorize('admin'), async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, email, name, role, created_at FROM users ORDER BY name'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/users', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { email, password, name, role } = req.body;
    if (!email || !password || !name || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const orgEmail = requireSanilvoOrgEmail(email);
    if (orgEmail.error) {
      return res.status(400).json({ error: orgEmail.error });
    }

    const validRoles = ['admin', 'staff', 'supervisor'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [orgEmail.email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already exists' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)',
      [orgEmail.email, hash, name, role]
    );

    res.status(201).json({ id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

router.patch('/users/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { email, name, role, password } = req.body;
    const updates = [];
    const values = [];

    if (email !== undefined) {
      const orgEmail = requireSanilvoOrgEmail(email);
      if (orgEmail.error) {
        return res.status(400).json({ error: orgEmail.error });
      }
      const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [orgEmail.email]);
      if (existing.length > 0 && Number(existing[0].id) !== Number(req.params.id)) {
        return res.status(409).json({ error: 'Email already exists' });
      }
      updates.push('email = ?');
      values.push(orgEmail.email);
    }
    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (role !== undefined) {
      const valid = ['admin', 'staff', 'supervisor'];
      if (!valid.includes(role)) return res.status(400).json({ error: 'Invalid role' });
      updates.push('role = ?');
      values.push(role);
    }
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      updates.push('password_hash = ?');
      values.push(hash);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    values.push(req.params.id);
    const [result] = await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/users/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
