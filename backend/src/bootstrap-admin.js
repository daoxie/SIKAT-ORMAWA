import pool from './db.js';
import { hashPassword } from './password.js';

const name = process.env.BOOTSTRAP_NAME?.trim();
const email = process.env.BOOTSTRAP_EMAIL?.trim().toLowerCase();
const password = process.env.BOOTSTRAP_PASSWORD;

if (!name || !email || !/^[^\s@]+@(?:student\.)?uisi\.ac\.id$/.test(email) || !password) {
  throw new Error('Set BOOTSTRAP_NAME, BOOTSTRAP_EMAIL (email UISI), and BOOTSTRAP_PASSWORD in backend/.env');
}

const passwordHash = await hashPassword(password);
const connection = await pool.getConnection();
try {
  await connection.beginTransaction();
  const [roles] = await connection.execute("SELECT id FROM roles WHERE name = 'super_admin' FOR UPDATE");
  if (roles.length !== 1) throw new Error('Role super_admin is missing; import schema.sql first');
  const [existing] = await connection.execute(
    'SELECT id FROM user_roles WHERE role_id = ? AND revoked_at IS NULL LIMIT 1',
    [roles[0].id],
  );
  if (existing.length) throw new Error('An active super admin already exists');

  const [userResult] = await connection.execute(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    [name, email, passwordHash],
  );
  await connection.execute(
    'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
    [userResult.insertId, roles[0].id],
  );
  await connection.execute(
    `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, reason)
     VALUES (?, 'role_assigned', 'user', ?, 'Initial super admin bootstrap')`,
    [userResult.insertId, userResult.insertId],
  );
  await connection.commit();
  console.log(`Super admin created: ${email}`);
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  connection.release();
  await pool.end();
}
