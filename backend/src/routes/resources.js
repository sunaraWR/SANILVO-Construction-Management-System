const express = require('express');
const pool = require('../config/db');
const { datesOverlap, createNotification } = require('../utils/helpers');
const { authenticate, authorize } = require('../middleware/auth');
const { isValidResourceType, normalizeResourceType, generateResourceIdentifier } = require('../resourceTypes');
const { syncInquirySupervisorsFromProject } = require('../inquirySchema');
const { requireStaffProjectAccess } = require('../utils/projectAccess');

const router = express.Router();

async function ensureAllocationColumns() {
  if (process.env.USE_JSON_DB === 'true') return;
  try {
    await pool.query(
      'ALTER TABLE resource_allocations ADD COLUMN supervisor_id INT NULL AFTER project_id'
    );
  } catch {
    /* column exists */
  }
  try {
    await pool.query(
      'ALTER TABLE resource_allocations ADD COLUMN budget_amount VARCHAR(120) NULL AFTER supervisor_id'
    );
  } catch {
    /* column exists */
  }
  try {
    await pool.query(
      'ALTER TABLE resources ADD COLUMN type_custom VARCHAR(255) NULL AFTER type'
    );
  } catch {
    /* column exists */
  }
}

async function resolveResourceId(
  pool,
  { resource_id, resource_name, resource_type, resource_type_custom, identifier }
) {
  if (resource_id) {
    const [rows] = await pool.query('SELECT id FROM resources WHERE id = ?', [resource_id]);
    if (!rows[0]) throw Object.assign(new Error('Resource not found'), { status: 404 });
    return rows[0].id;
  }

  const name = resource_name?.trim();
  const type = normalizeResourceType(resource_type);
  const typeCustom =
    type === 'other' && resource_type_custom?.trim() ? resource_type_custom.trim() : null;
  if (!name || !resource_type) {
    throw Object.assign(new Error('Type the resource name and category to allocate'), { status: 400 });
  }
  if (type === 'other' && !typeCustom) {
    throw Object.assign(new Error('Describe the resource type when category is Other'), { status: 400 });
  }
  if (!isValidResourceType(resource_type)) {
    throw Object.assign(new Error('Invalid resource category'), { status: 400 });
  }

  const ref = identifier?.trim();
  if (ref) {
    const [byRef] = await pool.query('SELECT id FROM resources WHERE identifier = ?', [ref]);
    if (byRef[0]) return byRef[0].id;
  }

  const [byName] = await pool.query(
    type === 'other'
      ? 'SELECT id FROM resources WHERE LOWER(name) = LOWER(?) AND type = ? AND LOWER(COALESCE(type_custom, \'\')) = LOWER(?) LIMIT 1'
      : 'SELECT id FROM resources WHERE LOWER(name) = LOWER(?) AND type = ? AND type_custom IS NULL LIMIT 1',
    type === 'other' ? [name, type, typeCustom] : [name, type]
  );
  if (byName[0]) return byName[0].id;

  let newRef = ref || generateResourceIdentifier(type);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const [result] = await pool.query(
        'INSERT INTO resources (name, type, type_custom, identifier, status) VALUES (?, ?, ?, ?, ?)',
        [name, type, typeCustom, newRef, 'available']
      );
      return result.insertId;
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY' && !ref) {
        newRef = generateResourceIdentifier(type);
        continue;
      }
      throw err;
    }
  }
  throw new Error('Could not register resource');
}

function mapResourceRow(row) {
  return { ...row, type: normalizeResourceType(row.type) };
}

router.get('/', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM resources ORDER BY type, name');
    res.json(rows.map(mapResourceRow));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const { name, type, type_custom, identifier, status } = req.body;
    if (!name?.trim() || !type || !identifier?.trim()) {
      return res.status(400).json({ error: 'Name, type, and identifier are required' });
    }
    if (!isValidResourceType(type)) {
      return res.status(400).json({ error: 'Invalid resource type' });
    }

    const normalizedType = normalizeResourceType(type);
    const typeCustom =
      normalizedType === 'other' && type_custom?.trim() ? type_custom.trim() : null;
    if (normalizedType === 'other' && !typeCustom) {
      return res.status(400).json({ error: 'Describe the resource type when category is Other' });
    }

    const [result] = await pool.query(
      'INSERT INTO resources (name, type, type_custom, identifier, status) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), normalizedType, typeCustom, identifier.trim(), status || 'available']
    );

    res.status(201).json({ id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Resource identifier already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const { name, type, type_custom, identifier, status } = req.body;
    if (!name?.trim() || !type || !identifier?.trim()) {
      return res.status(400).json({ error: 'Name, type, and identifier are required' });
    }
    if (!isValidResourceType(type)) {
      return res.status(400).json({ error: 'Invalid resource type' });
    }
    const normalizedType = normalizeResourceType(type);
    const typeCustom =
      normalizedType === 'other' && type_custom?.trim() ? type_custom.trim() : null;
    if (normalizedType === 'other' && !typeCustom) {
      return res.status(400).json({ error: 'Describe the resource type when category is Other' });
    }
    const validStatus = ['available', 'in_use', 'maintenance'];
    if (status && !validStatus.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const [result] = await pool.query(
      'UPDATE resources SET name = ?, type = ?, type_custom = ?, identifier = ?, status = ? WHERE id = ?',
      [name.trim(), normalizedType, typeCustom, identifier.trim(), status || 'available', req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Resource not found' });
    res.json({ message: 'Resource updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const [active] = await pool.query(
      'SELECT id FROM resource_allocations WHERE resource_id = ? LIMIT 1',
      [req.params.id]
    );
    if (active.length) {
      return res.status(400).json({
        error: 'Release all allocations for this resource before deleting it',
      });
    }

    const [result] = await pool.query('DELETE FROM resources WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Resource not found' });
    res.json({ message: 'Resource deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/allocations', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    await ensureAllocationColumns();
    const [rows] = await pool.query(`
      SELECT ra.*, r.name AS resource_name, r.type AS resource_type, r.type_custom AS resource_type_custom,
             r.identifier,
             p.id AS project_internal_id,
             p.project_id AS project_code,
             p.title AS project_title,
             p.status AS project_status,
             COALESCE(us.name, up.name) AS supervisor_name,
             ra.budget_amount, i.budget_bracket
      FROM resource_allocations ra
      JOIN resources r ON ra.resource_id = r.id
      JOIN projects p ON ra.project_id = p.id
      LEFT JOIN users us ON ra.supervisor_id = us.id
      LEFT JOIN users up ON p.supervisor_id = up.id
      LEFT JOIN inquiries i ON p.inquiry_id = i.id
      ORDER BY ra.start_date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/allocations', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const {
      resource_id,
      resource_name,
      resource_type,
      resource_type_custom,
      identifier,
      project_id,
      supervisor_id,
      budget_amount,
      start_date,
      end_date,
    } = req.body;

    if (!project_id || !start_date || !end_date) {
      return res.status(400).json({ error: 'Project and dates are required' });
    }

    if (!supervisor_id) {
      return res.status(400).json({ error: 'Supervisor is required for this allocation' });
    }

    const normalizedType = resource_type ? normalizeResourceType(resource_type) : null;
    if (normalizedType === 'other' && !resource_type_custom?.trim()) {
      return res.status(400).json({ error: 'Describe the resource type when category is Other' });
    }
    if (normalizedType === 'financial_budget' && !budget_amount?.trim()) {
      return res.status(400).json({ error: 'Budget amount is required for budget allocations' });
    }

    if (new Date(start_date) > new Date(end_date)) {
      return res.status(400).json({ error: 'Start date must be before end date' });
    }

    if (!(await requireStaffProjectAccess(pool, req, res, project_id))) return;

    await ensureAllocationColumns();

    let resolvedResourceId;
    try {
      resolvedResourceId = await resolveResourceId(pool, {
        resource_id,
        resource_name,
        resource_type,
        resource_type_custom,
        identifier,
      });
    } catch (err) {
      return res.status(err.status || 500).json({ error: err.message });
    }

    const [existing] = await pool.query(
      'SELECT * FROM resource_allocations WHERE resource_id = ?',
      [resolvedResourceId]
    );

    for (const alloc of existing) {
      if (datesOverlap(start_date, end_date, alloc.start_date, alloc.end_date)) {
        const [resource] = await pool.query('SELECT name, identifier FROM resources WHERE id = ?', [
          resolvedResourceId,
        ]);
        const [project] = await pool.query('SELECT project_id, title FROM projects WHERE id = ?', [
          alloc.project_id,
        ]);
        return res.status(409).json({
          error: 'Resource double-booking detected',
          details: `${resource[0]?.name} (${resource[0]?.identifier}) is already assigned to ${project[0]?.title} (${project[0]?.project_id}) during overlapping dates.`,
        });
      }
    }

    await pool.query(
      `INSERT INTO resource_allocations (resource_id, project_id, supervisor_id, budget_amount, start_date, end_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        resolvedResourceId,
        project_id,
        supervisor_id,
        budget_amount?.trim() || null,
        start_date,
        end_date,
      ]
    );

    await pool.query('UPDATE resources SET status = ? WHERE id = ?', ['in_use', resolvedResourceId]);

    await pool.query('UPDATE projects SET supervisor_id = ? WHERE id = ? AND supervisor_id IS NULL', [
      supervisor_id,
      project_id,
    ]);

    await syncInquirySupervisorsFromProject(pool, project_id, [Number(supervisor_id)]);

    const [allocated] = await pool.query('SELECT name FROM resources WHERE id = ?', [resolvedResourceId]);
    await createNotification(
      pool,
      'resource_allocated',
      `${allocated[0]?.name || 'Resource'} allocated to project #${project_id}`,
      { resource_id: resolvedResourceId, project_id }
    );

    res.status(201).json({ message: 'Resource allocated successfully', resource_id: resolvedResourceId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function releaseAllocationById(allocationId) {
  const [rows] = await pool.query('SELECT * FROM resource_allocations WHERE id = ?', [allocationId]);
  if (!rows[0]) return false;

  const resourceId = rows[0].resource_id;
  await pool.query('DELETE FROM resource_allocations WHERE id = ?', [allocationId]);

  const [remaining] = await pool.query(
    'SELECT id FROM resource_allocations WHERE resource_id = ?',
    [resourceId]
  );
  if (remaining.length === 0) {
    await pool.query('UPDATE resources SET status = ? WHERE id = ?', ['available', resourceId]);
  }

  await createNotification(pool, 'resource_released', `Allocation #${allocationId} removed`, {
    resource_id: resourceId,
  });
  return true;
}

router.delete(
  '/allocations/project/:projectId',
  authenticate,
  authorize('admin', 'staff'),
  async (req, res) => {
    try {
      const projectId = Number(req.params.projectId);
      if (!projectId) {
        return res.status(400).json({ error: 'Invalid project id' });
      }

      const [projectRows] = await pool.query('SELECT id, title, status FROM projects WHERE id = ?', [
        projectId,
      ]);
      if (!projectRows[0]) {
        return res.status(404).json({ error: 'Project not found' });
      }

      if (!(await requireStaffProjectAccess(pool, req, res, projectId))) return;

      const [allocations] = await pool.query(
        'SELECT id FROM resource_allocations WHERE project_id = ?',
        [projectId]
      );
      if (!allocations.length) {
        return res.json({ message: 'No allocations to release', released: 0 });
      }

      for (const row of allocations) {
        await releaseAllocationById(row.id);
      }

      res.json({
        message: `Released ${allocations.length} allocation(s) from ${projectRows[0].title}`,
        released: allocations.length,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.delete('/allocations/:id', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT project_id FROM resource_allocations WHERE id = ?', [
      req.params.id,
    ]);
    if (!rows[0]) return res.status(404).json({ error: 'Allocation not found' });
    if (!(await requireStaffProjectAccess(pool, req, res, rows[0].project_id))) return;

    const removed = await releaseAllocationById(req.params.id);
    if (!removed) return res.status(404).json({ error: 'Allocation not found' });
    res.json({ message: 'Allocation removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
