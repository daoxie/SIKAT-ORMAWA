import { Router } from 'express';
import pool from './db.js';
import { requireAuth, requireSuperAdmin } from './auth.js';
import { hashPassword } from './password.js';

const router = Router();
router.use(requireAuth, requireSuperAdmin);

const MANAGED_ROLES = new Set(['admin_ormawa', 'pic_ormawa']);
const ORGANIZATION_TYPES = new Set(['BEM', 'SEMA', 'HIMPUNAN', 'UKM']);

function text(value, maxLength) {
  const clean = typeof value === 'string' ? value.trim() : '';
  return clean && clean.length <= maxLength ? clean : null;
}

function positiveId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function campusEmail(value) {
  const email = text(value, 255)?.toLowerCase();
  return email && /^[^\s@]+@(?:student\.)?uisi\.ac\.id$/.test(email) ? email : null;
}

async function activeOrganization(connection, organizationId) {
  const [rows] = await connection.execute(
    'SELECT id FROM organizations WHERE id = ? AND is_active = 1 LIMIT 1',
    [organizationId],
  );
  return rows.length > 0;
}

async function roleId(connection, roleName) {
  const [rows] = await connection.execute('SELECT id FROM roles WHERE name = ? LIMIT 1', [roleName]);
  return rows[0]?.id;
}

async function logRoleChange(connection, actorId, assignmentId, action, oldValue, newValue, reason) {
  await connection.execute(
    `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, old_value, new_value, reason)
     VALUES (?, ?, 'user_role', ?, ?, ?, ?)`,
    [actorId, action, assignmentId, JSON.stringify(oldValue), JSON.stringify(newValue), reason],
  );
}

router.get('/organizations', async (_request, response) => {
  const [organizations] = await pool.execute(
    'SELECT id, name, abbreviation, type, description, is_active AS isActive FROM organizations ORDER BY name',
  );
  response.json({ organizations });
});

router.post('/organizations', async (request, response) => {
  const name = text(request.body?.name, 150);
  const type = request.body?.type;
  const abbreviation = request.body?.abbreviation == null ? null : text(request.body.abbreviation, 50);
  const description = request.body?.description == null ? null : text(request.body.description, 5000);
  if (!name || !ORGANIZATION_TYPES.has(type) || (request.body?.abbreviation != null && !abbreviation) || (request.body?.description != null && !description)) {
    return response.status(400).json({ error: 'Data organisasi tidak valid.' });
  }
  const [result] = await pool.execute(
    'INSERT INTO organizations (name, abbreviation, type, description) VALUES (?, ?, ?, ?)',
    [name, abbreviation, type, description],
  );
  return response.status(201).json({ organization: { id: result.insertId, name, abbreviation, type, description, isActive: true } });
});

router.patch('/organizations/:organizationId/status', async (request, response) => {
  const organizationId = positiveId(request.params.organizationId);
  const isActive = request.body?.isActive;
  const reason = text(request.body?.reason, 2000);
  if (!organizationId || typeof isActive !== 'boolean' || !reason) {
    return response.status(400).json({ error: 'Status dan alasan wajib diisi.' });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT id, is_active AS isActive FROM organizations WHERE id = ? FOR UPDATE', [organizationId]);
    if (!rows.length) {
      await connection.rollback();
      return response.status(404).json({ error: 'Organisasi tidak ditemukan.' });
    }
    const oldValue = Boolean(rows[0].isActive);
    if (oldValue === isActive) {
      await connection.rollback();
      return response.status(409).json({ error: 'Status organisasi sudah sesuai.' });
    }
    await connection.execute('UPDATE organizations SET is_active = ? WHERE id = ?', [isActive, organizationId]);
    await connection.execute(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, old_value, new_value, reason)
       VALUES (?, 'organization_status_changed', 'organization', ?, ?, ?, ?)`,
      [request.auth.id, organizationId, JSON.stringify({ isActive: oldValue }), JSON.stringify({ isActive }), reason],
    );
    await connection.commit();
    return response.json({ organization: { id: organizationId, isActive } });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

router.get('/users', async (_request, response) => {
  const [users] = await pool.execute(
    `SELECT u.id, u.name, u.email, u.is_active AS isActive,
            ur.id AS assignmentId, r.name AS role, ur.organization_id AS organizationId
     FROM users u
     LEFT JOIN user_roles ur ON ur.user_id = u.id AND ur.revoked_at IS NULL
     LEFT JOIN roles r ON r.id = ur.role_id
     ORDER BY u.id, ur.id LIMIT 500`,
  );
  response.json({ users });
});

router.patch('/users/:userId/status', async (request, response) => {
  const userId = positiveId(request.params.userId);
  const isActive = request.body?.isActive;
  const reason = text(request.body?.reason, 2000);
  if (!userId || typeof isActive !== 'boolean' || !reason) {
    return response.status(400).json({ error: 'Status dan alasan wajib diisi.' });
  }
  if (userId === Number(request.auth.id)) {
    return response.status(403).json({ error: 'Super admin tidak dapat menonaktifkan akunnya sendiri.' });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT id, is_active AS isActive FROM users WHERE id = ? FOR UPDATE', [userId]);
    if (!rows.length) {
      await connection.rollback();
      return response.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }
    const oldValue = Boolean(rows[0].isActive);
    if (oldValue === isActive) {
      await connection.rollback();
      return response.status(409).json({ error: 'Status pengguna sudah sesuai.' });
    }
    await connection.execute('UPDATE users SET is_active = ? WHERE id = ?', [isActive, userId]);
    if (!isActive) {
      await connection.execute('UPDATE auth_sessions SET revoked_at = UTC_TIMESTAMP() WHERE user_id = ? AND revoked_at IS NULL', [userId]);
    }
    await connection.execute(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, old_value, new_value, reason)
       VALUES (?, 'user_status_changed', 'user', ?, ?, ?, ?)`,
      [request.auth.id, userId, JSON.stringify({ isActive: oldValue }), JSON.stringify({ isActive }), reason],
    );
    await connection.commit();
    return response.json({ user: { id: userId, isActive } });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

router.post('/users', async (request, response) => {
  const name = text(request.body?.name, 150);
  const email = campusEmail(request.body?.email);
  const role = request.body?.role;
  const organizationId = positiveId(request.body?.organizationId);
  const reason = text(request.body?.reason, 2000);
  const password = request.body?.password;
  if (!name || !email || !MANAGED_ROLES.has(role) || !organizationId || !reason || typeof password !== 'string') {
    return response.status(400).json({ error: 'Data akun dan alasan penetapan peran wajib diisi.' });
  }
  let passwordHash;
  try {
    passwordHash = await hashPassword(password);
  } catch {
    return response.status(400).json({ error: 'Kata sandi harus 12 sampai 200 karakter.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (!(await activeOrganization(connection, organizationId))) {
      await connection.rollback();
      return response.status(404).json({ error: 'Organisasi aktif tidak ditemukan.' });
    }
    const id = await roleId(connection, role);
    const [created] = await connection.execute(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash],
    );
    const [assignment] = await connection.execute(
      'INSERT INTO user_roles (user_id, role_id, organization_id, assigned_by) VALUES (?, ?, ?, ?)',
      [created.insertId, id, organizationId, request.auth.id],
    );
    await logRoleChange(connection, request.auth.id, assignment.insertId, 'role_assigned', null,
      { userId: created.insertId, role, organizationId, active: true }, reason);
    await connection.commit();
    return response.status(201).json({ user: { id: created.insertId, name, email, role, organizationId } });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'Email sudah digunakan.' });
    throw error;
  } finally {
    connection.release();
  }
});

router.post('/users/:userId/roles', async (request, response) => {
  const userId = positiveId(request.params.userId);
  const role = request.body?.role;
  const organizationId = positiveId(request.body?.organizationId);
  const reason = text(request.body?.reason, 2000);
  if (!userId || !MANAGED_ROLES.has(role) || !organizationId || !reason) {
    return response.status(400).json({ error: 'Peran, organisasi, dan alasan wajib diisi.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [users] = await connection.execute('SELECT id FROM users WHERE id = ? AND is_active = 1 LIMIT 1', [userId]);
    if (!users.length || !(await activeOrganization(connection, organizationId))) {
      await connection.rollback();
      return response.status(404).json({ error: 'Pengguna atau organisasi aktif tidak ditemukan.' });
    }
    const id = await roleId(connection, role);
    const [assignment] = await connection.execute(
      'INSERT INTO user_roles (user_id, role_id, organization_id, assigned_by) VALUES (?, ?, ?, ?)',
      [userId, id, organizationId, request.auth.id],
    );
    await logRoleChange(connection, request.auth.id, assignment.insertId, 'role_assigned', null,
      { userId, role, organizationId, active: true }, reason);
    await connection.commit();
    return response.status(201).json({ assignment: { id: assignment.insertId, userId, role, organizationId } });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'Peran ini sudah aktif pada organisasi tersebut.' });
    throw error;
  } finally {
    connection.release();
  }
});

router.post('/role-assignments/:assignmentId/revoke', async (request, response) => {
  const assignmentId = positiveId(request.params.assignmentId);
  const reason = text(request.body?.reason, 2000);
  if (!assignmentId || !reason) return response.status(400).json({ error: 'ID penetapan dan alasan wajib diisi.' });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT ur.id, ur.user_id AS userId, ur.organization_id AS organizationId, r.name AS role
       FROM user_roles ur JOIN roles r ON r.id = ur.role_id
       WHERE ur.id = ? AND ur.revoked_at IS NULL FOR UPDATE`,
      [assignmentId],
    );
    const assignment = rows[0];
    if (!assignment) {
      await connection.rollback();
      return response.status(404).json({ error: 'Penetapan peran aktif tidak ditemukan.' });
    }
    if (!MANAGED_ROLES.has(assignment.role)) {
      await connection.rollback();
      return response.status(403).json({ error: 'Peran ini tidak dapat dicabut melalui endpoint ini.' });
    }
    await connection.execute('UPDATE user_roles SET revoked_at = CURRENT_TIMESTAMP WHERE id = ?', [assignmentId]);
    await logRoleChange(connection, request.auth.id, assignmentId, 'role_revoked',
      { ...assignment, active: true }, { ...assignment, active: false }, reason);
    await connection.commit();
    return response.status(204).end();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

export default router;
