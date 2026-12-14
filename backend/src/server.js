import express from 'express';
import pool from './db.js';
import { login, logout, me, requireAuth, requireOrganizationRole, requireSuperAdmin } from './auth.js';
import adminRouter from './admin.js';
import studentsRouter from './students.js';
import eventsRouter from './events.js';
import notificationsRouter from './notifications.js';
import calendarRouter from './calendar.js';
import registrationsRouter from './registrations.js';
import externalParticipantsRouter from './external-participants.js';
import ticketTypesRouter from './ticket-types.js';
import paymentsRouter from './payments.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json());

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.get('/api/health/db', async (_request, response) => {
  try {
    await pool.query('SELECT 1');
    response.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    console.error('Database health check failed:', error);
    response.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.post('/api/auth/login', login);
app.get('/api/auth/me', requireAuth, me);
app.post('/api/auth/logout', logout);
app.use('/api/notifications', requireAuth, notificationsRouter);
app.use('/api', calendarRouter);
app.use('/api/admin', requireAuth, requireSuperAdmin, adminRouter, studentsRouter);
app.use('/api', eventsRouter);
app.use('/api', registrationsRouter);
app.use('/api', externalParticipantsRouter);
app.use('/api', ticketTypesRouter);
app.use('/api', paymentsRouter);

app.get('/api/review/organizations', requireAuth, async (request, response) => {
  const picRoles = request.auth.roles.filter((assignment) => assignment.role === 'pic_ormawa');
  if (!picRoles.length) return response.status(403).json({ error: 'Akses khusus Kemahasiswaan.' });

  const hasGlobalScope = picRoles.some((assignment) => assignment.organizationId == null);
  const organizationIds = [...new Set(picRoles.map((assignment) => Number(assignment.organizationId)).filter((id) => id > 0))];
  let organizations;
  if (hasGlobalScope) {
    [organizations] = await pool.execute(
      `SELECT id, name, abbreviation, type, description, is_active AS isActive
       FROM organizations WHERE is_active = 1 ORDER BY name, id`,
    );
  } else if (organizationIds.length) {
    [organizations] = await pool.execute(
      `SELECT id, name, abbreviation, type, description, is_active AS isActive
       FROM organizations WHERE is_active = 1 AND id IN (${organizationIds.map(() => '?').join(',')})
       ORDER BY name, id`,
      organizationIds,
    );
  } else {
    organizations = [];
  }
  return response.json({ organizations });
});

app.get('/api/organizations/:organizationId',
  requireAuth,
  requireOrganizationRole('admin_ormawa', 'pic_ormawa'),
  async (request, response) => {
    const [organizations] = await pool.execute(
      `SELECT id, name, abbreviation, type, description, is_active AS isActive
       FROM organizations WHERE id = ? AND is_active = 1 LIMIT 1`,
      [Number(request.params.organizationId)],
    );
    if (!organizations.length) return response.status(404).json({ error: 'Organisasi aktif tidak ditemukan.' });
    return response.json({ organization: organizations[0] });
  },
);

app.get('/api/organizations/:organizationId/events',
  requireAuth,
  requireOrganizationRole('admin_ormawa', 'pic_ormawa'),
  async (request, response) => {
    const [events] = await pool.execute(
      `SELECT e.id, e.title, e.approval_status AS approvalStatus,
              e.start_at AS startAt, e.end_at AS endAt,
              e.category_id AS categoryId, c.name AS category
       FROM events e LEFT JOIN event_categories c ON c.id = e.category_id
       WHERE e.organization_id = ? ORDER BY e.start_at DESC, e.id DESC LIMIT 100`,
      [Number(request.params.organizationId)],
    );
    response.json({ events });
  },
);

app.use((error, _request, response, _next) => {
  if (error.status === 400 && error.type === 'entity.parse.failed') {
    return response.status(400).json({ error: 'Format JSON tidak valid.' });
  }
  if (error.status === 413 && error.type === 'entity.too.large') {
    return response.status(413).json({ error: 'Ukuran file melebihi batas 10 MB.' });
  }
  console.error('API request failed:', error);
  return response.status(500).json({ error: 'Terjadi kesalahan pada server.' });
});

const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535');
}

app.listen(port, () => {
  console.log(`SIKAT ORMAWA API listening on http://localhost:${port}`);
});
