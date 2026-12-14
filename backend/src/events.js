import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router, raw } from 'express';
import pool from './db.js';
import { requireAuth, requireOrganizationRole } from './auth.js';
import { positiveId, text } from './validation.js';

const router = Router();
const uploadRoot = path.resolve(process.env.UPLOAD_DIR ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../uploads/events'));
const pdfBody = raw({ type: ['application/pdf', 'application/octet-stream'], limit: '10mb' });
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

function parseOptionalSession(request) {
  const raw = request.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith('sikat_session='));
  const token = raw?.slice('sikat_session='.length);
  return /^[0-9a-f]{64}$/.test(token ?? '') ? token : null;
}

async function publicStudent(request) {
  const token = parseOptionalSession(request);
  if (!token) return null;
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

function publicTargetSql(student) {
  if (!student) return `EXISTS (
    SELECT 1 FROM event_targets t
    WHERE t.event_id = e.id AND t.target_type = 'all'
  )`;
  return `EXISTS (
    SELECT 1 FROM event_targets t
    WHERE t.event_id = e.id AND (
      t.target_type = 'all' OR (
        t.target_type = 'restricted' AND
        (t.study_program_id IS NULL OR t.study_program_id = ?) AND
        (t.enrollment_year IS NULL OR t.enrollment_year = ?)
      )
    )
  )`;
}

function publicTargetParams(student) {
  return student ? [student.studyProgramId, student.enrollmentYear] : [];
}

router.get('/events', async (request, response) => {
  const page = Number(request.query.page ?? 1);
  const pageSize = Number(request.query.pageSize ?? 12);
  const categoryId = request.query.categoryId == null ? null : positiveId(request.query.categoryId);
  const search = request.query.q == null ? '' : text(request.query.q, 100);
  if (!Number.isInteger(page) || page < 1 || page > 100000 ||
      !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50 ||
      (request.query.categoryId != null && !categoryId) ||
      (request.query.q != null && !search)) {
    return response.status(400).json({ error: 'Filter atau pagination tidak valid.' });
  }

  const student = await publicStudent(request);
  const where = ["e.approval_status = 'approved'", 'o.is_active = 1', publicTargetSql(student)];
  const params = [];
  if (student) params.push(...publicTargetParams(student));
  if (categoryId) {
    where.push('e.category_id = ?');
    params.push(categoryId);
  }
  if (search) {
    where.push('(e.title LIKE ? OR e.description LIKE ? OR o.name LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term);
  }
  const predicate = where.join(' AND ');
  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM events e
     JOIN organizations o ON o.id = e.organization_id
     WHERE ${predicate}`,
    params,
  );
  const [events] = await pool.execute(
    `SELECT e.id, e.title, e.description, e.location,
            e.start_at AS startAt, e.end_at AS endAt, e.quota,
            e.registration_start AS registrationStart,
            e.registration_end AS registrationEnd,
            o.id AS organizationId, o.name AS organization,
            c.id AS categoryId, c.name AS category,
            (SELECT COUNT(*) FROM registrations r
             WHERE r.event_id = e.id AND r.status = 'registered') AS registeredCount
     FROM events e
     JOIN organizations o ON o.id = e.organization_id
     LEFT JOIN event_categories c ON c.id = e.category_id
     WHERE ${predicate}
     ORDER BY e.start_at ASC, e.id ASC LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize],
  );
  return response.json({ events, page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
});

router.get('/event-categories', async (_request, response) => {
  const [categories] = await pool.execute(
    'SELECT id, name FROM event_categories ORDER BY name, id',
  );
  return response.json({ categories });
});

router.get('/events/:eventId', async (request, response) => {
  const eventId = positiveId(request.params.eventId);
  if (!eventId) return response.status(400).json({ error: 'ID kegiatan tidak valid.' });
  const student = await publicStudent(request);
  const [events] = await pool.execute(
    `SELECT e.id, e.title, e.description, e.location,
            e.start_at AS startAt, e.end_at AS endAt, e.quota,
            e.registration_start AS registrationStart,
            e.registration_end AS registrationEnd,
            e.requirements, e.facilities, e.contact_name AS contactName,
            e.contact_phone AS contactPhone, e.contact_email AS contactEmail,
            o.id AS organizationId, o.name AS organization,
            c.id AS categoryId, c.name AS category,
            (SELECT COUNT(*) FROM registrations r
             WHERE r.event_id = e.id AND r.status = 'registered') AS registeredCount
     FROM events e
     JOIN organizations o ON o.id = e.organization_id AND o.is_active = 1
     LEFT JOIN event_categories c ON c.id = e.category_id
     WHERE e.id = ? AND e.approval_status = 'approved' AND ${publicTargetSql(student)}`,
    [eventId, ...publicTargetParams(student)],
  );
  if (!events.length) return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
  const [[sessions], [targets]] = await Promise.all([
    pool.execute('SELECT id, session_name AS name, start_at AS startAt, end_at AS endAt FROM event_sessions WHERE event_id = ? ORDER BY start_at', [eventId]),
    pool.execute('SELECT target_type AS type, study_program_id AS studyProgramId, enrollment_year AS enrollmentYear FROM event_targets WHERE event_id = ?', [eventId]),
  ]);
  return response.json({ event: events[0], sessions, targets });
});

function scopedRole(role) {
  return (request, response, next) => {
    const organizationId = positiveId(request.params.organizationId);
    if (!organizationId) return response.status(400).json({ error: 'ID organisasi tidak valid.' });
    const allowed = request.auth.roles.some((assignment) =>
      assignment.role === role && (
        Number(assignment.organizationId) === organizationId ||
        (role === 'pic_ormawa' && assignment.organizationId == null)
      ));
    if (!allowed) return response.status(403).json({ error: 'Hak akses organisasi tidak sesuai.' });
    return next();
  };
}

function dateTime(value) {
  if (typeof value !== 'string' || !DATE_TIME.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseEvent(body) {
  const title = text(body?.title, 255);
  const description = text(body?.description, 20000);
  const location = text(body?.location, 255);
  const facilities = body?.facilities == null ? null : text(body.facilities, 5000);
  const contactName = body?.contactName == null ? null : text(body.contactName, 150);
  const contactPhone = body?.contactPhone == null ? null : text(body.contactPhone, 40);
  const contactEmail = body?.contactEmail == null ? null : text(body.contactEmail, 255);
  const requirements = body?.requirements == null ? null : text(body.requirements, 5000);
  const startAt = dateTime(body?.startAt);
  const endAt = dateTime(body?.endAt);
  const registrationStart = body?.registrationStart == null ? null : dateTime(body.registrationStart);
  const registrationEnd = body?.registrationEnd == null ? null : dateTime(body.registrationEnd);
  const quota = Number(body?.quota);
  const allowExternal = body?.allowExternal ?? false;
  const categoryId = body?.categoryId == null ? null : positiveId(body.categoryId);
  const sessions = body?.sessions;
  const targets = body?.targets;
  if (!title || !description || !location || !startAt || !endAt || endAt <= startAt ||
      !Number.isSafeInteger(quota) || quota < 1 || quota > 100000 ||
      typeof allowExternal !== 'boolean' ||
      (body?.requirements != null && !requirements) ||
      (body?.facilities != null && !facilities) ||
      (body?.contactName != null && !contactName) ||
      (body?.contactPhone != null && !contactPhone) ||
      (body?.contactEmail != null && !contactEmail) ||
      (body?.categoryId != null && !categoryId) ||
      (registrationStart === null) !== (registrationEnd === null) ||
      (body?.registrationStart != null && !registrationStart) ||
      (body?.registrationEnd != null && !registrationEnd) ||
      (registrationStart && (registrationEnd <= registrationStart || registrationEnd > startAt)) ||
      !Array.isArray(sessions) || sessions.length < 1 || sessions.length > 20 ||
      !Array.isArray(targets) || targets.length < 1 || targets.length > 20) return null;

  const cleanSessions = sessions.map((session) => ({
    name: text(session?.name, 150),
    startAt: dateTime(session?.startAt),
    endAt: dateTime(session?.endAt),
  }));
  if (cleanSessions.some((session) => !session.name || !session.startAt || !session.endAt ||
      session.startAt < startAt || session.endAt > endAt || session.endAt <= session.startAt)) return null;
  const orderedSessions = [...cleanSessions].sort((a, b) => a.startAt - b.startAt);
  if (orderedSessions.some((session, index) => index > 0 && session.startAt < orderedSessions[index - 1].endAt)) return null;

  const cleanTargets = targets.map((target) => {
    if (target?.type === 'all' && target.studyProgramId == null && target.enrollmentYear == null) {
      return { type: 'all', studyProgramId: null, enrollmentYear: null };
    }
    const studyProgramId = target?.studyProgramId == null ? null : positiveId(target.studyProgramId);
    const enrollmentYear = target?.enrollmentYear == null ? null : Number(target.enrollmentYear);
    if (target?.type !== 'restricted' || (!studyProgramId && !enrollmentYear) ||
        (target?.studyProgramId != null && !studyProgramId) ||
        (enrollmentYear != null && (!Number.isInteger(enrollmentYear) || enrollmentYear < 2000 || enrollmentYear > 2100))) return null;
    return { type: 'restricted', studyProgramId, enrollmentYear };
  });
  if (cleanTargets.some((target) => !target) ||
      (cleanTargets.some((target) => target.type === 'all') && cleanTargets.length !== 1) ||
      (allowExternal && cleanTargets.some((target) => target.type !== 'all'))) return null;

  return { title, description, location, facilities, contactName, contactPhone, contactEmail, requirements, startAt, endAt,
    registrationStart, registrationEnd, quota, categoryId, allowExternal,
    sessions: cleanSessions, targets: cleanTargets };
}

async function replaceSessionsAndTargets(connection, eventId, data) {
  await connection.execute('DELETE FROM event_sessions WHERE event_id = ?', [eventId]);
  await connection.execute('DELETE FROM event_targets WHERE event_id = ?', [eventId]);
  for (const session of data.sessions) {
    await connection.execute(
      'INSERT INTO event_sessions (event_id, session_name, start_at, end_at) VALUES (?, ?, ?, ?)',
      [eventId, session.name, session.startAt, session.endAt],
    );
  }
  for (const target of data.targets) {
    await connection.execute(
      'INSERT INTO event_targets (event_id, target_type, study_program_id, enrollment_year) VALUES (?, ?, ?, ?)',
      [eventId, target.type, target.studyProgramId, target.enrollmentYear],
    );
  }
}

async function validReferences(connection, data) {
  if (data.categoryId) {
    const [categories] = await connection.execute('SELECT id FROM event_categories WHERE id = ?', [data.categoryId]);
    if (!categories.length) return false;
  }
  const programIds = [...new Set(data.targets.map((target) => target.studyProgramId).filter(Boolean))];
  if (programIds.length) {
    const [programs] = await connection.execute(
      `SELECT id FROM study_programs WHERE id IN (${programIds.map(() => '?').join(',')})`,
      programIds,
    );
    if (programs.length !== programIds.length) return false;
  }
  return true;
}

async function findScheduleConflict(connection, organizationId, data, ignoredEventId = 0) {
  for (const session of data.sessions) {
    const [conflicts] = await connection.execute(
      `SELECT DISTINCT e.id, e.title, e.organization_id AS organizationId,
              e.location, e.approval_status AS status,
              s.session_name AS sessionName, s.start_at AS startAt, s.end_at AS endAt
       FROM event_sessions s
       JOIN events e ON e.id = s.event_id
       WHERE e.approval_status <> 'rejected' AND e.id <> ?
         AND s.start_at < ? AND s.end_at > ?
         AND (e.organization_id = ? OR LOWER(TRIM(e.location)) = LOWER(TRIM(?)))
       ORDER BY s.start_at LIMIT 5`,
      [ignoredEventId, session.endAt, session.startAt, organizationId, data.location],
    );
    if (conflicts.length) return conflicts;
  }
  return [];
}

async function eventForUpdate(connection, organizationId, eventId) {
  const [rows] = await connection.execute(
    'SELECT id, created_by AS createdBy, approval_status AS status FROM events WHERE id = ? AND organization_id = ? FOR UPDATE',
    [eventId, organizationId],
  );
  return rows[0];
}

async function logStatus(connection, actorId, eventId, from, to, reason) {
  await connection.execute(
    `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, old_value, new_value, reason)
     VALUES (?, 'event_status_changed', 'event', ?, ?, ?, ?)`,
    [actorId, eventId, JSON.stringify({ status: from }), JSON.stringify({ status: to }), reason],
  );
}

router.post('/organizations/:organizationId/events', requireAuth, scopedRole('admin_ormawa'), async (request, response) => {
  const data = parseEvent(request.body);
  if (!data) return response.status(400).json({ error: 'Data kegiatan, sesi, atau sasaran tidak valid.' });
  const organizationId = positiveId(request.params.organizationId);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('SELECT id FROM organizations WHERE id = ? AND is_active = 1 FOR UPDATE', [organizationId]);
    if (!(await validReferences(connection, data))) {
      await connection.rollback();
      return response.status(400).json({ error: 'Kategori atau program studi sasaran tidak ditemukan.' });
    }
    const conflicts = await findScheduleConflict(connection, organizationId, data);
    if (conflicts.length) {
      await connection.rollback();
      return response.status(409).json({ error: 'Jadwal berbenturan dengan kegiatan lain.', conflicts });
    }
    const [created] = await connection.execute(
      `INSERT INTO events (organization_id, created_by, category_id, title, description, location,
        facilities, contact_name, contact_phone, contact_email,
        start_at, end_at, quota, registration_start, registration_end, requirements, allow_external)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [organizationId, request.auth.id, data.categoryId, data.title, data.description, data.location,
        data.facilities, data.contactName, data.contactPhone, data.contactEmail,
        data.startAt, data.endAt, data.quota, data.registrationStart, data.registrationEnd, data.requirements,
        data.allowExternal],
    );
    await replaceSessionsAndTargets(connection, created.insertId, data);
    await connection.commit();
    return response.status(201).json({ event: { id: created.insertId, status: 'draft' } });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

router.put('/organizations/:organizationId/events/:eventId', requireAuth, scopedRole('admin_ormawa'), async (request, response) => {
  const eventId = positiveId(request.params.eventId);
  const data = parseEvent(request.body);
  if (!eventId || !data) return response.status(400).json({ error: 'Data kegiatan, sesi, atau sasaran tidak valid.' });
  const organizationId = positiveId(request.params.organizationId);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const event = await eventForUpdate(connection, organizationId, eventId);
    if (!event) {
      await connection.rollback();
      return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    }
    if (!['draft', 'revision'].includes(event.status)) {
      await connection.rollback();
      return response.status(409).json({ error: 'Kegiatan tidak dapat diubah pada status ini.' });
    }
    if (!(await validReferences(connection, data))) {
      await connection.rollback();
      return response.status(400).json({ error: 'Kategori atau program studi sasaran tidak ditemukan.' });
    }
    const conflicts = await findScheduleConflict(connection, organizationId, data, eventId);
    if (conflicts.length) {
      await connection.rollback();
      return response.status(409).json({ error: 'Jadwal berbenturan dengan kegiatan lain.', conflicts });
    }
    await connection.execute(
      `UPDATE events SET category_id = ?, title = ?, description = ?, location = ?,
       facilities = ?, contact_name = ?, contact_phone = ?, contact_email = ?,
       start_at = ?, end_at = ?, quota = ?, registration_start = ?, registration_end = ?, requirements = ?, allow_external = ?
       WHERE id = ?`,
      [data.categoryId, data.title, data.description, data.location,
        data.facilities, data.contactName, data.contactPhone, data.contactEmail, data.startAt, data.endAt,
        data.quota, data.registrationStart, data.registrationEnd, data.requirements, data.allowExternal, eventId],
    );
    await replaceSessionsAndTargets(connection, eventId, data);
    await connection.commit();
    return response.json({ event: { id: eventId, status: event.status } });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

router.get('/organizations/:organizationId/events/:eventId', requireAuth,
  requireOrganizationRole('admin_ormawa', 'pic_ormawa'), async (request, response) => {
    const eventId = positiveId(request.params.eventId);
    if (!eventId) return response.status(400).json({ error: 'ID kegiatan tidak valid.' });
    const organizationId = positiveId(request.params.organizationId);
    const [[event], [sessions], [targets], [documents]] = await Promise.all([
      pool.execute(
        `SELECT e.id, e.title, e.description, e.location, e.facilities,
                e.contact_name AS contactName, e.contact_phone AS contactPhone, e.contact_email AS contactEmail,
                e.start_at AS startAt, e.end_at AS endAt, e.quota, e.requirements, e.allow_external AS allowExternal,
                e.approval_status AS status, e.category_id AS categoryId, c.name AS category
         FROM events e LEFT JOIN event_categories c ON c.id = e.category_id
         WHERE e.id = ? AND e.organization_id = ?`,
        [eventId, organizationId],
      ),
      pool.execute('SELECT id, session_name AS name, start_at AS startAt, end_at AS endAt FROM event_sessions WHERE event_id = ? ORDER BY start_at', [eventId]),
      pool.execute('SELECT id, target_type AS type, study_program_id AS studyProgramId, enrollment_year AS enrollmentYear FROM event_targets WHERE event_id = ?', [eventId]),
      pool.execute('SELECT id, document_type AS type, file_name AS fileName, version FROM event_documents WHERE event_id = ? ORDER BY version DESC', [eventId]),
    ]);
    if (!event.length) return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    return response.json({ event: event[0], sessions, targets, documents });
  });

router.get('/organizations/:organizationId/events/:eventId/documents/:documentId', requireAuth,
  requireOrganizationRole('admin_ormawa', 'pic_ormawa'), async (request, response) => {
    const eventId = positiveId(request.params.eventId);
    const documentId = positiveId(request.params.documentId);
    if (!eventId || !documentId) return response.status(400).json({ error: 'ID dokumen tidak valid.' });
    const [documents] = await pool.execute(
      `SELECT d.file_name AS fileName, d.file_path AS filePath
       FROM event_documents d JOIN events e ON e.id = d.event_id
       WHERE d.id = ? AND d.event_id = ? AND e.organization_id = ? LIMIT 1`,
      [documentId, eventId, positiveId(request.params.organizationId)],
    );
    if (!documents.length) return response.status(404).json({ error: 'Dokumen tidak ditemukan.' });
    const filePath = path.resolve(documents[0].filePath);
    if (!filePath.startsWith(`${uploadRoot}${path.sep}`)) {
      throw new Error('Document path outside upload directory');
    }
    return response.download(filePath, documents[0].fileName);
  });

router.post('/organizations/:organizationId/events/:eventId/documents', requireAuth, scopedRole('admin_ormawa'),
  pdfBody, async (request, response) => {
    const eventId = positiveId(request.params.eventId);
    const organizationId = positiveId(request.params.organizationId);
    const type = request.query.type;
    if (!eventId || !['proposal', 'kak'].includes(type) || !Buffer.isBuffer(request.body) ||
        request.body.length < 5 || request.body.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return response.status(400).json({ error: 'Unggah PDF proposal atau KAK yang valid.' });
    }
    const connection = await pool.getConnection();
    let filePath;
    try {
      await connection.beginTransaction();
      const event = await eventForUpdate(connection, organizationId, eventId);
      if (!event) {
        await connection.rollback();
        return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
      }
      if (!['draft', 'revision'].includes(event.status)) {
        await connection.rollback();
        return response.status(409).json({ error: 'Dokumen tidak dapat diubah pada status ini.' });
      }
      if (type === 'proposal' && event.status === 'draft') {
        const [[{ documentCount }]] = await connection.execute(
          'SELECT COUNT(*) AS documentCount FROM event_documents WHERE event_id = ? AND document_type = ?',
          [eventId, type],
        );
        if (documentCount) {
          await connection.rollback();
          return response.status(409).json({ error: 'Proposal sudah tersedia. Unggah ulang setelah diminta revisi.' });
        }
      }
      const [[{ latest }]] = await connection.execute(
        'SELECT COALESCE(MAX(version), 0) AS latest FROM event_documents WHERE event_id = ? AND document_type = ?',
        [eventId, type],
      );
      const version = latest + 1;
      await mkdir(uploadRoot, { recursive: true });
      filePath = path.join(uploadRoot, `${eventId}-${randomUUID()}.pdf`);
      await writeFile(filePath, request.body, { flag: 'wx' });
      const [created] = await connection.execute(
        `INSERT INTO event_documents (event_id, uploaded_by, document_type, file_name, file_path, version)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [eventId, request.auth.id, type, `${type}-v${version}.pdf`, filePath, version],
      );
      await connection.commit();
      return response.status(201).json({ document: { id: created.insertId, type, version } });
    } catch (error) {
      await connection.rollback();
      if (filePath) await unlink(filePath).catch(() => {});
      throw error;
    } finally {
      connection.release();
    }
  });

router.post('/organizations/:organizationId/events/:eventId/submit', requireAuth, scopedRole('admin_ormawa'), async (request, response) => {
  const eventId = positiveId(request.params.eventId);
  if (!eventId) return response.status(400).json({ error: 'ID kegiatan tidak valid.' });
  const organizationId = positiveId(request.params.organizationId);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const event = await eventForUpdate(connection, organizationId, eventId);
    if (!event) {
      await connection.rollback();
      return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    }
    if (!['draft', 'revision'].includes(event.status)) {
      await connection.rollback();
      return response.status(409).json({ error: 'Kegiatan sudah diajukan atau telah diputuskan.' });
    }
    const [[{ hasProposal, hasKak }]] = await connection.execute(
      `SELECT SUM(document_type = 'proposal') AS hasProposal,
              SUM(document_type = 'kak') AS hasKak
       FROM event_documents WHERE event_id = ?`, [eventId],
    );
    if (!hasProposal || !hasKak) {
      await connection.rollback();
      return response.status(400).json({ error: 'Proposal dan KAK wajib diunggah sebelum pengajuan.' });
    }
    await connection.execute("UPDATE events SET approval_status = 'submitted' WHERE id = ?", [eventId]);
    await logStatus(connection, request.auth.id, eventId, event.status, 'submitted', 'Pengajuan kegiatan oleh Admin Ormawa');
    await connection.execute(
      `INSERT INTO notifications (user_id, event_id, title, message)
       SELECT DISTINCT ur.user_id, ?, 'Pengajuan kegiatan baru', ?
       FROM user_roles ur JOIN roles r ON r.id = ur.role_id
       WHERE r.name = 'pic_ormawa' AND ur.revoked_at IS NULL
         AND (ur.organization_id = ? OR ur.organization_id IS NULL)`,
      [eventId, `Kegiatan ${eventId} menunggu pemeriksaan.`, organizationId],
    );
    await connection.commit();
    return response.json({ event: { id: eventId, status: 'submitted' } });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

router.post('/organizations/:organizationId/events/:eventId/review', requireAuth, scopedRole('pic_ormawa'), async (request, response) => {
  const eventId = positiveId(request.params.eventId);
  const decision = request.body?.decision;
  const notes = request.body?.notes == null ? null : text(request.body.notes, 5000);
  if (!eventId || !['approved', 'revision', 'rejected'].includes(decision) ||
      (decision !== 'approved' && !notes) || (request.body?.notes != null && !notes)) {
    return response.status(400).json({ error: 'Keputusan dan alasan pemeriksaan tidak valid.' });
  }
  const organizationId = positiveId(request.params.organizationId);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const event = await eventForUpdate(connection, organizationId, eventId);
    if (!event) {
      await connection.rollback();
      return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    }
    if (event.status !== 'submitted') {
      await connection.rollback();
      return response.status(409).json({ error: 'Hanya pengajuan terkirim yang dapat diperiksa.' });
    }
    await connection.execute(
      `UPDATE events SET approval_status = ?, published_at =
       IF(? = 'approved', UTC_TIMESTAMP(), NULL) WHERE id = ?`,
      [decision, decision, eventId],
    );
    await connection.execute(
      'INSERT INTO event_approvals (event_id, reviewer_id, status, notes) VALUES (?, ?, ?, ?)',
      [eventId, request.auth.id, decision, notes],
    );
    await logStatus(connection, request.auth.id, eventId, event.status, decision,
      notes ?? 'Disetujui oleh PIC');
    await connection.execute(
      'INSERT INTO notifications (user_id, event_id, title, message) VALUES (?, ?, ?, ?)',
      [event.createdBy, eventId, 'Status pengajuan kegiatan', `Pengajuan kegiatan ${eventId}: ${decision}.`],
    );
    await connection.commit();
    return response.json({ event: { id: eventId, status: decision } });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

export default router;
