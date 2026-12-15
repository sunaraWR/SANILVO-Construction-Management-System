

async function ensureInquiryAssignmentColumns(pool) {
  try {
    await pool.query(
      'ALTER TABLE inquiries ADD COLUMN assigned_staff_id INT NULL AFTER status'
    );
  } catch {
    /* exists */
  }
  try {
    await pool.query(
      'ALTER TABLE inquiries ADD COLUMN supervisor_id INT NULL AFTER assigned_staff_id'
    );
  } catch {
    /* exists */
  }
  try {
    await pool.query(
      'ALTER TABLE inquiries ADD CONSTRAINT fk_inquiry_assigned_staff FOREIGN KEY (assigned_staff_id) REFERENCES users(id) ON DELETE SET NULL'
    );
  } catch {
    /* exists */
  }
  try {
    await pool.query(
      'ALTER TABLE inquiries ADD CONSTRAINT fk_inquiry_supervisor FOREIGN KEY (supervisor_id) REFERENCES users(id) ON DELETE SET NULL'
    );
  } catch {
    /* exists */
  }
}

async function ensureInquiryStaffTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS inquiry_staff (
      inquiry_id INT NOT NULL,
      staff_id INT NOT NULL,
      PRIMARY KEY (inquiry_id, staff_id),
      FOREIGN KEY (inquiry_id) REFERENCES inquiries(id) ON DELETE CASCADE,
      FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
}

async function ensureInquirySupervisorsTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS inquiry_supervisors (
      inquiry_id INT NOT NULL,
      supervisor_id INT NOT NULL,
      PRIMARY KEY (inquiry_id, supervisor_id),
      FOREIGN KEY (inquiry_id) REFERENCES inquiries(id) ON DELETE CASCADE,
      FOREIGN KEY (supervisor_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
}

async function ensureProjectSupervisorsTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS project_supervisors (
      project_id INT NOT NULL,
      supervisor_id INT NOT NULL,
      PRIMARY KEY (project_id, supervisor_id),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (supervisor_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
}

async function ensureAssignmentAuditTables(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS inquiry_assignment_baseline (
      inquiry_id INT NOT NULL PRIMARY KEY,
      staff_ids JSON NOT NULL,
      supervisor_ids JSON NOT NULL,
      set_by_user_id INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (inquiry_id) REFERENCES inquiries(id) ON DELETE CASCADE,
      FOREIGN KEY (set_by_user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS inquiry_assignment_changes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      inquiry_id INT NOT NULL,
      changed_by_user_id INT NULL,
      changed_by_name VARCHAR(255) NOT NULL,
      field_type ENUM('staff', 'supervisors') NOT NULL,
      previous_ids JSON NULL,
      new_ids JSON NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (inquiry_id) REFERENCES inquiries(id) ON DELETE CASCADE,
      FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);
}

const INQUIRY_SELECT = `
  SELECT i.*,
         us.name AS assigned_staff_name,
         p.project_id AS linked_project_id,
         p.id AS linked_project_db_id
  FROM inquiries i
  LEFT JOIN users us ON i.assigned_staff_id = us.id
  LEFT JOIN projects p ON p.inquiry_id = i.id
`;

const STAFF_INQUIRY_VISIBILITY_SQL = `(
  (
    NOT EXISTS (SELECT 1 FROM inquiry_staff ist WHERE ist.inquiry_id = i.id)
    AND i.assigned_staff_id IS NULL
  )
  OR i.assigned_staff_id = ?
  OR EXISTS (SELECT 1 FROM inquiry_staff ist WHERE ist.inquiry_id = i.id AND ist.staff_id = ?)
)`;

function idsEqual(a, b) {
  const left = [...new Set((a || []).map(Number))].sort((x, y) => x - y);
  const right = [...new Set((b || []).map(Number))].sort((x, y) => x - y);
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function formatInquiryRow(row) {
  return row;
}

function inquiryHasStaffAssignment(inquiry, staffId) {
  const ids = inquiry.assigned_staff_ids || [];
  if (ids.includes(staffId)) return true;
  return inquiry.assigned_staff_id === staffId;
}

function inquiryIsUnassigned(inquiry) {
  const ids = inquiry.assigned_staff_ids || [];
  return ids.length === 0 && !inquiry.assigned_staff_id;
}

async function loadInquiryStaffMap(pool, inquiryIds) {
  if (!inquiryIds.length) return new Map();
  const [rows] = await pool.query(
    `SELECT ist.inquiry_id, u.id, u.name, u.email
     FROM inquiry_staff ist
     JOIN users u ON u.id = ist.staff_id
     WHERE ist.inquiry_id IN (?)
     ORDER BY u.name`,
    [inquiryIds]
  );
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.inquiry_id)) map.set(row.inquiry_id, []);
    map.get(row.inquiry_id).push({ id: row.id, name: row.name, email: row.email });
  }
  return map;
}

async function loadInquirySupervisorsMap(pool, inquiryIds) {
  if (!inquiryIds.length) return new Map();
  const [rows] = await pool.query(
    `SELECT ins.inquiry_id, u.id, u.name, u.email
     FROM inquiry_supervisors ins
     JOIN users u ON u.id = ins.supervisor_id
     WHERE ins.inquiry_id IN (?)
     ORDER BY u.name`,
    [inquiryIds]
  );
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.inquiry_id)) map.set(row.inquiry_id, []);
    map.get(row.inquiry_id).push({ id: row.id, name: row.name, email: row.email });
  }
  return map;
}

function parseJsonIds(value) {
  if (Array.isArray(value)) return value.map(Number);
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(Number) : [];
  } catch {
    return [];
  }
}

async function loadBaselines(pool, inquiryIds) {
  if (!inquiryIds.length) return new Map();
  const [rows] = await pool.query(
    `SELECT b.*, u.name AS set_by_name
     FROM inquiry_assignment_baseline b
     LEFT JOIN users u ON u.id = b.set_by_user_id
     WHERE b.inquiry_id IN (?)`,
    [inquiryIds]
  );
  const map = new Map();
  for (const row of rows) {
    map.set(row.inquiry_id, {
      staff_ids: parseJsonIds(row.staff_ids),
      supervisor_ids: parseJsonIds(row.supervisor_ids),
      set_by_name: row.set_by_name,
      created_at: row.created_at,
    });
  }
  return map;
}

async function loadChangeCounts(pool, inquiryIds) {
  if (!inquiryIds.length) return new Map();
  const [rows] = await pool.query(
    `SELECT inquiry_id, COUNT(*) AS change_count
     FROM inquiry_assignment_changes
     WHERE inquiry_id IN (?)
     GROUP BY inquiry_id`,
    [inquiryIds]
  );
  const map = new Map();
  for (const row of rows) map.set(row.inquiry_id, row.change_count);
  return map;
}

async function loadRecentChanges(pool, inquiryId, limit = 5) {
  const [rows] = await pool.query(
    `SELECT id, changed_by_name, field_type, message, created_at
     FROM inquiry_assignment_changes
     WHERE inquiry_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [inquiryId, limit]
  );
  return rows;
}

async function getUserNamesByIds(pool, ids) {
  if (!ids.length) return [];
  const [rows] = await pool.query(
    `SELECT id, name FROM users WHERE id IN (${ids.map(() => '?').join(', ')}) ORDER BY name`,
    ids
  );
  return rows.map((row) => row.name);
}

async function enrichInquiries(pool, rows) {
  const inquiryIds = rows.map((row) => row.id);
  const staffMap = await loadInquiryStaffMap(pool, inquiryIds);
  const supervisorMap = await loadInquirySupervisorsMap(pool, inquiryIds);
  const baselineMap = await loadBaselines(pool, inquiryIds);
  const changeCounts = await loadChangeCounts(pool, inquiryIds);

  return Promise.all(
    rows.map(async (row) => {
      const formatted = formatInquiryRow(row);
      const staff = staffMap.get(row.id) || [];
      const supervisors = supervisorMap.get(row.id) || [];

      formatted.assigned_staff = staff;
      formatted.assigned_staff_ids = staff.map((member) => member.id);
      formatted.assigned_staff_names = staff.map((member) => member.name).join(', ');
      if (staff.length > 0) {
        formatted.assigned_staff_id = staff[0].id;
        formatted.assigned_staff_name = formatted.assigned_staff_names;
      }

      formatted.assigned_supervisors = supervisors;
      formatted.supervisor_ids = supervisors.map((member) => member.id);
      formatted.supervisor_names = supervisors.map((member) => member.name).join(', ');
      formatted.supervisor_id = supervisors[0]?.id ?? formatted.supervisor_id ?? null;
      formatted.supervisor_name = formatted.supervisor_names || formatted.supervisor_name || null;

      const baseline = baselineMap.get(row.id);
      if (baseline) {
        formatted.baseline_staff_ids = baseline.staff_ids;
        formatted.baseline_supervisor_ids = baseline.supervisor_ids;
        formatted.baseline_staff_names = await getUserNamesByIds(pool, baseline.staff_ids);
        formatted.baseline_supervisor_names = await getUserNamesByIds(pool, baseline.supervisor_ids);
        formatted.baseline_set_by = baseline.set_by_name;
        formatted.assignment_modified =
          !idsEqual(formatted.assigned_staff_ids, baseline.staff_ids) ||
          !idsEqual(formatted.supervisor_ids, baseline.supervisor_ids);
      } else {
        formatted.assignment_modified = false;
      }

      formatted.assignment_change_count = changeCounts.get(row.id) || 0;

      if (formatted.linked_project_id && formatted.status !== 'lost') {
        formatted.project_created = true;
        if (formatted.status !== 'won') {
          formatted.status = 'won';
        }
      } else {
        formatted.project_created = false;
      }

      return formatted;
    })
  );
}

async function setInquiryStaffAssignments(pool, inquiryId, staffIds) {
  const uniqueIds = [...new Set(staffIds.filter(Boolean).map(Number))];
  if (uniqueIds.length > 0) {
    const [valid] = await pool.query(
      `SELECT id FROM users WHERE role = 'staff' AND id IN (${uniqueIds.map(() => '?').join(', ')})`,
      uniqueIds
    );
    if (valid.length !== uniqueIds.length) {
      throw new Error('Invalid staff member');
    }
  }

  await pool.query('DELETE FROM inquiry_staff WHERE inquiry_id = ?', [inquiryId]);
  for (const staffId of uniqueIds) {
    await pool.query('INSERT INTO inquiry_staff (inquiry_id, staff_id) VALUES (?, ?)', [
      inquiryId,
      staffId,
    ]);
  }

  await pool.query('UPDATE inquiries SET assigned_staff_id = ? WHERE id = ?', [
    uniqueIds[0] || null,
    inquiryId,
  ]);

  return uniqueIds;
}

async function setInquirySupervisorAssignments(pool, inquiryId, supervisorIds) {
  const uniqueIds = [...new Set(supervisorIds.filter(Boolean).map(Number))];
  if (uniqueIds.length > 0) {
    const [valid] = await pool.query(
      `SELECT id FROM users WHERE role = 'supervisor' AND id IN (${uniqueIds.map(() => '?').join(', ')})`,
      uniqueIds
    );
    if (valid.length !== uniqueIds.length) {
      throw new Error('Invalid supervisor');
    }
  }

  await pool.query('DELETE FROM inquiry_supervisors WHERE inquiry_id = ?', [inquiryId]);
  for (const supervisorId of uniqueIds) {
    await pool.query('INSERT INTO inquiry_supervisors (inquiry_id, supervisor_id) VALUES (?, ?)', [
      inquiryId,
      supervisorId,
    ]);
  }

  await pool.query('UPDATE inquiries SET supervisor_id = ? WHERE id = ?', [
    uniqueIds[0] || null,
    inquiryId,
  ]);

  await syncProjectSupervisorsFromInquiry(pool, inquiryId, uniqueIds);
  return uniqueIds;
}

async function syncProjectSupervisorsFromInquiry(pool, inquiryId, supervisorIds) {
  const [projects] = await pool.query('SELECT id FROM projects WHERE inquiry_id = ?', [inquiryId]);
  if (!projects[0]) return;

  const projectId = projects[0].id;
  await pool.query('DELETE FROM project_supervisors WHERE project_id = ?', [projectId]);
  for (const supervisorId of supervisorIds) {
    await pool.query('INSERT INTO project_supervisors (project_id, supervisor_id) VALUES (?, ?)', [
      projectId,
      supervisorId,
    ]);
  }
  await pool.query('UPDATE projects SET supervisor_id = ? WHERE id = ?', [
    supervisorIds[0] || null,
    projectId,
  ]);
}

async function syncInquirySupervisorsFromProject(pool, projectId, supervisorIds) {
  const [projects] = await pool.query('SELECT inquiry_id FROM projects WHERE id = ?', [projectId]);
  if (!projects[0]?.inquiry_id) return;
  await setInquirySupervisorAssignments(pool, projects[0].inquiry_id, supervisorIds);
}

async function ensureAssignmentBaseline(pool, inquiryId, staffIds, supervisorIds, adminUserId) {
  const [existing] = await pool.query(
    'SELECT inquiry_id FROM inquiry_assignment_baseline WHERE inquiry_id = ?',
    [inquiryId]
  );
  if (existing[0]) return false;

  await pool.query(
    `INSERT INTO inquiry_assignment_baseline (inquiry_id, staff_ids, supervisor_ids, set_by_user_id)
     VALUES (?, ?, ?, ?)`,
    [
      inquiryId,
      JSON.stringify(staffIds || []),
      JSON.stringify(supervisorIds || []),
      adminUserId || null,
    ]
  );
  return true;
}

async function recordAssignmentChange(
  pool,
  { inquiryId, user, fieldType, previousIds, newIds, leadId, baseline }
) {
  const previousNames = await getUserNamesByIds(pool, previousIds || []);
  const newNames = await getUserNamesByIds(pool, newIds || []);
  const baselineNames =
    fieldType === 'staff'
      ? await getUserNamesByIds(pool, baseline?.staff_ids || [])
      : await getUserNamesByIds(pool, baseline?.supervisor_ids || []);

  let message = `${user.name} updated ${fieldType} on ${leadId}: ${previousNames.join(', ') || 'none'} → ${newNames.join(', ') || 'none'}`;
  if (baseline) {
    const differsFromBaseline =
      fieldType === 'staff'
        ? !idsEqual(newIds, baseline.staff_ids)
        : !idsEqual(newIds, baseline.supervisor_ids);
    if (differsFromBaseline) {
      message += `. Admin original ${fieldType}: ${baselineNames.join(', ') || 'none'}`;
    }
  }

  await pool.query(
    `INSERT INTO inquiry_assignment_changes
      (inquiry_id, changed_by_user_id, changed_by_name, field_type, previous_ids, new_ids, message)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      inquiryId,
      user.id,
      user.name,
      fieldType,
      JSON.stringify(previousIds || []),
      JSON.stringify(newIds || []),
      message,
    ]
  );

  return message;
}

async function backfillInquirySupervisorsFromProjects(pool) {
  const [projects] = await pool.query(
    `SELECT p.inquiry_id, p.supervisor_id
     FROM projects p
     WHERE p.inquiry_id IS NOT NULL AND p.supervisor_id IS NOT NULL`
  );
  let count = 0;
  for (const project of projects) {
    const [existing] = await pool.query(
      'SELECT 1 FROM inquiry_supervisors WHERE inquiry_id = ? LIMIT 1',
      [project.inquiry_id]
    );
    if (existing[0]) continue;
    await setInquirySupervisorAssignments(pool, project.inquiry_id, [project.supervisor_id]);
    count += 1;
  }
  return count;
}

async function syncInquiryWonStatusFromProjects(pool) {
  const [result] = await pool.query(`
    UPDATE inquiries i
    INNER JOIN projects p ON p.inquiry_id = i.id
    SET i.status = 'won'
    WHERE i.status NOT IN ('won', 'lost')
  `);
  return result.affectedRows || 0;
}

module.exports = {
  ensureInquiryAssignmentColumns,
  ensureInquiryStaffTable,
  ensureInquirySupervisorsTable,
  ensureProjectSupervisorsTable,
  ensureAssignmentAuditTables,
  INQUIRY_SELECT,
  STAFF_INQUIRY_VISIBILITY_SQL,
  formatInquiryRow,
  enrichInquiries,
  setInquiryStaffAssignments,
  setInquirySupervisorAssignments,
  inquiryHasStaffAssignment,
  inquiryIsUnassigned,
  idsEqual,
  syncInquirySupervisorsFromProject,
  syncProjectSupervisorsFromInquiry,
  ensureAssignmentBaseline,
  recordAssignmentChange,
  loadBaselines,
  loadRecentChanges,
  backfillInquirySupervisorsFromProjects,




  syncInquiryWonStatusFromProjects,
};
