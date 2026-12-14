import { Router } from 'express';
import pool from './db.js';
import { requireAuth, requireOrganizationRole } from './auth.js';
import { positiveId, text } from './validation.js';

const router = Router();

router.get('/events/:eventId/ticket-types', async (request, response) => {
  const eventId = positiveId(request.params.eventId);
  if (!eventId) return response.status(400).json({ error: 'ID kegiatan tidak valid.' });
  const [events] = await pool.execute(
    `SELECT e.id, e.quota FROM events e
     JOIN organizations o ON o.id = e.organization_id AND o.is_active = 1
     WHERE e.id = ? AND e.approval_status = 'approved'`, [eventId],
  );
  if (!events.length) return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
  const [ticketTypes] = await pool.execute(
    `SELECT id, name, price, quota
     FROM ticket_types WHERE event_id = ? AND is_active = 1 ORDER BY id`, [eventId],
  );
  if (!ticketTypes.length) {
    return response.json({ ticketTypes: [{ id: null, name: 'Umum', price: 0, quota: events[0].quota }] });
  }
  return response.json({ ticketTypes: ticketTypes.map((ticket) => ({
    ...ticket, price: Number(ticket.price), quota: ticket.quota == null ? null : Number(ticket.quota),
  })) });
});

router.get('/organizations/:organizationId/events/:eventId/ticket-types', requireAuth,
  requireOrganizationRole('admin_ormawa'), async (request, response) => {
    const organizationId = positiveId(request.params.organizationId);
    const eventId = positiveId(request.params.eventId);
    if (!organizationId || !eventId) return response.status(400).json({ error: 'ID organisasi atau kegiatan tidak valid.' });
    const [events] = await pool.execute(
      'SELECT id FROM events WHERE id = ? AND organization_id = ?', [eventId, organizationId],
    );
    if (!events.length) return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
    const [ticketTypes] = await pool.execute(
      `SELECT id, name, price, quota, is_active AS isActive
       FROM ticket_types WHERE event_id = ? ORDER BY id`, [eventId],
    );
    return response.json({ ticketTypes: ticketTypes.map((ticket) => ({
      ...ticket, price: Number(ticket.price), quota: ticket.quota == null ? null : Number(ticket.quota),
    })) });
  });

router.post('/organizations/:organizationId/events/:eventId/ticket-types', requireAuth,
  requireOrganizationRole('admin_ormawa'), async (request, response) => {
    const organizationId = positiveId(request.params.organizationId);
    const eventId = positiveId(request.params.eventId);
    const name = text(request.body?.name, 100);
    const price = Number(request.body?.price);
    const quota = request.body?.quota == null || request.body.quota === ''
      ? null : positiveId(request.body.quota);
    if (!organizationId || !eventId || !name || !Number.isFinite(price) || price < 0 ||
        price > 9999999999.99 || (request.body?.quota != null && request.body.quota !== '' && !quota)) {
      return response.status(400).json({ error: 'Nama, harga, atau kuota tiket tidak valid.' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [events] = await connection.execute(
        `SELECT id, quota, approval_status AS status
         FROM events WHERE id = ? AND organization_id = ? FOR UPDATE`,
        [eventId, organizationId],
      );
      const event = events[0];
      if (!event) {
        await connection.rollback();
        return response.status(404).json({ error: 'Kegiatan tidak ditemukan.' });
      }
      if (!['draft', 'revision'].includes(event.status)) {
        await connection.rollback();
        return response.status(409).json({ error: 'Jenis tiket hanya dapat diubah saat kegiatan masih draf atau revisi.' });
      }
      if (quota && quota > event.quota) {
        await connection.rollback();
        return response.status(400).json({ error: 'Kuota jenis tiket tidak boleh melebihi kuota kegiatan.' });
      }
      const [registrations] = await connection.execute(
        'SELECT id FROM registrations WHERE event_id = ? LIMIT 1', [eventId],
      );
      if (registrations.length) {
        await connection.rollback();
        return response.status(409).json({ error: 'Jenis tiket tidak dapat diubah setelah pendaftaran dimulai.' });
      }
      const [created] = await connection.execute(
        `INSERT INTO ticket_types (event_id, name, price, quota)
         VALUES (?, ?, ?, ?)`, [eventId, name, price, quota],
      );
      await connection.commit();
      return response.status(201).json({
        ticketType: { id: created.insertId, name, price, quota, isActive: true },
      });
    } catch (error) {
      await connection.rollback();
      if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'Nama jenis tiket sudah dipakai pada kegiatan ini.' });
      throw error;
    } finally {
      connection.release();
    }
  });

export default router;
