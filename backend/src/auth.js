import { createHash, randomBytes } from 'node:crypto';
import pool from './db.js';
import { verifyPassword } from './password.js';

const COOKIE_NAME = 'sikat_session';
const SESSION_HOURS = 8;
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/api',
};

function sessionToken(request) {
  const raw = request.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  const token = raw?.slice(COOKIE_NAME.length + 1);
  return /^[0-9a-f]{64}$/.test(token ?? '') ? token : null;
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest();
}

async function rolesForUser(userId) {
  const [rows] = await pool.execute(
    `SELECT r.name AS role, ur.organization_id AS organizationId
     FROM user_roles ur
     JOIN roles r ON r.id = ur.role_id
     LEFT JOIN organizations o ON o.id = ur.organization_id
     WHERE ur.user_id = ? AND ur.revoked_at IS NULL
       AND (ur.organization_id IS NULL OR o.is_active = 1)`,
    [userId],
  );
  return rows;
}

function publicUser(user, roles) {
  return { id: user.id, name: user.name, email: user.email, roles };
}

export async function login(request, response) {
  const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
  const password = request.body?.password;
  if (!/^[^\s@]+@(?:student\.)?uisi\.ac\.id$/.test(email) || typeof password !== 'string' || password.length > 200) {
    return response.status(400).json({ error: 'Masukkan email kampus dan kata sandi yang valid.' });
  }

  const [users] = await pool.execute(
    'SELECT id, name, email, password_hash, is_active FROM users WHERE email = ? LIMIT 1',
    [email],
  );
  const user = users[0];
  if (!user || !user.is_active || !(await verifyPassword(password, user.password_hash))) {
    return response.status(401).json({ error: 'Email atau kata sandi salah.' });
  }

  const roles = await rolesForUser(user.id);
  const token = randomBytes(32).toString('hex');
  await pool.execute(
    `INSERT INTO auth_sessions (user_id, token_hash, expires_at)
     VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? HOUR))`,
    [user.id, tokenHash(token), SESSION_HOURS],
  );
  response.cookie(COOKIE_NAME, token, { ...COOKIE_OPTIONS, maxAge: SESSION_HOURS * 60 * 60 * 1000 });
  return response.json({ user: publicUser(user, roles) });
}

export async function requireAuth(request, response, next) {
  const token = sessionToken(request);
  if (!token) return response.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });

  const [users] = await pool.execute(
    `SELECT u.id, u.name, u.email
     FROM auth_sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.revoked_at IS NULL
       AND s.expires_at > UTC_TIMESTAMP() AND u.is_active = 1 LIMIT 1`,
    [tokenHash(token)],
  );
  if (!users.length) return response.status(401).json({ error: 'Sesi telah berakhir. Silakan masuk lagi.' });
  request.auth = publicUser(users[0], await rolesForUser(users[0].id));
  return next();
}

export function me(request, response) {
  response.json({ user: request.auth });
}

export async function logout(request, response) {
  const token = sessionToken(request);
  if (token) {
    await pool.execute('UPDATE auth_sessions SET revoked_at = UTC_TIMESTAMP() WHERE token_hash = ? AND revoked_at IS NULL', [tokenHash(token)]);
  }
  response.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
  response.status(204).end();
}

export function requireOrganizationRole(...allowedRoles) {
  return (request, response, next) => {
    const organizationId = Number(request.params.organizationId);
    if (!Number.isSafeInteger(organizationId) || organizationId < 1) {
      return response.status(400).json({ error: 'ID organisasi tidak valid.' });
    }
    const allowed = request.auth.roles.some(({ role, organizationId: scope }) =>
      role === 'super_admin' ||
      (allowedRoles.includes(role) && Number(scope) === organizationId) ||
      (allowedRoles.includes('pic_ormawa') && role === 'pic_ormawa' && scope == null));
    if (!allowed) return response.status(403).json({ error: 'Akses organisasi ditolak.' });
    return next();
  };
}

export function requireSuperAdmin(request, response, next) {
  if (!request.auth.roles.some(({ role }) => role === 'super_admin')) {
    return response.status(403).json({ error: 'Hanya super admin yang dapat mengakses fitur ini.' });
  }
  return next();
}
