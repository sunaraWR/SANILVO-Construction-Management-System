const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { trimMax, requireSanilvoOrgEmail } = require('../utils/validation');

const router = express.Router();

const avatarDir = path.join(__dirname, '../../uploads/avatars');
if (!fs.existsSync(avatarDir)) fs.mkdirSync(avatarDir, { recursive: true });

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `user-${req.user.id}-${Date.now()}${ext}`);
  },
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only image uploads are allowed'));
  },
});

async function ensureAvatarColumn() {
  if (process.env.USE_JSON_DB === 'true') return;
  try {
    await pool.query('ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500) NULL AFTER role');
  } catch {
    /* exists */
  }
}

function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    avatar_url: row.avatar_url || null,
  };
}

function deleteAvatarFile(avatarUrl) {
  if (!avatarUrl || !avatarUrl.startsWith('/uploads/avatars/')) return;
  const filePath = path.join(__dirname, '../..', avatarUrl);
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    /* ignore */
  }
}

function handleAvatarUpload(req, res, next) {
  avatarUpload.single('avatar')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Profile photo must be 2 MB or smaller' });
    }
    return res.status(400).json({ error: err.message || 'Invalid upload' });
  });
}

router.post('/login', async (req, res) => {
  try {
    await ensureAvatarColumn();
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const orgEmail = requireSanilvoOrgEmail(email);
    if (orgEmail.error) {
      return res.status(400).json({ error: orgEmail.error });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [orgEmail.email]);
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: publicUser(user),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', authenticate, async (req, res) => {
  try {
    await ensureAvatarColumn();
    const [rows] = await pool.query(
      'SELECT id, email, name, role, avatar_url FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json(publicUser(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/me', authenticate, async (req, res) => {
  try {
    await ensureAvatarColumn();
    const { name, current_password, new_password } = req.body;
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    const user = rows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    const updates = [];
    const values = [];

    if (name !== undefined) {
      const nextName = trimMax(name, 255);
      if (!nextName) return res.status(400).json({ error: 'Name is required' });
      updates.push('name = ?');
      values.push(nextName);
    }

    if (new_password !== undefined) {
      const nextPassword = String(new_password);
      if (nextPassword.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters' });
      }
      if (!current_password) {
        return res.status(400).json({ error: 'Current password is required to set a new password' });
      }
      const valid = await bcrypt.compare(current_password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }
      updates.push('password_hash = ?');
      values.push(await bcrypt.hash(nextPassword, 10));
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    values.push(req.user.id);
    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);

    const [updated] = await pool.query(
      'SELECT id, email, name, role, avatar_url FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json(publicUser(updated[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/me/avatar', authenticate, handleAvatarUpload, async (req, res) => {
  try {
    await ensureAvatarColumn();
    if (!req.file) {
      return res.status(400).json({ error: 'Profile photo is required' });
    }

    const [rows] = await pool.query('SELECT avatar_url FROM users WHERE id = ?', [req.user.id]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });

    deleteAvatarFile(rows[0].avatar_url);

    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await pool.query('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, req.user.id]);

    const [updated] = await pool.query(
      'SELECT id, email, name, role, avatar_url FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json(publicUser(updated[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/me/avatar', authenticate, async (req, res) => {
  try {
    await ensureAvatarColumn();
    const [rows] = await pool.query('SELECT avatar_url FROM users WHERE id = ?', [req.user.id]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });

    deleteAvatarFile(rows[0].avatar_url);
    await pool.query('UPDATE users SET avatar_url = NULL WHERE id = ?', [req.user.id]);

    const [updated] = await pool.query(
      'SELECT id, email, name, role, avatar_url FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json(publicUser(updated[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
