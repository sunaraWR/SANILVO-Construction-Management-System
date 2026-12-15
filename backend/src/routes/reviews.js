const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

const customers = require('./customerReviews');
customers.install(router);

const VALID_DISCIPLINES = ['custom_build', 'renovation', 'landscaping', 'luxury_pool'];

function validateReviewPayload(body) {
  const { name, project, discipline, text, rating, image_url } = body;

  if (!name?.trim() || !project?.trim() || !text?.trim()) {
    return { error: 'Name, project, and review text are required' };
  }
  if (!VALID_DISCIPLINES.includes(discipline)) {
    return { error: 'Invalid discipline' };
  }

  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { error: 'Rating must be between 1 and 5' };
  }

  return {
    data: {
      name: name.trim(),
      project: project.trim(),
      discipline,
      text: text.trim(),
      rating: stars,
      image_url: image_url?.trim() || null,
    },
  };
}

router.get('/', async (req, res) => {
  try {
    const { discipline } = req.query;
    let query = 'SELECT * FROM client_reviews';
    const params = [];

    if (discipline) {
      query += ' WHERE discipline = ?';
      params.push(discipline);
    }

    query += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(query, params);
    const submissions = await customers.published(discipline);
    res.json([...submissions,...rows].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const validated = validateReviewPayload(req.body);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const { name, project, discipline, text, rating, image_url } = validated.data;

    const [result] = await pool.query(
      `INSERT INTO client_reviews (name, project, discipline, text, rating, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, project, discipline, text, rating, image_url]
    );

    const [rows] = await pool.query('SELECT * FROM client_reviews WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const validated = validateReviewPayload(req.body);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const { name, project, discipline, text, rating, image_url } = validated.data;

    const [result] = await pool.query(
      `UPDATE client_reviews
       SET name = ?, project = ?, discipline = ?, text = ?, rating = ?, image_url = ?
       WHERE id = ?`,
      [name, project, discipline, text, rating, image_url, req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ error: 'Review not found' });
    }

    const [rows] = await pool.query('SELECT * FROM client_reviews WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM client_reviews WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
