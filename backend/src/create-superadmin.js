import pool from './db.js';
import { hashPassword } from './password.js';

const name = process.env.NEW_SUPERADMIN_NAME?.trim();
const email = process.env.NEW_SUPERADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.NEW_SUPERADMIN_PASSWORD;

if (!name || name.length > 150 || !email || !/^[^\s@]+@(?:student\.)?uisi\.ac\.id$/.test(email) || !password) {
  throw new Error('Masukkan nama, email UISI, dan kata sandi untuk akun baru.');
}

const passwordHash = await hashPassword(password);
const connection = await pool.getConnection();
try {
  await connection.beginTransaction();
  const [[role]] = await connection.execute("SELECT id FROM roles WHERE name = 'super_admin' FOR UPDATE");
  if (!role) throw new Error('Role super_admin tidak ditemukan. Jalankan schema.sql terlebih dahulu.');

  const [[actor]] = await connection.execute(
    `SELECT u.id FROM users u
     JOIN user_roles ur ON ur.user_id = u.id AND ur.revoked_at IS NULL
     JOIN roles r ON r.id = ur.role_id AND r.name = 'super_admin'
     WHERE u.is_active = 1 LIMIT 1 FOR UPDATE`,
  );
  if (!actor) throw new Error('Tidak ada Super Admin aktif untuk mengotorisasi akun baru.');

  const [created] = await connection.execute(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    [name, email, passwordHash],
  );
  const [assignment] = await connection.execute(
    'INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES (?, ?, ?)',
    [created.insertId, role.id, actor.id],
  );
  await connection.execute(
    `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, old_value, new_value, reason)
     VALUES (?, 'role_assigned', 'user_role', ?, NULL, ?, 'Super admin account created by an active super admin')`,
    [actor.id, assignment.insertId, JSON.stringify({ userId: created.insertId, role: 'super_admin' })],
  );
  await connection.commit();
  console.log(`Akun Super Admin baru dibuat: ${email}`);
} catch (error) {
  await connection.rollback();
  if (error.code === 'ER_DUP_ENTRY') throw new Error('Email sudah digunakan. Gunakan email UISI lain.');
  throw error;
} finally {
  connection.release();
  await pool.end();
}
