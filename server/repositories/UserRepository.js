const { query } = require('../config/db');

class UserRepository {
  async findByEmail(email) {
    const result = await query(
      `SELECT u.*, sd.group_id, sd.course_id,
              g.name   AS group_name,
              c.number AS course_number
       FROM users u
       LEFT JOIN student_data sd ON sd.user_id = u.id
       LEFT JOIN groups        g  ON g.id = sd.group_id
       LEFT JOIN courses       c  ON c.id = sd.course_id
       WHERE u.email = $1`,
      [email]
    );
    return result.rows[0] || null;
  }

  async findById(id) {
    const result = await query(
      `SELECT u.*, sd.group_id, sd.course_id,
              g.name   AS group_name,
              c.number AS course_number
       FROM users u
       LEFT JOIN student_data sd ON sd.user_id = u.id
       LEFT JOIN groups        g  ON g.id = sd.group_id
       LEFT JOIN courses       c  ON c.id = sd.course_id
       WHERE u.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  async emailExists(email, excludeId = null) {
    const result = excludeId
      ? await query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, excludeId])
      : await query('SELECT id FROM users WHERE email = $1', [email]);
    return result.rows.length > 0;
  }
}

module.exports = new UserRepository();