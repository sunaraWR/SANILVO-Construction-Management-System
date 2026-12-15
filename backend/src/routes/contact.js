const express = require('express');
const pool = require('../config/db');
const { createNotification } = require('../utils/helpers');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

const { validateContactPayload } = require('../utils/validation');
const { createRateLimiter } = require('../middleware/rateLimit');

const publicFormLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many submissions. Try again later.',
});

router.post('/', publicFormLimiter, async (req, res) => {
  try {
    const validated = validateContactPayload(req.body);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }
    const { name, email, message } = validated.data;

    await pool.query(
      'INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)',
      [name, email, message]
    );

    await createNotification(
      pool,
      'contact',
      `New contact message from ${name}`,
      { email }
    );

    res.status(201).json({ message: 'Message sent successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 50'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM contact_messages WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Message not found' });
    }
    res.json({ message: 'Message deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
