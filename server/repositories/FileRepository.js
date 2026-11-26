// server/repositories/FileRepository.js
const { query } = require('../config/db');

class FileRepository {
  async create(client, { portfolio_id, file_type, file_path, original_name, file_size }) {
    const result = await client.query(
      `INSERT INTO files (portfolio_id, file_type, file_path, original_name, file_size)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [portfolio_id, file_type, file_path, original_name, file_size ?? null]
    );
    return result.rows[0];
  }

  async findById(id) {
    const result = await query('SELECT * FROM files WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  async delete(id) {
    await query('DELETE FROM files WHERE id = $1', [id]);
  }
}

module.exports = new FileRepository();