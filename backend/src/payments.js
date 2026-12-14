import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router, raw } from 'express';
import pool from './db.js';
import { requireAuth, requireOrganizationRole } from './auth.js';
import { positiveId, text } from './validation.js';

const router = Router();
const uploadRoot = path.resolve(process.env.PAYMENT_UPLOAD_DIR ??
  path.join(path.dirname(fileURLToPath(import.meta.url)), '../uploads/payments'));
const proofBody = raw({
  type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/octet-stream'],
  limit: '10mb',
});

async function studentForUser(userId) {
  const [students] = await pool.execute(
    `SELECT s.id FROM students s
     JOIN user_roles ur ON ur.user_id = s.user_id AND ur.revoked_at IS NULL
     JOIN roles r ON r.id = ur.role_id AND r.name = 'mahasiswa'
     WHERE s.user_id = ? LIMIT 1`, [userId],
  );
  return students[0] ?? null;
}

async function externalRegistrationForToken(registrationId, token) {
  if (!registrationId || typeof token !== 'string' || token.length < 32 || token.length > 100) return null;
  const [registrations] = await pool.execute(
    `SELECT id, event_id AS eventId, price_snapshot AS price, status,
            ticket_code AS ticketCode, qr_token AS qrToken
     FROM registrations
     WHERE id = ? AND external_participant_id IS NOT NULL AND qr_token = ? LIMIT 1`,
    [registrationId, token],
  );
  return registrations[0] ?? null;
}

function proofExtension(buffer) {
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') return '.pdf';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return '.png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return '.jpg';
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP') return '.webp';
  return null;
}

router.get('/external/registrations/:registrationId/payment', async (request, response) => {
  const registrationId = positiveId(request.params.registrationId);
  const registration = await externalRegistrationForToken(
    registrationId, request.get('x-registration-token'),
  );
  if (!registration || Number(registration.price) <= 0) {
    return response.status(404).json({ error: 'Data pendaftaran tidak ditemukan.' });
  }
  const [payments] = await pool.execute(
    `SELECT id, status, notes, submitted_at AS submittedAt
     FROM payments WHERE registration_id = ? ORDER BY id DESC LIMIT 1`, [registrationId],
  );
  return response.json({
    registration: {
      id: registration.id,
      status: registration.status,
      price: Number(registration.price),
      ticketCode: registration.status === 'registered' ? registration.ticketCode : null,
    },
    payment: payments[0] ?? null,
  });
});

router.post('/external/registrations/:registrationId/payment/proof', proofBody,
  async (request, response) => {
    const registrationId = positiveId(request.params.registrationId);
    const registration = await externalRegistrationForToken(
      registrationId, request.get('x-registration-token'),
    );
    if (!registration || Number(registration.price) <= 0) {
      return response.status(404).json({ error: 'Data pendaftaran tidak ditemukan.' });
    }
    if (!Buffer.isBuffer(request.body) || request.body.length < 8) {
      return response.status(400).json({ error: 'Unggah bukti pembayaran PDF, JPG, PNG, atau WebP maksimal 10 MB.' });
    }
    const extension = proofExtension(request.body);
    if (!extension) return response.status(400).json({ error: 'Format bukti pembayaran tidak valid.' });

    const connection = await pool.getConnection();
    let filePath;
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute(
        `SELECT id, price_snapshot AS price, status
         FROM registrations
         WHERE id = ? AND external_participant_id IS NOT NULL AND qr_token = ? FOR UPDATE`,
        [registrationId, request.get('x-registration-token')],
      );
      const current = rows[0];
      if (!current || Number(current.price) <= 0) {
        await connection.rollback();
        return response.status(404).json({ error: 'Data pendaftaran tidak ditemukan.' });
      }
      if (current.status !== 'pending') {
        await connection.rollback();
        return response.status(409).json({ error: 'Pendaftaran ini sudah diproses.' });
      }
      const [previousPayments] = await connection.execute(
        `SELECT status FROM payments WHERE registration_id = ? ORDER BY id DESC LIMIT 1 FOR UPDATE`,
        [registrationId],
      );
      if (previousPayments[0]?.status === 'pending') {
        await connection.rollback();
        return response.status(409).json({ error: 'Bukti pembayaran sedang menunggu verifikasi.' });
      }
      if (previousPayments[0]?.status === 'confirmed') {
        await connection.rollback();
        return response.status(409).json({ error: 'Pembayaran sudah dikonfirmasi.' });
      }
      await mkdir(uploadRoot, { recursive: true });
      filePath = path.join(uploadRoot, `${randomUUID()}${extension}`);
      await writeFile(filePath, request.body, { flag: 'wx' });
      const [created] = await connection.execute(
        `INSERT INTO payments (registration_id, amount, proof_path, status)
         VALUES (?, ?, ?, 'pending')`, [registrationId, current.price, filePath],
      );
      await connection.commit();
      return response.status(201).json({
        payment: { id: created.insertId, amount: Number(current.price), status: 'pending' },
      });
    } catch (error) {
      await connection.rollback();
      if (filePath) await unlink(filePath).catch(() => {});
      throw error;
    } finally {
      connection.release();
    }
  });

async function sendProof(request, response, paymentId, eventId = null, studentId = null, registrationId = null) {
  const params = [paymentId];
  let ownerFilter = '';
  if (eventId) {
    ownerFilter = 'AND r.event_id = ?';
    params.push(eventId);
  }
  if (studentId) {
    ownerFilter = 'AND r.student_id = ?';
    params.push(studentId);
  }
  if (registrationId) {
    ownerFilter += ' AND r.id = ?';
    params.push(registrationId);
  }
  const [payments] = await pool.execute(
    `SELECT p.proof_path AS proofPath
     FROM payments p JOIN registrations r ON r.id = p.registration_id
     WHERE p.id = ? AND p.proof_path IS NOT NULL ${ownerFilter} LIMIT 1`, params,
  );
  if (!payments.length) return response.status(404).json({ error: 'Bukti pembayaran tidak ditemukan.' });
  const filePath = path.resolve(payments[0].proofPath);
  if (!filePath.startsWith(`${uploadRoot}${path.sep}`)) throw new Error('Payment proof path outside upload directory');
  return response.sendFile(filePath);
}

router.get('/me/registrations/:registrationId/payments', requireAuth, async (request, response) => {
  const registrationId = positiveId(request.params.registrationId);
  const student = await studentForUser(request.auth.id);
  if (!student) return response.status(403).json({ error: 'Fitur ini hanya untuk akun mahasiswa terdaftar.' });
  if (!registrationId) return response.status(400).json({ error: 'ID pendaftaran tidak valid.' });
  const [registrations] = await pool.execute(
    'SELECT id FROM registrations WHERE id = ? AND student_id = ?', [registrationId, student.id],
  );
  if (!registrations.length) return response.status(404).json({ error: 'Pendaftaran tidak ditemukan.' });
  const [payments] = await pool.execute(
    `SELECT id, amount, status, submitted_at AS submittedAt, notes
     FROM payments WHERE registration_id = ? ORDER BY id DESC LIMIT 20`, [registrationId],
  );
  return response.json({ payments });
});

router.post('/me/registrations/:registrationId/payments/proof', requireAuth, proofBody,
  async (request, response) => {
    const registrationId = positiveId(request.params.registrationId);
    const student = await studentForUser(request.auth.id);
    if (!student) return response.status(403).json({ error: 'Fitur ini hanya untuk akun mahasiswa terdaftar.' });
    if (!registrationId) return response.status(400).json({ error: 'ID pendaftaran tidak valid.' });
    if (!Buffer.isBuffer(request.body) || request.body.length < 8) {
      return response.status(400).json({ error: 'Unggah bukti pembayaran PDF, JPG, PNG, atau WebP maksimal 10 MB.' });
    }
    const extension = proofExtension(request.body);
    if (!extension) return response.status(400).json({ error: 'Format bukti pembayaran tidak valid.' });

    const connection = await pool.getConnection();
    let filePath;
    try {
      await connection.beginTransaction();
      const [registrations] = await connection.execute(
        `SELECT id, event_id AS eventId, price_snapshot AS price, status
         FROM registrations WHERE id = ? AND student_id = ? FOR UPDATE`,
        [registrationId, student.id],
      );
      const registration = registrations[0];
      if (!registration) {
        await connection.rollback();
        return response.status(404).json({ error: 'Pendaftaran tidak ditemukan.' });
      }
      if (Number(registration.price) <= 0) {
        await connection.rollback();
        return response.status(409).json({ error: 'Pendaftaran ini tidak memerlukan pembayaran.' });
      }
      if (registration.status !== 'pending') {
        await connection.rollback();
        return response.status(409).json({ error: 'Pendaftaran ini tidak menunggu pembayaran.' });
      }
      const [payments] = await connection.execute(
        `SELECT id, status FROM payments WHERE registration_id = ? ORDER BY id DESC LIMIT 1 FOR UPDATE`,
        [registrationId],
      );
      if (payments[0]?.status === 'pending') {
        await connection.rollback();
        return response.status(409).json({ error: 'Bukti pembayaran sedang menunggu verifikasi.' });
      }
      if (payments[0]?.status === 'confirmed') {
        await connection.rollback();
        return response.status(409).json({ error: 'Pembayaran sudah dikonfirmasi.' });
      }

      await mkdir(uploadRoot, { recursive: true });
      filePath = path.join(uploadRoot, `${randomUUID()}${extension}`);
      await writeFile(filePath, request.body, { flag: 'wx' });
      const [created] = await connection.execute(
        `INSERT INTO payments (registration_id, amount, proof_path, status)
         VALUES (?, ?, ?, 'pending')`, [registrationId, registration.price, filePath],
      );
      await connection.commit();
      return response.status(201).json({ payment: { id: created.insertId, amount: Number(registration.price), status: 'pending' } });
    } catch (error) {
      await connection.rollback();
      if (filePath) await unlink(filePath).catch(() => {});
      throw error;
    } finally {
      connection.release();
    }
  });

router.get('/me/registrations/:registrationId/payments/:paymentId/proof', requireAuth,
  async (request, response) => {
    const student = await studentForUser(request.auth.id);
    if (!student) return response.status(403).json({ error: 'Fitur ini hanya untuk akun mahasiswa terdaftar.' });
    const registrationId = positiveId(request.params.registrationId);
    const paymentId = positiveId(request.params.paymentId);
    if (!registrationId || !paymentId) return response.status(400).json({ error: 'ID pembayaran tidak valid.' });
    const [owned] = await pool.execute(
      'SELECT id FROM registrations WHERE id = ? AND student_id = ?', [registrationId, student.id],
    );
    if (!owned.length) return response.status(404).json({ error: 'Pendaftaran tidak ditemukan.' });
    return sendProof(request, response, paymentId, null, student.id, registrationId);
  });

router.get('/organizations/:organizationId/events/:eventId/payments', requireAuth,
  requireOrganizationRole('admin_ormawa'), async (request, response) => {
    const organizationId = positiveId(request.params.organizationId);
    const eventId = positiveId(request.params.eventId);
    if (!organizationId || !eventId) return response.status(400).json({ error: 'ID organisasi atau kegiatan tidak valid.' });
    const [events] = await pool.execute(
      'SELECT id FROM events WHERE id = ? AND organization_id = ?', [eventId, organizationId],
    );
    if (!events.length) return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    const [payments] = await pool.execute(
      `SELECT p.id AS paymentId, p.registration_id AS registrationId,
              p.amount, p.status, p.submitted_at AS submittedAt, p.notes,
              r.student_id AS studentId, r.external_participant_id AS externalParticipantId,
              r.price_snapshot AS price, s.campus_email AS email,
              u.name AS studentName, ep.name AS externalName
       FROM payments p
       JOIN registrations r ON r.id = p.registration_id
       LEFT JOIN students s ON s.id = r.student_id
       LEFT JOIN users u ON u.id = s.user_id
       LEFT JOIN external_participants ep ON ep.id = r.external_participant_id
       WHERE r.event_id = ?
         AND p.id = (SELECT MAX(p2.id) FROM payments p2 WHERE p2.registration_id = r.id)
       ORDER BY p.submitted_at DESC, p.id DESC LIMIT 500`, [eventId],
    );
    return response.json({ payments });
  });

router.get('/organizations/:organizationId/events/:eventId/payments/:paymentId/proof', requireAuth,
  requireOrganizationRole('admin_ormawa'), async (request, response) => {
    const organizationId = positiveId(request.params.organizationId);
    const eventId = positiveId(request.params.eventId);
    const paymentId = positiveId(request.params.paymentId);
    if (!organizationId || !eventId || !paymentId) return response.status(400).json({ error: 'ID pembayaran tidak valid.' });
    const [events] = await pool.execute(
      'SELECT id FROM events WHERE id = ? AND organization_id = ?', [eventId, organizationId],
    );
    if (!events.length) return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    return sendProof(request, response, paymentId, eventId);
  });

router.post('/organizations/:organizationId/events/:eventId/registrations/:registrationId/payments/:paymentId/review', requireAuth,
  requireOrganizationRole('admin_ormawa'), async (request, response) => {
    const organizationId = positiveId(request.params.organizationId);
    const eventId = positiveId(request.params.eventId);
    const registrationId = positiveId(request.params.registrationId);
    const paymentId = positiveId(request.params.paymentId);
    const decision = request.body?.decision;
    const notes = request.body?.notes == null ? null : text(request.body.notes, 2000);
    if (!organizationId || !eventId || !registrationId || !paymentId ||
        !['confirmed', 'rejected'].includes(decision) ||
        (request.body?.notes != null && !notes) || (decision === 'rejected' && !notes)) {
      return response.status(400).json({ error: 'Keputusan atau catatan verifikasi tidak valid.' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [events] = await connection.execute(
        'SELECT id FROM events WHERE id = ? AND organization_id = ? FOR UPDATE', [eventId, organizationId],
      );
      if (!events.length) {
        await connection.rollback();
        return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
      }
      const [registrations] = await connection.execute(
        `SELECT id, status, price_snapshot AS price, student_id AS studentId,
                external_participant_id AS externalParticipantId, qr_token AS qrToken
         FROM registrations WHERE id = ? AND event_id = ? FOR UPDATE`, [registrationId, eventId],
      );
      const registration = registrations[0];
      if (!registration || Number(registration.price) <= 0) {
        await connection.rollback();
        return response.status(404).json({ error: 'Pendaftaran berbayar tidak ditemukan.' });
      }
      if (registration.status !== 'pending') {
        await connection.rollback();
        return response.status(409).json({ error: 'Pendaftaran ini tidak menunggu pembayaran.' });
      }
      const [paymentRows] = await connection.execute(
        `SELECT id, status FROM payments
         WHERE id = ? AND registration_id = ? FOR UPDATE`, [paymentId, registrationId],
      );
      const payment = paymentRows[0];
      if (!payment || payment.status !== 'pending') {
        await connection.rollback();
        return response.status(409).json({ error: 'Bukti pembayaran ini sudah diproses atau tidak ditemukan.' });
      }

      await connection.execute(
        `UPDATE payments SET status = ?, verified_by = ?, verified_at = UTC_TIMESTAMP(), notes = ?
         WHERE id = ?`, [decision, request.auth.id, notes, paymentId],
      );
      let ticketCode = null;
      if (decision === 'confirmed') {
        ticketCode = `SKT-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`;
        const qrToken = registration.externalParticipantId ? registration.qrToken : randomUUID();
        await connection.execute(
          `UPDATE registrations
           SET status = 'registered', ticket_code = ?, qr_token = ?,
               external_verified_by = CASE WHEN external_participant_id IS NULL THEN NULL ELSE ? END,
               external_verified_at = CASE WHEN external_participant_id IS NULL THEN NULL ELSE UTC_TIMESTAMP() END
           WHERE id = ?`, [ticketCode, qrToken, request.auth.id, registrationId],
        );
      }
      if (registration.studentId) {
        const [[studentUser]] = await connection.execute(
          'SELECT user_id AS userId FROM students WHERE id = ?', [registration.studentId],
        );
        if (studentUser?.userId) {
          await connection.execute(
            `INSERT INTO notifications (user_id, event_id, title, message)
             VALUES (?, ?, ?, ?)`,
            [studentUser.userId, eventId, 'Status pembayaran kegiatan',
              decision === 'confirmed' ? 'Pembayaran dikonfirmasi. Tiket kegiatan Anda sudah aktif.' : `Bukti pembayaran ditolak. Catatan: ${notes}`],
          );
        }
      }
      await connection.commit();
      return response.json({ registration: { id: registrationId, status: decision === 'confirmed' ? 'registered' : 'pending', ticketCode } });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  });

export default router;
