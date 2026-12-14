import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import pool from './db.js';
import { requireAuth } from './auth.js';
import { positiveId } from './validation.js';

const router = Router();

async function getStudentForUser(userId) {
  const [students] = await pool.execute(
    `SELECT s.id, s.study_program_id AS studyProgramId,
            s.enrollment_year AS enrollmentYear
     FROM students s
     JOIN user_roles ur ON ur.user_id = s.user_id AND ur.revoked_at IS NULL
     JOIN roles r ON r.id = ur.role_id AND r.name = 'mahasiswa'
     WHERE s.user_id = ? LIMIT 1`,
    [userId],
  );
  return students[0] ?? null;
}

router.get('/me/registrations', requireAuth, async (request, response) => {
  const student = await getStudentForUser(request.auth.id);
  if (!student) return response.status(403).json({ error: 'Fitur ini hanya untuk akun mahasiswa terdaftar.' });

  const [registrations] = await pool.execute(
    `SELECT r.id, r.event_id AS eventId, e.title, e.location,
            e.start_at AS startAt, e.end_at AS endAt,
            r.ticket_code AS ticketCode, r.status,
            r.price_snapshot AS price, r.registered_at AS registeredAt
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     WHERE r.student_id = ?
     ORDER BY r.registered_at DESC, r.id DESC LIMIT 100`,
    [student.id],
  );
  return response.json({ registrations });
});

router.post('/events/:eventId/registrations', requireAuth, async (request, response) => {
  const eventId = positiveId(request.params.eventId);
  if (!eventId) return response.status(400).json({ error: 'ID kegiatan tidak valid.' });
  const requestedTicketTypeId = request.body?.ticketTypeId == null
    ? null : positiveId(request.body.ticketTypeId);
  if (request.body?.ticketTypeId != null && !requestedTicketTypeId) {
    return response.status(400).json({ error: 'Jenis tiket tidak valid.' });
  }

  const student = await getStudentForUser(request.auth.id);
  if (!student) return response.status(403).json({ error: 'Fitur ini hanya untuk akun mahasiswa terdaftar.' });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [events] = await connection.execute(
      `SELECT e.id, e.quota, e.approval_status AS status
       FROM events e JOIN organizations o ON o.id = e.organization_id AND o.is_active = 1
       WHERE e.id = ? FOR UPDATE`,
      [eventId],
    );
    const event = events[0];
    if (!event || event.status !== 'approved') {
      await connection.rollback();
      return response.status(404).json({ error: 'Kegiatan tidak ditemukan atau belum dipublikasikan.' });
    }

    const [eligibility] = await connection.execute(
      `SELECT e.id
       FROM events e
       WHERE e.id = ?
         AND (e.registration_start IS NULL OR e.registration_start <= UTC_TIMESTAMP())
         AND COALESCE(e.registration_end, e.start_at) > UTC_TIMESTAMP()
         AND EXISTS (
           SELECT 1 FROM event_targets t
           WHERE t.event_id = e.id AND (
             t.target_type = 'all' OR (
               t.target_type = 'restricted' AND
               (t.study_program_id IS NULL OR t.study_program_id = ?) AND
               (t.enrollment_year IS NULL OR t.enrollment_year = ?)
             )
           )
         )`,
      [eventId, student.studyProgramId, student.enrollmentYear],
    );
    if (!eligibility.length) {
      await connection.rollback();
      return response.status(409).json({ error: 'Pendaftaran belum dibuka, sudah ditutup, atau akun Anda tidak memenuhi sasaran kegiatan.' });
    }

    const [existing] = await connection.execute(
      `SELECT id FROM registrations
       WHERE event_id = ? AND student_id = ? AND status IN ('pending','registered') LIMIT 1`,
      [eventId, student.id],
    );
    if (existing.length) {
      await connection.rollback();
      return response.status(409).json({ error: 'Anda sudah terdaftar pada kegiatan ini.' });
    }

    const [[{ count }]] = await connection.execute(
      `SELECT COUNT(*) AS count FROM registrations
       WHERE event_id = ? AND status IN ('pending','registered')`,
      [eventId],
    );
    if (Number(count) >= event.quota) {
      await connection.rollback();
      return response.status(409).json({ error: 'Kuota kegiatan sudah penuh.' });
    }

    let ticketTypes;
    if (requestedTicketTypeId) {
      [ticketTypes] = await connection.execute(
        `SELECT id, price, quota FROM ticket_types
         WHERE id = ? AND event_id = ? AND is_active = 1 FOR UPDATE`,
        [requestedTicketTypeId, eventId],
      );
    } else {
      [ticketTypes] = await connection.execute(
        `SELECT id, price, quota FROM ticket_types
         WHERE event_id = ? AND is_active = 1 AND price = 0
         ORDER BY id LIMIT 1 FOR UPDATE`,
        [eventId],
      );
    }
    if (!ticketTypes.length && !requestedTicketTypeId) {
      const [[{ activeCount }]] = await connection.execute(
        'SELECT COUNT(*) AS activeCount FROM ticket_types WHERE event_id = ? AND is_active = 1',
        [eventId],
      );
      if (Number(activeCount)) {
        await connection.rollback();
        return response.status(409).json({ error: 'Pilih salah satu jenis tiket kegiatan.' });
      }
      const [createdTicket] = await connection.execute(
        `INSERT INTO ticket_types (event_id, name, price, quota)
         VALUES (?, 'Umum', 0, ?)`,
        [eventId, event.quota],
      );
      ticketTypes = [{ id: createdTicket.insertId, price: 0, quota: event.quota }];
    }
    if (!ticketTypes.length) {
      await connection.rollback();
      return response.status(404).json({ error: 'Jenis tiket tidak ditemukan atau sudah tidak aktif.' });
    }
    const ticketType = ticketTypes[0];
    if (ticketType.quota !== null) {
      const [[{ count: ticketCount }]] = await connection.execute(
        `SELECT COUNT(*) AS count FROM registrations
         WHERE ticket_type_id = ? AND status IN ('pending','registered')`,
        [ticketType.id],
      );
      if (Number(ticketCount) >= ticketType.quota) {
        await connection.rollback();
        return response.status(409).json({ error: 'Kuota tiket sudah penuh.' });
      }
    }

    const isPaid = Number(ticketType.price) > 0;
    const ticketCode = isPaid ? null : `SKT-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`;
    const qrToken = isPaid ? null : randomUUID();
    const [created] = await connection.execute(
      `INSERT INTO registrations
        (event_id, student_id, ticket_type_id, ticket_code, qr_token, price_snapshot, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [eventId, student.id, ticketType.id, ticketCode, qrToken, ticketType.price, isPaid ? 'pending' : 'registered'],
    );
    await connection.commit();
    return response.status(201).json({
      registration: {
        id: created.insertId,
        eventId,
        ticketCode,
        status: isPaid ? 'pending_payment' : 'registered',
        price: Number(ticketType.price),
        paymentRequired: isPaid,
      },
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return response.status(409).json({ error: 'Anda sudah terdaftar pada kegiatan ini.' });
    }
    throw error;
  } finally {
    connection.release();
  }
});

export default router;
