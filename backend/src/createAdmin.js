const pool = require('./config/db');
const bcrypt = require('bcryptjs');
const { randomBytes } = require('crypto');
const { requireSanilvoOrgEmail } = require('./utils/validation');

async function bootstrap() {
  const {email, error} = requireSanilvoOrgEmail(process.argv[2] || '');
  if (error) throw new Error(error);
  const password = randomBytes(24).toString('base64url');
  const hash = await bcrypt.hash(password, 12);
  const [result] = await pool.query(
    "INSERT INTO users(email,password_hash,name,role) SELECT ?,?,'Administrator','admin' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM users WHERE role='admin')",
    [email,hash]
  );
  if (!result.affectedRows) throw new Error('An administrator already exists.');
  console.log('Save this locally generated password in a password manager. It is displayed once.');
  console.log(password);
}
bootstrap().catch(err => {
  console.error(err.code || err.message);
  process.exitCode = 1;
}).finally(() => pool.end());
