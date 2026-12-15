require('dotenv').config();

const pool = require('mysql2/promise').createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'sanilvo_db',
    waitForConnections: true,
    connectionLimit: 10,
  });
  console.log(`Using MySQL database (${process.env.DB_NAME || 'sanilvo_db'} @ ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 3306})`);

async function testConnection() {
  if (process.env.USE_JSON_DB === 'true') return true;
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (err) {
    console.error('\nMySQL connection failed:', err.message);
    console.error('\nSetup steps:');
    console.error('  1. Start WAMP (MySQL must be green/running)');
    console.error('  2. Set DB_PASSWORD in backend/.env');
    console.error('  3. Import backend/database/schema.sql into a new local MySQL instance.');
    return false;
  }
}

module.exports = pool;
module.exports.testConnection = testConnection;
