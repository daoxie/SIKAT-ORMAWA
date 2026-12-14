import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import pool from './db.js';
import { requireAuth, requireOrganizationRole } from './auth.js';
import { positiveId, text } from './validation.js';

const router = Router();

function externalInput(body) {
  const name = text(body?.name, 150);
  const email = text(body?.email, 255)?.toLowerCase();
  const institution = body?.institution == null ? null : text(body.institution, 150);
  const phone = body?.phone == null ? null : text(body.phone, 30);
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      (body?.institution != null && !institution) || (body?.phone != null && !phone)) return null;
  return { name, email, institution, phone };
}

async function eventForExternal(connection, organizationId, eventId) {
  const [events] = await connection.execute(
    `SELECT e.id, e.quota, e.allow_external AS allowExternal,
            e.approval_status AS status
     FROM events e
     JOIN organizations o ON o.id = e.organization_id AND o.is_active = 1
     WHERE e.id = ? AND e.organization_id = ? FOR UPDATE`,
    [eventId, organizationId],
  );
  return events[0] ?? null;
}

async function registrationWindowOpen(connection, eventId) {
  const [rows] = await connection.execute(
    `SELECT id FROM events
     WHERE id = ?
       AND (registration_start IS NULL OR registration_start <= UTC_TIMESTAMP())
       AND COALESCE(registration_end, start_at) > UTC_TIMESTAMP()
       AND EXISTS (
         SELECT 1 FROM event_targets t
         WHERE t.event_id = events.id AND t.target_type = 'all'
       )`,
    [eventId],
  );
  return rows.length > 0;
}

async function selectedTicketType(connection, event, requestedTicketTypeId) {
  if (requestedTicketTypeId) {
    const [selected] = await connection.execute(
      `SELECT id, price, quota FROM ticket_types
       WHERE id = ? AND event_id = ? AND is_active = 1 FOR UPDATE`,
      [requestedTicketTypeId, event.id],
    );
    return selected[0] ?? null;
  }
  const [allTypes] = await connection.execute(
    `SELECT id, price, quota FROM ticket_types
     WHERE event_id = ? AND is_active = 1 ORDER BY id LIMIT 1 FOR UPDATE`,
    [event.id],
  );
  const [freeTypes] = await connection.execute(
    `SELECT id, price, quota FROM ticket_types
     WHERE event_id = ? AND is_active = 1 AND price = 0
     ORDER BY id LIMIT 1 FOR UPDATE`,
    [event.id],
  );
  if (freeTypes.length) return freeTypes[0];
  if (allTypes.length) return null;

  const [created] = await connection.execute(
    `INSERT INTO ticket_types (event_id, name, price, quota)
     VALUES (?, 'Umum', 0, ?)`,
    [event.id, event.quota],
  );
  return { id: created.insertId, price: 0, quota: event.quota };
}

router.get('/organizations/:organizationId/events/:eventId/participants', requireAuth,
  requireOrganizationRole('admin_ormawa'), async (request, response) => {
    const organizationId = positiveId(request.params.organizationId);
    const eventId = positiveId(request.params.eventId);
    if (!organizationId || !eventId) return response.status(400).json({ error: 'ID organisasi atau kegiatan tidak valid.' });

    const [events] = await pool.execute(
      'SELECT id FROM events WHERE id = ? AND organization_id = ?', [eventId, organizationId],
    );
    if (!events.length) return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });

    const [participants] = await pool.execute(
      `SELECT r.id AS registrationId, r.status,
              CASE WHEN r.status = 'registered' THEN r.ticket_code ELSE NULL END AS ticketCode,
              r.price_snapshot AS price, r.registered_at AS registeredAt,
              ep.id AS externalParticipantId, ep.name, ep.email,
              ep.institution, ep.phone,
              r.external_verified_at AS verifiedAt
       FROM registrations r
       JOIN external_participants ep ON ep.id = r.external_participant_id
       WHERE r.event_id = ?
       ORDER BY r.registered_at DESC, r.id DESC LIMIT 500`,
      [eventId],
    );
    return response.json({ participants });
  });

router.post('/organizations/:organizationId/events/:eventId/participants/external', requireAuth,
  requireOrganizationRole('admin_ormawa'), async (request, response) => {
    const organizationId = positiveId(request.params.organizationId);
    const eventId = positiveId(request.params.eventId);
    const participant = externalInput(request.body);
    const requestedTicketTypeId = request.body?.ticketTypeId == null
      ? null : positiveId(request.body.ticketTypeId);
    if (!organizationId || !eventId || !participant) {
      return response.status(400).json({ error: 'ID kegiatan dan data peserta eksternal yang valid wajib diisi.' });
    }
    if (request.body?.ticketTypeId != null && !requestedTicketTypeId) {
      return response.status(400).json({ error: 'Jenis tiket tidak valid.' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const event = await eventForExternal(connection, organizationId, eventId);
      if (!event || event.status !== 'approved') {
        await connection.rollback();
        return response.status(404).json({ error: 'Kegiatan tidak ditemukan atau belum disetujui.' });
      }
      if (!event.allowExternal) {
        await connection.rollback();
        return response.status(409).json({ error: 'Kegiatan ini tidak menerima peserta eksternal.' });
      }
      if (!(await registrationWindowOpen(connection, eventId))) {
        await connection.rollback();
        return response.status(409).json({ error: 'Pendaftaran kegiatan belum dibuka atau sudah ditutup.' });
      }

      const [existingRegistration] = await connection.execute(
        `SELECT r.id FROM registrations r
         JOIN external_participants ep ON ep.id = r.external_participant_id
         WHERE r.event_id = ? AND ep.email = ? LIMIT 1`,
        [eventId, participant.email],
      );
      if (existingRegistration.length) {
        await connection.rollback();
        return response.status(409).json({ error: 'Email peserta ini sudah pernah didaftarkan pada kegiatan.' });
      }

      const [[{ count }]] = await connection.execute(
        `SELECT COUNT(*) AS count FROM registrations
         WHERE event_id = ? AND status IN ('pending','registered')`, [eventId],
      );
      if (Number(count) >= event.quota) {
        await connection.rollback();
        return response.status(409).json({ error: 'Kuota kegiatan sudah penuh.' });
      }

      const ticketType = await selectedTicketType(connection, event, requestedTicketTypeId);
      if (!ticketType) {
        await connection.rollback();
        return response.status(409).json({ error: 'Jenis tiket tidak ditemukan. Pilih tiket yang masih aktif.' });
      }
      if (ticketType.quota !== null) {
        const [[{ count: ticketCount }]] = await connection.execute(
          `SELECT COUNT(*) AS count FROM registrations
           WHERE ticket_type_id = ? AND status IN ('pending','registered')`, [ticketType.id],
        );
        if (Number(ticketCount) >= ticketType.quota) {
          await connection.rollback();
          return response.status(409).json({ error: 'Kuota tiket sudah penuh.' });
        }
      }

      const [external] = await connection.execute(
        `INSERT INTO external_participants (name, email, institution, phone)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
        [participant.name, participant.email, participant.institution, participant.phone],
      );
      const externalParticipantId = external.insertId;
      const paid = Number(ticketType.price) > 0;
      const ticketCode = paid ? `SKT-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}` : null;
      const paymentAccessToken = paid ? randomUUID() : null;
      const [created] = await connection.execute(
        `INSERT INTO registrations
          (event_id, external_participant_id, ticket_type_id, ticket_code, qr_token, price_snapshot, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
        [eventId, externalParticipantId, ticketType.id, ticketCode, paymentAccessToken, ticketType.price],
      );
      await connection.commit();
      return response.status(201).json({
        participant: {
          registrationId: created.insertId,
          externalParticipantId,
          name: participant.name,
          email: participant.email,
          status: paid ? 'pending_payment' : 'pending',
          price: Number(ticketType.price),
          ticketTypeId: ticketType.id,
          paymentAccessToken,
        },
      });
    } catch (error) {
      await connection.rollback();
      if (error.code === 'ER_DUP_ENTRY') {
        return response.status(409).json({ error: 'Email peserta ini sudah pernah didaftarkan pada kegiatan.' });
      }
      throw error;
    } finally {
      connection.release();
    }
  });

router.post('/organizations/:organizationId/events/:eventId/participants/:registrationId/verify', requireAuth,
  requireOrganizationRole('admin_ormawa'), async (request, response) => {
    const organizationId = positiveId(request.params.organizationId);
    const eventId = positiveId(request.params.eventId);
    const registrationId = positiveId(request.params.registrationId);
    const decision = request.body?.decision;
    if (!organizationId || !eventId || !registrationId || !['verified', 'rejected'].includes(decision)) {
      return response.status(400).json({ error: 'Data keputusan verifikasi tidak valid.' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const event = await eventForExternal(connection, organizationId, eventId);
      if (!event) {
        await connection.rollback();
        return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
      }
      const [rows] = await connection.execute(
        `SELECT id, status, price_snapshot AS price FROM registrations
         WHERE id = ? AND event_id = ? AND external_participant_id IS NOT NULL FOR UPDATE`,
        [registrationId, eventId],
      );
      const registration = rows[0];
      if (!registration) {
        await connection.rollback();
        return response.status(404).json({ error: 'Pendaftaran peserta eksternal tidak ditemukan.' });
      }
      if (registration.status !== 'pending') {
        await connection.rollback();
        return response.status(409).json({ error: 'Pendaftaran ini sudah diproses.' });
      }
      if (Number(registration.price) > 0) {
        await connection.rollback();
        return response.status(409).json({ error: 'Pendaftaran berbayar harus diproses melalui verifikasi pembayaran.' });
      }

      if (decision === 'verified') {
        const ticketCode = `SKT-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`;
        const qrToken = randomUUID();
        await connection.execute(
          `UPDATE registrations
           SET status = 'registered', ticket_code = ?, qr_token = ?,
               external_verified_by = ?, external_verified_at = UTC_TIMESTAMP()
           WHERE id = ?`,
          [ticketCode, qrToken, request.auth.id, registrationId],
        );
        await connection.commit();
        return response.json({ registration: { id: registrationId, status: 'registered', ticketCode } });
      } else {
        await connection.execute("UPDATE registrations SET status = 'rejected' WHERE id = ?", [registrationId]);
      }
      await connection.commit();
      return response.json({ registration: { id: registrationId, status: 'rejected' } });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  });

export default router;
