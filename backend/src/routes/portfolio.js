const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

const modelsDir = path.join(__dirname, '../../uploads/models');
const portfolioImagesDir = path.join(__dirname, '../../uploads/portfolio');
if (!fs.existsSync(modelsDir)) fs.mkdirSync(modelsDir, { recursive: true });
if (!fs.existsSync(portfolioImagesDir)) fs.mkdirSync(portfolioImagesDir, { recursive: true });

const managePortfolio = authorize('admin', 'staff');
const manageModels = authorize('admin', 'staff');

let modelColumnReady = false;
let modelHiddenColumnReady = false;

async function ensureModelColumn() {
  if (modelColumnReady || process.env.USE_JSON_DB === 'true') {
    modelColumnReady = true;
    return;
  }
  try {
    await pool.query(
      'ALTER TABLE portfolio_projects ADD COLUMN model_url VARCHAR(500) NULL AFTER gallery_sections'
    );
  } catch (err) {
    // Duplicate column is fine on repeat runs
    if (!/Duplicate column/i.test(err.message)) {
      // ignore other alter failures in JSON-like environments
    }
  }
  modelColumnReady = true;
}

async function ensureModelHiddenColumn() {
  if (modelHiddenColumnReady || process.env.USE_JSON_DB === 'true') {
    modelHiddenColumnReady = true;
    return;
  }
  try {
    await pool.query(
      'ALTER TABLE portfolio_projects ADD COLUMN model_hidden TINYINT(1) NOT NULL DEFAULT 0 AFTER model_url'
    );
  } catch (err) {
    if (!/Duplicate column/i.test(err.message)) {
      // ignore
    }
  }
  modelHiddenColumnReady = true;
}

async function ensurePortfolioColumns() {
  await ensureModelColumn();
  await ensureModelHiddenColumn();
}

const modelStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, modelsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.glb';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  },
});

const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, portfolioImagesDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  },
});

const modelUpload = multer({
  storage: modelStorage,
  limits: { fileSize: 40 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.glb', '.gltf'].includes(ext) || /model|gltf|octet-stream/i.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only .glb or .gltf 3D model files are allowed'));
    }
  },
});

const imageUpload = multer({
  storage: imageStorage,
  limits: { fileSize: 10 * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (
      ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext) ||
      /^image\//.test(file.mimetype)
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed (.png, .jpg, .jpeg, .webp, .gif)'));
    }
  },
});

function parseJsonField(value) {
  if (!value) return null;
  try {
    return typeof value === 'string' ? JSON.parse(value) : value;
  } catch {
    return null;
  }
}

function parseGallery(row) {
  const gallery = [];
  if (row.image_url) gallery.push(row.image_url);

  const extras = parseJsonField(row.gallery_urls);
  if (Array.isArray(extras)) {
    extras.forEach((url) => {
      if (url && !gallery.includes(url)) gallery.push(url);
    });
  }

  const gallerySections = parseJsonField(row.gallery_sections);
  const sections = Array.isArray(gallerySections)
    ? gallerySections.filter((s) => s?.title && Array.isArray(s.images) && s.images.length)
    : null;

  if (sections) {
    sections.forEach((section) => {
      section.images.forEach((url) => {
        if (url && !gallery.includes(url)) gallery.push(url);
      });
    });
  }

  return {
    ...row,
    gallery,
    gallerySections: sections,
    model_url: row.model_url || null,
    model_hidden: Boolean(row.model_hidden),
  };
}

function removeModelFile(modelUrl) {
  if (!modelUrl || !modelUrl.startsWith('/uploads/models/')) return;
  const filePath = path.join(__dirname, '../..', modelUrl.replace(/^\//, ''));
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore missing/locked files
    }
  }
}

const cardOrder = [
  'dananjaya',
  'sentido-heritance',
  'kethaka-aga',
  'colombo-house',
  'bokundara',
  'kegalle-bathroom',
  'galle-estate',
  'sky-sea',
  'gaga-bees',
  'yala-leopard',
  'wildculture',
];

function rank(row) {
  const url = row.image_url || '';
  const idx = cardOrder.findIndex((key) => url.includes(key));
  return idx === -1 ? 999 : idx;
}

router.get('/', async (req, res) => {
  try {
    await ensurePortfolioColumns();
    const { discipline } = req.query;
    let query = 'SELECT * FROM portfolio_projects';
    const params = [];

    if (discipline) {
      query += ' WHERE discipline = ?';
      params.push(discipline);
    }

    query += ' ORDER BY featured DESC, created_at DESC';
    const [rows] = await pool.query(query, params);
    res.json(rows.map(parseGallery).sort((a, b) => rank(a) - rank(b)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const DISCIPLINE_VALUES = ['custom_build', 'renovation', 'landscaping', 'luxury_pool'];

function normalizeGalleryUrls(value) {
  if (Array.isArray(value)) {
    return value.map((u) => String(u).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/[\n,]/)
      .map((u) => u.trim())
      .filter(Boolean);
  }
  return [];
}

router.post(
  '/upload-images',
  authenticate,
  managePortfolio,
  (req, res, next) => {
    imageUpload.array('images', 20)(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  },
  (req, res) => {
    if (!req.files?.length) {
      return res.status(400).json({ error: 'At least one image file is required' });
    }
    const urls = req.files.map((file) => `/uploads/portfolio/${file.filename}`);
    res.status(201).json({ urls });
  }
);

router.post('/', authenticate, managePortfolio, async (req, res) => {
  try {
    await ensurePortfolioColumns();
    const { title, discipline, description, image_url, gallery_urls, featured } = req.body;

    if (!title?.trim() || !discipline || !description?.trim() || !image_url?.trim()) {
      return res.status(400).json({ error: 'Title, discipline, description, and cover image URL are required' });
    }
    if (!DISCIPLINE_VALUES.includes(discipline)) {
      return res.status(400).json({ error: 'Invalid discipline' });
    }

    const gallery = normalizeGalleryUrls(gallery_urls);
    const [result] = await pool.query(
      `INSERT INTO portfolio_projects (title, discipline, description, image_url, gallery_urls, featured)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        discipline,
        description.trim(),
        image_url.trim(),
        gallery.length ? JSON.stringify(gallery) : null,
        featured ? 1 : 0,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM portfolio_projects WHERE id = ?', [result.insertId]);
    res.status(201).json(parseGallery(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', authenticate, managePortfolio, async (req, res) => {
  try {
    await ensurePortfolioColumns();
    const [existing] = await pool.query('SELECT * FROM portfolio_projects WHERE id = ?', [req.params.id]);
    if (!existing[0]) return res.status(404).json({ error: 'Portfolio project not found' });

    const { title, discipline, description, image_url, gallery_urls, featured, model_hidden } =
      req.body;
    if (discipline && !DISCIPLINE_VALUES.includes(discipline)) {
      return res.status(400).json({ error: 'Invalid discipline' });
    }

    const nextTitle = title?.trim() || existing[0].title;
    const nextDiscipline = discipline || existing[0].discipline;
    const nextDescription = description?.trim() || existing[0].description;
    const nextImage = image_url?.trim() || existing[0].image_url;
    const nextGallery =
      gallery_urls !== undefined
        ? normalizeGalleryUrls(gallery_urls)
        : parseJsonField(existing[0].gallery_urls) || [];
    const nextFeatured =
      featured === undefined ? existing[0].featured : featured ? 1 : 0;
    const nextModelHidden =
      model_hidden === undefined ? existing[0].model_hidden : model_hidden ? 1 : 0;

    await pool.query(
      `UPDATE portfolio_projects
       SET title = ?, discipline = ?, description = ?, image_url = ?, gallery_urls = ?, featured = ?, model_hidden = ?
       WHERE id = ?`,
      [
        nextTitle,
        nextDiscipline,
        nextDescription,
        nextImage,
        nextGallery.length ? JSON.stringify(nextGallery) : null,
        nextFeatured,
        nextModelHidden,
        req.params.id,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM portfolio_projects WHERE id = ?', [req.params.id]);
    res.json(parseGallery(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authenticate, managePortfolio, async (req, res) => {
  try {
    await ensurePortfolioColumns();
    const [rows] = await pool.query('SELECT id, model_url FROM portfolio_projects WHERE id = ?', [
      req.params.id,
    ]);
    if (!rows[0]) return res.status(404).json({ error: 'Portfolio project not found' });

    removeModelFile(rows[0].model_url);
    await pool.query('DELETE FROM portfolio_projects WHERE id = ?', [req.params.id]);
    res.json({ message: 'Portfolio project deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post(
  '/:id/model',
  authenticate,
  manageModels,
  (req, res, next) => {
    modelUpload.single('model')(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  },
  async (req, res) => {
    try {
      await ensurePortfolioColumns();
      if (!req.file) {
        return res.status(400).json({ error: '3D model file is required (.glb or .gltf)' });
      }

      const [rows] = await pool.query('SELECT id, model_url FROM portfolio_projects WHERE id = ?', [
        req.params.id,
      ]);
      if (!rows[0]) {
        removeModelFile(`/uploads/models/${req.file.filename}`);
        return res.status(404).json({ error: 'Portfolio project not found' });
      }

      const modelUrl = `/uploads/models/${req.file.filename}`;
      removeModelFile(rows[0].model_url);

      await pool.query('UPDATE portfolio_projects SET model_url = ? WHERE id = ?', [
        modelUrl,
        req.params.id,
      ]);

      res.json({ message: '3D model preview uploaded', model_url: modelUrl });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.delete('/:id/model', authenticate, manageModels, async (req, res) => {
  try {
    await ensurePortfolioColumns();
    const [rows] = await pool.query('SELECT id, model_url FROM portfolio_projects WHERE id = ?', [
      req.params.id,
    ]);
    if (!rows[0]) return res.status(404).json({ error: 'Portfolio project not found' });

    removeModelFile(rows[0].model_url);
    await pool.query('UPDATE portfolio_projects SET model_url = NULL WHERE id = ?', [req.params.id]);

    res.json({ message: '3D model preview removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
