const bcrypt = require('bcryptjs');
const UserRepository = require('../repositories/UserRepository');
const { query, getClient } = require('../config/db');

class UserService {
  async getAll({ search, role, course_id, group_id } = {}) {
    let where = 'WHERE 1=1';
    const params = [];
    let idx = 1;

    if (search) { where += ` AND u.full_name ILIKE $${idx++}`; params.push(`%${search}%`); }
    if (role) { where += ` AND u.role = $${idx++}`; params.push(role); }
    if (course_id) { where += ` AND sd.course_id = $${idx++}`; params.push(course_id); }
    if (group_id) { where += ` AND sd.group_id = $${idx++}`; params.push(group_id); }

    const result = await query(
      `SELECT
       u.id, u.full_name, u.email, u.phone, u.role, u.status,
       sd.group_id, sd.course_id,
       g.name   AS group_name,
       c.number AS course_number,
       COALESCE(
         STRING_AGG(DISTINCT d.name, ', ' ORDER BY d.name),
         '—'
       ) AS discipline_names
     FROM users u
     LEFT JOIN student_data       sd ON sd.user_id       = u.id
     LEFT JOIN groups              g  ON g.id             = sd.group_id
     LEFT JOIN courses             c  ON c.id             = sd.course_id
     LEFT JOIN teacher_disciplines td ON td.teacher_id   = u.id
     LEFT JOIN disciplines          d  ON d.id            = td.discipline_id
     ${where}
     GROUP BY u.id, u.full_name, u.email, u.phone, u.role, u.status,
              sd.group_id, sd.course_id, g.name, c.number
     ORDER BY u.full_name`,
      params
    );
    return result.rows;
  }

  async getMeta() {
    const [groups, courses, disciplines] = await Promise.all([
      query('SELECT id, name FROM groups ORDER BY name'),
      query('SELECT id, number FROM courses ORDER BY number'),
      query(
        `SELECT
         d.id,
         d.name,
         COALESCE(
           JSON_AGG(
             JSON_BUILD_OBJECT('id', u.id, 'full_name', u.full_name)
             ORDER BY u.full_name
           ) FILTER (WHERE u.id IS NOT NULL),
           '[]'
         ) AS teachers
       FROM disciplines d
       LEFT JOIN teacher_disciplines td ON td.discipline_id = d.id
       LEFT JOIN users u ON u.id = td.teacher_id
       GROUP BY d.id, d.name
       ORDER BY d.name`
      ),
    ]);
    return {
      groups: groups.rows,
      courses: courses.rows,
      disciplines: disciplines.rows,
    };
  }

  async getById(id) {
    const result = await query(
      `SELECT
         u.id, u.full_name, u.email, u.phone, u.role, u.status,
         sd.group_id, sd.course_id,
         g.name   AS group_name,
         c.number AS course_number
       FROM users u
       LEFT JOIN student_data sd ON sd.user_id = u.id
       LEFT JOIN groups       g  ON g.id  = sd.group_id
       LEFT JOIN courses      c  ON c.id  = sd.course_id
       WHERE u.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  async create({ full_name, email, phone, password, role,
    group_id, course_id, discipline_ids = [] }) {
    // Валидация
    if (!full_name?.trim()) throw new Error('Поле обязательно для заполнения');
    if (!email?.trim()) throw new Error('Поле обязательно для заполнения');
    if (!password) throw new Error('Поле обязательно для заполнения');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Адрес должен содержать символ @');
    }
    if (password.length < 8) {
      throw new Error('Пароль должен содержать не менее 8 символов');
    }
    if (!/[A-Z]/.test(password)) {
      throw new Error('Пароль должен содержать хотя бы одну заглавную букву латинского алфавита');
    }
    if (!/[a-z]/.test(password)) {
      throw new Error('Пароль должен содержать хотя бы одну строчную букву латинского алфавита');
    }
    if (!/\d/.test(password)) {
      throw new Error('Пароль должен содержать не менее одной цифры');
    }

    // Проверяем уникальность email
    const exists = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    if (exists.rows.length) throw new Error('Пользователь с таким email уже существует');

    const client = await getClient();
    try {
      await client.query('BEGIN');

      const hash = await bcrypt.hash(password, 12);
      const userResult = await client.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, full_name, email, phone, role, status`,
        [
          full_name.trim(),
          email.toLowerCase().trim(),
          phone || null,
          hash,
          role || 'student',
        ]
      );
      const user = userResult.rows[0];

      // Данные студента
      if (role === 'student') {
        await client.query(
          `INSERT INTO student_data (user_id, group_id, course_id)
           VALUES ($1, $2, $3)`,
          [user.id, group_id || null, course_id || null]
        );
      }

      // Дисциплина преподавателя
      if (role === 'teacher' && discipline_ids?.length) {
        for (const discId of discipline_ids) {
          await client.query(
            `INSERT INTO teacher_disciplines (teacher_id, discipline_id)
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [user.id, discId]
          );
        }
      }

      await client.query('COMMIT');
      return user;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async update(id, { full_name, email, phone, password, role,
    status, group_id, course_id, discipline_ids }) {
    const client = await getClient();
    try {
      await client.query('BEGIN');

      // Проверяем email уникальность
      if (email) {
        const exists = await client.query(
          'SELECT id FROM users WHERE email = $1 AND id != $2',
          [email.toLowerCase().trim(), id]
        );
        if (exists.rows.length) throw new Error('Этот email уже используется');
      }

      // Обновляем пользователя
      const fields = [];
      const values = [];
      let idx = 1;

      if (full_name !== undefined) { fields.push(`full_name = $${idx++}`); values.push(full_name.trim()); }
      if (email !== undefined) { fields.push(`email = $${idx++}`); values.push(email.toLowerCase().trim()); }
      if (phone !== undefined) { fields.push(`phone = $${idx++}`); values.push(phone || null); }
      if (role !== undefined) { fields.push(`role = $${idx++}`); values.push(role); }
      if (status !== undefined) { fields.push(`status = $${idx++}`); values.push(status); }

      if (password) {
        if (password.length < 8) throw new Error('Пароль должен содержать не менее 8 символов');
        const hash = await bcrypt.hash(password, 12);
        fields.push(`password_hash = $${idx++}`);
        values.push(hash);
      }

      if (fields.length) {
        values.push(id);
        await client.query(
          `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}`,
          values
        );
      }

      // Обновляем student_data
      const currentRole = role || (await client.query('SELECT role FROM users WHERE id = $1', [id])).rows[0]?.role;

      if (currentRole === 'student') {
        const sd = await client.query('SELECT id FROM student_data WHERE user_id = $1', [id]);
        if (sd.rows.length) {
          await client.query(
            `UPDATE student_data SET group_id = $1, course_id = $2 WHERE user_id = $3`,
            [group_id || null, course_id || null, id]
          );
        } else {
          await client.query(
            `INSERT INTO student_data (user_id, group_id, course_id) VALUES ($1, $2, $3)`,
            [id, group_id || null, course_id || null]
          );
        }
      }

      // Обновляем дисциплину преподавателя
      if (currentRole === 'teacher' && discipline_ids !== undefined) {
        await client.query(
          'DELETE FROM teacher_disciplines WHERE teacher_id = $1', [id]
        );
        for (const discId of discipline_ids) {
          await client.query(
            `INSERT INTO teacher_disciplines (teacher_id, discipline_id)
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [id, discId]
          );
        }
      }

      await client.query('COMMIT');
      return await this.getById(id);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async delete(id) {
    await query('DELETE FROM users WHERE id = $1', [id]);
  }
}

module.exports = new UserService();