const express = require('express');

const multer = require('multer');

const path = require('path');

const fs = require('fs');

const pool = require('../config/db');

const { createNotification } = require('../utils/helpers');

const { authenticate, authorize } = require('../middleware/auth');

const { supervisorAssignedToProject } = require('../utils/projectAccess');



const router = express.Router();



const uploadDir = path.join(__dirname, '../../uploads');

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });



const storage = multer.diskStorage({

  destination: (_req, _file, cb) => cb(null, uploadDir),

  filename: (_req, file, cb) => {

    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;

    cb(null, unique);

  },

});



const upload = multer({

  storage,

  limits: { fileSize: 5 * 1024 * 1024 },

  fileFilter: (_req, file, cb) => {

    if (/^image\//.test(file.mimetype)) cb(null, true);

    else cb(new Error('Only image uploads are allowed'));

  },

});



function deleteUploadFile(photoUrl) {

  if (!photoUrl || !photoUrl.startsWith('/uploads/')) return;

  const filePath = path.join(__dirname, '../..', photoUrl);

  try {

    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  } catch {

    /* ignore missing files */

  }

}



function handleUpload(req, res, next) {

  upload.single('photo')(req, res, (err) => {

    if (!err) return next();

    if (err.code === 'LIMIT_FILE_SIZE') {

      return res.status(400).json({ error: 'Image must be 5 MB or smaller' });

    }

    return res.status(400).json({ error: err.message || 'Invalid upload' });

  });

}



async function getSiteUpdateById(id) {

  const [rows] = await pool.query(

    `SELECT su.*, u.name AS supervisor_name, p.title AS project_title, p.project_id AS project_code

     FROM site_updates su

     JOIN users u ON su.supervisor_id = u.id

     JOIN projects p ON su.project_id = p.id

     WHERE su.id = ?`,

    [id]

  );

  return rows[0] || null;

}



router.post('/', authenticate, authorize('supervisor'), handleUpload, async (req, res) => {

  try {

    const { project_id, description } = req.body;

    if (!project_id || !description?.trim()) {

      return res.status(400).json({ error: 'Project and description are required' });

    }



    const [projects] = await pool.query('SELECT id, supervisor_id FROM projects WHERE id = ?', [

      project_id,

    ]);

    if (!projects[0]) return res.status(404).json({ error: 'Project not found' });



    const assigned = await supervisorAssignedToProject(pool, req.user.id, project_id);

    if (!assigned) {

      return res.status(403).json({ error: 'Not assigned to this project' });

    }



    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;



    await pool.query(

      'INSERT INTO site_updates (project_id, supervisor_id, description, photo_url) VALUES (?, ?, ?, ?)',

      [project_id, req.user.id, description.trim(), photoUrl]

    );



    await createNotification(

      pool,

      'site_update',

      `${req.user.name} posted a supervisor field log for project #${project_id}`,

      { project_id }

    );



    res.status(201).json({ message: 'Supervisor field log posted' });

  } catch (err) {

    res.status(500).json({ error: err.message });

  }

});



router.get('/:projectId', authenticate, authorize('admin', 'staff', 'supervisor'), async (req, res) => {

  try {

    const [projects] = await pool.query('SELECT id, supervisor_id FROM projects WHERE id = ?', [

      req.params.projectId,

    ]);

    if (!projects[0]) return res.status(404).json({ error: 'Project not found' });



    if (req.user.role === 'supervisor') {

      const assigned = await supervisorAssignedToProject(pool, req.user.id, req.params.projectId);

      if (!assigned) {

        return res.status(403).json({ error: 'Not assigned to this project' });

      }

    }



    const [rows] = await pool.query(

      `SELECT su.*, u.name AS supervisor_name

       FROM site_updates su

       JOIN users u ON su.supervisor_id = u.id

       WHERE su.project_id = ?

       ORDER BY su.created_at DESC`,

      [req.params.projectId]

    );

    res.json(rows);

  } catch (err) {

    res.status(500).json({ error: err.message });

  }

});



router.patch(

  '/:id',

  authenticate,

  authorize('admin', 'staff', 'supervisor'),

  handleUpload,

  async (req, res) => {

    try {

      const update = await getSiteUpdateById(req.params.id);

      if (!update) return res.status(404).json({ error: 'Field log not found' });



      if (req.user.role === 'supervisor' && update.supervisor_id !== req.user.id) {

        return res.status(403).json({ error: 'You can only edit your own field logs' });

      }



      const description = req.body.description?.trim();

      if (!description) {

        return res.status(400).json({ error: 'Description is required' });

      }



      let photoUrl = update.photo_url;

      if (req.file) {

        deleteUploadFile(update.photo_url);

        photoUrl = `/uploads/${req.file.filename}`;

      } else if (req.body.remove_photo === 'true' || req.body.remove_photo === true) {

        deleteUploadFile(update.photo_url);

        photoUrl = null;

      }



      await pool.query('UPDATE site_updates SET description = ?, photo_url = ? WHERE id = ?', [

        description,

        photoUrl,

        req.params.id,

      ]);



      res.json({ message: 'Supervisor field log updated' });

    } catch (err) {

      res.status(500).json({ error: err.message });

    }

  }

);



router.delete('/:id', authenticate, authorize('admin', 'staff', 'supervisor'), async (req, res) => {

  try {

    const update = await getSiteUpdateById(req.params.id);

    if (!update) return res.status(404).json({ error: 'Field log not found' });



    if (req.user.role === 'supervisor' && update.supervisor_id !== req.user.id) {

      return res.status(403).json({ error: 'You can only delete your own field logs' });

    }



    deleteUploadFile(update.photo_url);

    await pool.query('DELETE FROM site_updates WHERE id = ?', [req.params.id]);



    res.json({ message: 'Supervisor field log deleted' });

  } catch (err) {

    res.status(500).json({ error: err.message });

  }

});



module.exports = router;


