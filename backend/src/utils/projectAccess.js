async function supervisorAssignedToProject(pool, supervisorId, projectId) {
  const [rows] = await pool.query(
    `SELECT 1 FROM projects p
     WHERE p.id = ?
       AND (
         p.supervisor_id = ?
         OR EXISTS (
           SELECT 1 FROM project_supervisors ps
           WHERE ps.project_id = p.id AND ps.supervisor_id = ?
         )
       )
     LIMIT 1`,
    [projectId, supervisorId, supervisorId]
  );
  return Boolean(rows[0]);
}

async function staffCanManageProject(pool, staffId, projectId) {
  const [rows] = await pool.query('SELECT inquiry_id FROM projects WHERE id = ?', [projectId]);
  if (!rows[0]) return false;
  if (!rows[0].inquiry_id) return false;

  const [assigned] = await pool.query(
    `SELECT 1 FROM inquiries i
     LEFT JOIN inquiry_staff ist ON ist.inquiry_id = i.id
     WHERE i.id = ?
       AND (i.assigned_staff_id = ? OR ist.staff_id = ?)
     LIMIT 1`,
    [rows[0].inquiry_id, staffId, staffId]
  );
  return Boolean(assigned[0]);
}

async function requireStaffProjectAccess(pool, req, res, projectId) {
  if (req.user.role === 'admin') return true;
  if (req.user.role !== 'staff') {
    res.status(403).json({ error: 'Insufficient permissions' });
    return false;
  }
  const allowed = await staffCanManageProject(pool, req.user.id, projectId);
  if (!allowed) {
    res.status(403).json({ error: 'This project is assigned to another team member' });
    return false;
  }
  return true;
}

async function syncProjectSupervisorJunction(pool, projectId, supervisorId) {
  if (!supervisorId) return;
  await pool.query(
    'INSERT IGNORE INTO project_supervisors (project_id, supervisor_id) VALUES (?, ?)',
    [projectId, supervisorId]
  );
}

async function resolvePortfolioModelUrl(pool, project) {
  const [rows] = await pool.query(
    `SELECT model_url, title FROM portfolio_projects
     WHERE model_url IS NOT NULL AND model_url != '' AND model_hidden = 0`
  );
  const title = String(project.title || '').toLowerCase();
  for (const row of rows) {
    const portfolioTitle = String(row.title || '').toLowerCase();
    if (!portfolioTitle) continue;
    if (title.includes(portfolioTitle.slice(0, 24)) || portfolioTitle.includes(title.slice(0, 24))) {
      return row.model_url;
    }
  }
  return null;
}

module.exports = {
  supervisorAssignedToProject,
  staffCanManageProject,
  requireStaffProjectAccess,
  syncProjectSupervisorJunction,
  resolvePortfolioModelUrl,
};
