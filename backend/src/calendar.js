import { Router } from 'express';
import pool from './db.js';
import { requireAuth, requireOrganizationRole } from './auth.js';
import { positiveId } from './validation.js';

const router = Router();
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function dateOnly(value) {
  if (typeof value !== 'string' || !DATE_ONLY.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : null;
}

function rangeFromRequest(request, response) {
  const from = dateOnly(request.query.from);
  const to = dateOnly(request.query.to);
  if (!from || !to || from > to || (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000 > 366) {
    response.status(400).json({ error: 'Tanggal from dan to wajib valid; rentang maksimal 367 hari.' });
    return null;
  }
  return { from, to };
}

async function studentForRequest(request) {
  const cookie = request.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith('sikat_session='));
  const token = cookie?.slice('sikat_session='.length);
  if (!/^[0-9a-f]{64}$/.test(token ?? '')) return null;
  const [rows] = await pool.execute(
    `SELECT st.study_program_id AS studyProgramId, st.enrollment_year AS enrollmentYear
     FROM auth_sessions s
     JOIN users u ON u.id = s.user_id AND u.is_active = 1
     JOIN user_roles ur ON ur.user_id = u.id AND ur.revoked_at IS NULL
     JOIN roles r ON r.id = ur.role_id AND r.name = 'mahasiswa'
     JOIN students st ON st.user_id = u.id
     WHERE s.token_hash = UNHEX(SHA2(?, 256)) AND s.revoked_at IS NULL
       AND s.expires_at > UTC_TIMESTAMP() LIMIT 1`,
    [token],
  );
  return rows[0] ?? null;
}

async function loadCalendar({ from, to, organizationId = null, student = null, publicOnly = false }) {
  const conditions = [
    'e.start_at < DATE_ADD(?, INTERVAL 1 DAY)',
    'e.end_at >= ?',
  ];
  const params = [to, from];
  if (organizationId != null) {
    conditions.push('e.organization_id = ?');
    params.push(organizationId);
  }
  if (publicOnly) {
    conditions.push("e.approval_status = 'approved'");
    conditions.push('o.is_active = 1');
    if (student) {
      conditions.push(`EXISTS (
        SELECT 1 FROM event_targets t WHERE t.event_id = e.id AND (
          t.target_type = 'all' OR (t.target_type = 'restricted' AND
            (t.study_program_id IS NULL OR t.study_program_id = ?) AND
            (t.enrollment_year IS NULL OR t.enrollment_year = ?))
        )
      )`);
      params.push(student.studyProgramId, student.enrollmentYear);
    } else {
      conditions.push("EXISTS (SELECT 1 FROM event_targets t WHERE t.event_id = e.id AND t.target_type = 'all')");
    }
  }

  const [events] = await pool.execute(
    `SELECT e.id, e.title, e.location, e.start_at AS startAt, e.end_at AS endAt,
            e.approval_status AS status, o.id AS organizationId, o.name AS organization,
            c.id AS categoryId, c.name AS category
     FROM events e
     JOIN organizations o ON o.id = e.organization_id
     LEFT JOIN event_categories c ON c.id = e.category_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY e.start_at, e.id`,
    params,
  );
  if (!events.length) return [];

  const ids = events.map((event) => event.id);
  const [sessions] = await pool.execute(
    `SELECT id, event_id AS eventId, session_name AS name,
            start_at AS startAt, end_at AS endAt
     FROM event_sessions
     WHERE event_id IN (${ids.map(() => '?').join(',')})
       AND start_at < DATE_ADD(?, INTERVAL 1 DAY) AND end_at >= ?
     ORDER BY start_at, id`,
    [...ids, to, from],
  );
  const sessionsByEvent = new Map();
  for (const session of sessions) {
    const eventSessions = sessionsByEvent.get(session.eventId) ?? [];
    eventSessions.push({ id: session.id, name: session.name, startAt: session.startAt, endAt: session.endAt });
    sessionsByEvent.set(session.eventId, eventSessions);
  }
  return events.map((event) => ({ ...event, sessions: sessionsByEvent.get(event.id) ?? [] }));
}

router.get('/calendar', async (request, response) => {
  const range = rangeFromRequest(request, response);
  if (!range) return;
  const student = await studentForRequest(request);
  const events = await loadCalendar({ ...range, student, publicOnly: true });
  return response.json({ range, events });
});

router.get('/organizations/:organizationId/calendar', requireAuth,
  requireOrganizationRole('admin_ormawa', 'pic_ormawa'), async (request, response) => {
    const organizationId = positiveId(request.params.organizationId);
    const range = rangeFromRequest(request, response);
    if (!range) return;
    const events = await loadCalendar({ ...range, organizationId });
    return response.json({ organizationId, range, events });
  });

export default router;
