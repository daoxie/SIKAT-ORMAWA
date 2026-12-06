import { Router } from 'express';
import pool from './db.js';
import { positiveId } from './validation.js';

const router = Router();

router.get('/', async (request, response) => {
  const page = Number(request.query.page ?? 1);
  const pageSize = Number(request.query.pageSize ?? 20);
  const unreadOnly = request.query.unreadOnly === 'true';
  if (!Number.isInteger(page) || page < 1 || page > 100000 ||
      !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100 ||
      (request.query.unreadOnly != null && !['true', 'false'].includes(request.query.unreadOnly))) {
    return response.status(400).json({ error: 'Filter atau pagination tidak valid.' });
  }

  const unreadClause = unreadOnly ? ' AND read_at IS NULL' : '';
  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM notifications WHERE user_id = ?${unreadClause}`,
    [request.auth.id],
  );
  const [[{ unreadCount }]] = await pool.execute(
    'SELECT COUNT(*) AS unreadCount FROM notifications WHERE user_id = ? AND read_at IS NULL',
    [request.auth.id],
  );
  const [notifications] = await pool.execute(
    `SELECT id, event_id AS eventId, title, message, read_at AS readAt, created_at AS createdAt
     FROM notifications WHERE user_id = ?${unreadClause}
     ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    [request.auth.id, pageSize, (page - 1) * pageSize],
  );
  return response.json({ notifications, page, pageSize, total, totalPages: Math.ceil(total / pageSize), unreadCount });
});

router.patch('/:notificationId/read', async (request, response) => {
  const notificationId = positiveId(request.params.notificationId);
  if (!notificationId) return response.status(400).json({ error: 'ID notifikasi tidak valid.' });
  const [result] = await pool.execute(
    'UPDATE notifications SET read_at = COALESCE(read_at, UTC_TIMESTAMP()) WHERE id = ? AND user_id = ?',
    [notificationId, request.auth.id],
  );
  if (!result.affectedRows) return response.status(404).json({ error: 'Notifikasi tidak ditemukan.' });
  return response.json({ notification: { id: notificationId, read: true } });
});

router.post('/read-all', async (request, response) => {
  const [result] = await pool.execute(
    'UPDATE notifications SET read_at = UTC_TIMESTAMP() WHERE user_id = ? AND read_at IS NULL',
    [request.auth.id],
  );
  return response.json({ updated: result.affectedRows, unreadCount: 0 });
});

export default router;
