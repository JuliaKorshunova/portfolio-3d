const { query } = require('../config/db');

class StudentDataRepository {
  async findByUserId(userId) {
    const result = await query(
      'SELECT * FROM student_data WHERE user_id = $1',
      [userId]
    );
    return result.rows[0] || null;
  }

  async upsert(client, userId, { group_id, course_id }) {
    const existing = await client.query(
      'SELECT id FROM student_data WHERE user_id = $1',
      [userId]
    );
    if (existing.rows.length) {
      await client.query(
        `UPDATE student_data SET group_id = $1, course_id = $2 WHERE user_id = $3`,
        [group_id || null, course_id || null, userId]
      );
    } else {
      await client.query(
        `INSERT INTO student_data (user_id, group_id, course_id) VALUES ($1, $2, $3)`,
        [userId, group_id || null, course_id || null]
      );
    }
  }
}

module.exports = new StudentDataRepository();