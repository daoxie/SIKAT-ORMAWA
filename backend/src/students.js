import { Router } from 'express';
import pool from './db.js';
import { hashPassword } from './password.js';
import { positiveId, studentEmail, text } from './validation.js';

const router = Router();

function parseStudent(value) {
  const email = studentEmail(value?.email);
  const studyProgramId = positiveId(value?.studyProgramId);
  const enrollmentYear = Number(value?.enrollmentYear);
  if (!email || !studyProgramId || !Number.isInteger(enrollmentYear) || enrollmentYear < 2000 || enrollmentYear > 2100) {
    return null;
  }
  return { email, studyProgramId, enrollmentYear };
}

async function importStudents(input, response) {
  const students = input.map(parseStudent);
  if (students.some((student) => !student)) {
    return response.status(400).json({ error: 'Email mahasiswa, program studi, atau angkatan tidak valid.' });
  }
  if (new Set(students.map(({ email }) => email)).size !== students.length) {
    return response.status(400).json({ error: 'Email ganda dalam data impor.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const programIds = [...new Set(students.map(({ studyProgramId }) => studyProgramId))];
    const placeholders = programIds.map(() => '?').join(',');
    const [programs] = await connection.execute(
      `SELECT id FROM study_programs WHERE id IN (${placeholders})`, programIds,
    );
    if (programs.length !== programIds.length) {
      await connection.rollback();
      return response.status(404).json({ error: 'Salah satu program studi tidak ditemukan.' });
    }
    const inserted = [];
    for (const student of students) {
      const [result] = await connection.execute(
        'INSERT INTO students (campus_email, study_program_id, enrollment_year) VALUES (?, ?, ?)',
        [student.email, student.studyProgramId, student.enrollmentYear],
      );
      inserted.push({ id: result.insertId, ...student });
    }
    await connection.commit();
    return response.status(201).json({ students: inserted, count: inserted.length });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return response.status(409).json({ error: 'Salah satu email mahasiswa sudah tercatat. Tidak ada data yang diimpor.' });
    }
    throw error;
  } finally {
    connection.release();
  }
}

router.get('/study-programs', async (_request, response) => {
  const [studyPrograms] = await pool.execute('SELECT id, name FROM study_programs ORDER BY name');
  response.json({ studyPrograms });
});

router.post('/study-programs', async (request, response) => {
  const name = text(request.body?.name, 100);
  if (!name) return response.status(400).json({ error: 'Nama program studi wajib diisi.' });
  try {
    const [result] = await pool.execute('INSERT INTO study_programs (name) VALUES (?)', [name]);
    return response.status(201).json({ studyProgram: { id: result.insertId, name } });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'Program studi sudah tercatat.' });
    throw error;
  }
});

router.get('/students', async (request, response) => {
  const page = positiveId(request.query.page ?? 1);
  if (!page || page > 100000) return response.status(400).json({ error: 'Nomor halaman tidak valid.' });
  const pageSize = 100;
  const [students] = await pool.execute(
    `SELECT s.id, s.campus_email AS email, s.study_program_id AS studyProgramId,
            sp.name AS studyProgram, s.enrollment_year AS enrollmentYear,
            s.user_id AS userId
     FROM students s JOIN study_programs sp ON sp.id = s.study_program_id
     ORDER BY s.id LIMIT ? OFFSET ?`,
    [pageSize, (page - 1) * pageSize],
  );
  const [[{ total }]] = await pool.execute('SELECT COUNT(*) AS total FROM students');
  return response.json({ students, page, pageSize, total });
});

router.post('/students', async (request, response) => {
  if (!parseStudent(request.body)) {
    return response.status(400).json({ error: 'Email mahasiswa, program studi, atau angkatan tidak valid.' });
  }
  return importStudents([request.body], response);
});

router.post('/students/import', async (request, response) => {
  const students = request.body?.students;
  if (!Array.isArray(students) || students.length < 1 || students.length > 500) {
    return response.status(400).json({ error: 'Kirim 1 sampai 500 mahasiswa dalam array students.' });
  }
  return importStudents(students, response);
});

router.post('/students/:studentId/account', async (request, response) => {
  const studentId = positiveId(request.params.studentId);
  const reason = text(request.body?.reason, 2000);
  const name = text(request.body?.name, 150);
  const password = request.body?.password;
  if (!studentId || !reason) return response.status(400).json({ error: 'ID mahasiswa dan alasan wajib diisi.' });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [students] = await connection.execute(
      'SELECT id, campus_email AS email, user_id AS userId FROM students WHERE id = ? FOR UPDATE',
      [studentId],
    );
    const student = students[0];
    if (!student) {
      await connection.rollback();
      return response.status(404).json({ error: 'Mahasiswa tidak ditemukan.' });
    }
    if (student.userId) {
      await connection.rollback();
      return response.status(409).json({ error: 'Mahasiswa sudah memiliki akun.' });
    }

    const [existing] = await connection.execute(
      'SELECT id, is_active AS isActive FROM users WHERE email = ? LIMIT 1 FOR UPDATE', [student.email],
    );
    let userId = existing[0]?.id;
    if (existing.length && !existing[0].isActive) {
      await connection.rollback();
      return response.status(409).json({ error: 'Akun dengan email ini sedang nonaktif.' });
    }
    if (!userId) {
      if (!name || typeof password !== 'string') {
        await connection.rollback();
        return response.status(400).json({ error: 'Nama dan kata sandi dibutuhkan untuk akun baru.' });
      }
      let passwordHash;
      try {
        passwordHash = await hashPassword(password);
      } catch {
        await connection.rollback();
        return response.status(400).json({ error: 'Kata sandi harus 12 sampai 200 karakter.' });
      }
      const [created] = await connection.execute(
        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
        [name, student.email, passwordHash],
      );
      userId = created.insertId;
    }

    const [[role]] = await connection.execute("SELECT id FROM roles WHERE name = 'mahasiswa' LIMIT 1");
    const [activeRole] = await connection.execute(
      'SELECT id FROM user_roles WHERE user_id = ? AND role_id = ? AND revoked_at IS NULL LIMIT 1',
      [userId, role.id],
    );
    if (!activeRole.length) {
      const [assignment] = await connection.execute(
        'INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES (?, ?, ?)',
        [userId, role.id, request.auth.id],
      );
      await connection.execute(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, new_value, reason)
         VALUES (?, 'role_assigned', 'user_role', ?, ?, ?)`,
        [request.auth.id, assignment.insertId, JSON.stringify({ userId, role: 'mahasiswa', active: true }), reason],
      );
    }
    await connection.execute('UPDATE students SET user_id = ? WHERE id = ?', [userId, studentId]);
    await connection.commit();
    return response.status(201).json({ student: { id: studentId, userId, email: student.email } });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'Akun atau peran sudah tercatat.' });
    throw error;
  } finally {
    connection.release();
  }
});

export default router;
