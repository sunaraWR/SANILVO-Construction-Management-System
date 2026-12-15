function generateLeadId() {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `LD-${year}-${rand}`;
}

function generateProjectId() {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SC-${year}-${rand}`;
}

function datesOverlap(start1, end1, start2, end2) {
  return start1 <= end2 && start2 <= end1;
}

async function createNotification(pool, eventType, message, metadata = null) {
  await pool.query(
    'INSERT INTO notifications (event_type, message, metadata) VALUES (?, ?, ?)',
    [eventType, message, metadata ? JSON.stringify(metadata) : null]
  );
}

module.exports = {
  generateLeadId,
  generateProjectId,
  datesOverlap,
  createNotification,
};
