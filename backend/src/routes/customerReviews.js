const crypto = require('crypto');
const { createRateLimiter } = require('../middleware/rateLimit');
const { authenticate, authorize } = require('../middleware/auth');
const db = require('../config/db');
const admin = [authenticate, authorize('admin')];
const digest = code => crypto.createHash('sha256').update(code).digest('hex');
const limit = createRateLimiter({ windowMs: 60000, max: 10 });
const wrap = fn => async (req, res) => {
  try { await fn(req, res); }
  catch (err) {
    console.error('Customer reviews', err.code);
    res.status(500).json({ error: 'Reviews are unavailable. Please try again.' });
  }
};

const schema = `CREATE TABLE IF NOT EXISTS customer_reviews (
  project_pk INT PRIMARY KEY,
  code_hash CHAR(64), expires DATETIME,
  state ENUM('invited','pending','approved','rejected') DEFAULT 'invited' NOT NULL,
  name VARCHAR(80), feedback TEXT, rating TINYINT,
  quality TINYINT, communication TINYINT, delivery TINYINT, value_score TINYINT,
  photo MEDIUMBLOB, created_at DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`;
let ready;
async function ensure() {
  if (!ready) ready = db.query(schema).catch(err => { ready = null; throw err; });
  await ready;
}

const fields = `r.name,r.feedback AS text,r.rating,r.quality,r.communication,r.delivery,
 r.value_score,r.created_at,p.discipline,p.title AS project`;
const join = ' FROM projects p JOIN customer_reviews r ON p.id=r.project_pk ';
async function published(discipline) {
  if (process.env.USE_JSON_DB === 'true') return [];
  await ensure();
  const [rows] = await db.query(`SELECT ${fields}, CONCAT('client-',p.id) AS id,
    r.photo IS NOT NULL AS has_photo, 1 AS verified ${join}
    WHERE r.state='approved' AND p.status='completed'` +
    (discipline ? ' AND p.discipline=?' : ''), discipline ? [discipline] : []);
  return rows;
}

function install(router) {
  router.get('/customers', ...admin, wrap(async (_,res) => {
    await ensure();
    const [rows] = await db.query(`SELECT ${fields},p.id,p.project_id,r.state,r.expires,
      TO_BASE64(r.photo) AS preview FROM projects p LEFT JOIN customer_reviews r ON p.id=r.project_pk
      WHERE p.status='completed' ORDER BY r.state='pending' DESC,r.created_at DESC`);
    res.set('Cache-Control','no-store').json(rows);
  }));

  router.post('/customers/:id/invite', ...admin, wrap(async (req,res) => {
    await ensure();
    const code = crypto.randomBytes(12).toString('hex');
    const [result] = await db.query(`INSERT INTO customer_reviews(project_pk,code_hash,expires)
      SELECT id,?,DATE_ADD(NOW(),INTERVAL 30 DAY) FROM projects WHERE id=? AND status='completed'
      ON DUPLICATE KEY UPDATE code_hash=IF(state='invited',VALUES(code_hash),code_hash),
      expires=IF(state='invited',VALUES(expires),expires)`,[digest(code),req.params.id]);
    const [rows] = await db.query("SELECT project_pk FROM customer_reviews WHERE project_pk=? AND code_hash=? AND state='invited'",[req.params.id,digest(code)]);
    if (!result.affectedRows || !rows.length) return res.status(409).json({error:'Only completed projects without a submission qualify.'});
    res.set('Cache-Control','no-store').json({code});
  }));

  router.post('/customers',limit,wrap(async (req,res) => {
    const {code,projectId,name,text,photo,consent} = req.body;
    const scores = ['rating','quality','communication','delivery','value_score'].map(k=>req.body[k]);
    if (scores.some(n=>!Number.isInteger(n)||n<1||n>5) || consent!==true ||
        ![name,text,projectId,code].every(s=>typeof s==='string' && s.trim()) ||
        name.length>80 || text.length>2000 || !/^[a-f0-9]{24}$/i.test(code.trim()))
      return res.status(400).json({error:'Check your code, name, feedback and all five ratings.'});
    let bytes=null;
    if (photo) {
      if (typeof photo!=='string'||photo.length>1400000||!photo.startsWith('data:image/jpeg;base64,'))
        return res.status(400).json({error:'Use a smaller JPEG photo.'});
      bytes=Buffer.from(photo.split(',')[1],'base64');
      if (bytes.length<20 || bytes.readUIntBE(0,3)!==0xffd8ff || bytes.readUInt16BE(bytes.length-2)!==0xffd9)
        return res.status(400).json({error:'Invalid JPEG photo.'});
    }
    await ensure();
    const [result] = await db.query(`UPDATE customer_reviews r JOIN projects p ON p.id=r.project_pk
      SET r.name=?,r.feedback=?,r.rating=?,r.quality=?,r.communication=?,r.delivery=?,r.value_score=?,
      r.photo=?,r.created_at=NOW(),r.state='pending',r.code_hash=NULL
      WHERE p.project_id=? AND p.status='completed' AND r.state='invited' AND r.code_hash=? AND r.expires>NOW()`,
      [name.trim(),text.trim(),...scores,bytes,projectId.trim(),digest(code.trim().toLowerCase())]);
    if (!result.affectedRows) return res.status(409).json({error:'Code invalid, expired or already used for this project.'});
    res.status(201).json({state:'pending'});
  }));

  router.patch('/customers/:id',...admin,wrap(async (req,res)=>{
    const {state}=req.body;
    if (!['approved','rejected'].includes(state)) return res.status(400).json({error:'Invalid decision.'});
    await ensure();
    const [result]=await db.query("UPDATE customer_reviews SET state=? WHERE project_pk=? AND state<>'invited'",[state,req.params.id]);
    if (!result.affectedRows) return res.status(404).json({error:'Submission unavailable.'});
    res.json({state});
  }));

  router.get('/photo/:id',wrap(async(req,res)=>{
    await ensure();
    const [rows]=await db.query("SELECT r.photo"+join+"WHERE p.id=? AND p.status='completed' AND r.state='approved'",[req.params.id]);
    if(!rows[0]?.photo) return res.sendStatus(404);
    res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).type('jpeg').send(rows[0].photo);
  }));
}
module.exports={install,published,schema};
