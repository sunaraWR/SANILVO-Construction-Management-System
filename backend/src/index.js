require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const inquiryRoutes = require('./routes/inquiries');
const projectRoutes = require('./routes/projects');
const resourceRoutes = require('./routes/resources');
const siteUpdateRoutes = require('./routes/siteUpdates');
const dashboardRoutes = require('./routes/dashboard');
const portfolioRoutes = require('./routes/portfolio');
const contactRoutes = require('./routes/contact');
const reviewRoutes = require('./routes/reviews');
const aboutRoutes = require('./routes/about');
const { testConnection } = require('./config/db');
const { createRateLimiter } = require('./middleware/rateLimit');

const app = express();
const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('Set a random JWT_SECRET of at least 32 characters');

if (process.env.USE_JSON_DB === 'true') throw new Error('This release requires MySQL');

const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many attempts. Try again later.',
});

app.get('/api/health', async (_req, res) => {
  if (process.env.USE_JSON_DB === 'true') {
    return res.json({ status: 'ok', service: 'Sanilvo Management API', version: '1.0.0', database: 'json' });
  }
  const ok = await testConnection();
  if (!ok) {
    return res.status(503).json({ status: 'error', error: 'MySQL not connected. Run setup-mysql.ps1' });
  }
  res.json({ status: 'ok', service: 'Sanilvo Management API', version: '1.0.0', database: 'mysql' });
});

app.use('/api/auth/login', loginLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/site-updates', siteUpdateRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/about', aboutRoutes);

app.use((err, _req, res, _next) => {
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  if (process.env.USE_JSON_DB !== 'true') {
    const ok = await testConnection();
    if (!ok) process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`Sanilvo API running on http://localhost:${PORT}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\nPort ${PORT} is already in use.`);
      console.error('Run from project root:  .\\stop.ps1  then  .\\start.ps1');
      console.error('Or from backend:        npm run dev   (auto-frees the port)\n');
      process.exit(1);
    }
    throw err;
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start();
