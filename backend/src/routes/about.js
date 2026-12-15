const express = require('express');
const pool = require('../config/db');

const router = express.Router();

/** Company founding year — drives live "Years of Experience". */
const FOUNDING_YEAR = Number(process.env.COMPANY_FOUNDING_YEAR) || 2006;
/** Marketing floor for completed projects; grows automatically after live DB totals pass it. */
const PROJECTS_BASELINE = Number(process.env.ABOUT_PROJECTS_BASELINE) || 2500;

router.get('/stats', async (_req, res) => {
  try {
    const yearsExperience = Math.max(1, new Date().getFullYear() - FOUNDING_YEAR);

    const [projectRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM projects WHERE status IN ('completed', 'active', 'on_hold')`
    );
    const [portfolioRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM portfolio_projects`
    );
    const [disciplineRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM (
         SELECT discipline FROM projects WHERE discipline IS NOT NULL AND discipline <> ''
         UNION
         SELECT discipline FROM portfolio_projects WHERE discipline IS NOT NULL AND discipline <> ''
       ) d`
    );

    const liveProjects =
      Number(projectRows[0]?.total || 0) + Number(portfolioRows[0]?.total || 0);
    const projectsCompleted = Math.max(PROJECTS_BASELINE, liveProjects);
    const buildingDisciplines = Math.max(Number(disciplineRows[0]?.total || 0), 4);

    res.json({
      yearsExperience,
      projectsCompleted,
      buildingDisciplines,
      foundingYear: FOUNDING_YEAR,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
