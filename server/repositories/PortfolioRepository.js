const { query } = require('../config/db');

class PortfolioRepository {

  async findByStudent(studentId, { discipline_id } = {}) {
    let where    = 'WHERE p.student_id = $1';
    const params = [studentId];

    if (discipline_id) {
      where += ` AND p.discipline_id = $2`;
      params.push(Number(discipline_id));
    }

    const result = await query(
      `SELECT
         p.id, p.title, p.description,
         p.model_path, p.model_filename,
         p.preview_path,
         p.created_at, p.updated_at,
         p.discipline_id,
         d.name AS discipline_name
       FROM portfolios p
       LEFT JOIN disciplines d ON d.id = p.discipline_id
       ${where}
       ORDER BY p.created_at DESC`,
      params
    );
    return result.rows;
  }

  async findCatalog({ teacherId, discipline_id, group_id, course_id, search, student_id } = {}) {
    let where    = 'WHERE 1=1';
    const params = [];
    let idx      = 1;

    // ⚠️ ИЗМЕНЕНО: для преподавателей убираем фильтрацию по teacher_disciplines
    // Теперь преподаватель видит ВСЕ портфолио по выбранной дисциплине
    // if (teacherId) {
    //   where += ` AND p.discipline_id IN (
    //     SELECT td.discipline_id FROM teacher_disciplines td WHERE td.teacher_id = $${idx++}
    //   )`;
    //   params.push(teacherId);
    // }
    
    // Оставляем только фильтр по дисциплине (если передан)
    if (discipline_id) { 
      where += ` AND p.discipline_id = $${idx++}`; 
      params.push(Number(discipline_id));
    }
    if (student_id)    { where += ` AND p.student_id = $${idx++}`;    params.push(student_id); }
    if (group_id)      { where += ` AND sd.group_id = $${idx++}`;     params.push(group_id); }
    if (course_id)     { where += ` AND sd.course_id = $${idx++}`;    params.push(course_id); }
    if (search)        { where += ` AND u.full_name ILIKE $${idx++}`; params.push(`%${search}%`); }

    const result = await query(
      `SELECT
         p.id, p.title, p.model_path, p.preview_path, p.created_at,
         u.id        AS student_id,
         u.full_name AS student_name,
         g.name      AS group_name,
         c.number    AS course_number,
         d.name      AS discipline_name,
         (
           SELECT STRING_AGG(u2.full_name, ', ' ORDER BY u2.full_name)
           FROM teacher_disciplines td2
           JOIN users u2 ON u2.id = td2.teacher_id
           WHERE td2.discipline_id = p.discipline_id
         ) AS teacher_names
       FROM portfolios p
       JOIN  users        u  ON u.id  = p.student_id
       LEFT JOIN student_data sd ON sd.user_id = u.id
       LEFT JOIN groups       g  ON g.id  = sd.group_id
       LEFT JOIN courses      c  ON c.id  = sd.course_id
       LEFT JOIN disciplines  d  ON d.id  = p.discipline_id
       ${where}
       ORDER BY p.created_at DESC`,
      params
    );
    return result.rows;
  }

  async findStudents({ teacherId, discipline_id, group_id, course_id, search } = {}) {
    let where    = 'WHERE 1=1';
    const params = [];
    let idx      = 1;

    // ⚠️ ИЗМЕНЕНО: для преподавателей убираем фильтрацию по teacher_disciplines
    // if (teacherId) {
    //   where += ` AND p.discipline_id IN (
    //     SELECT td.discipline_id FROM teacher_disciplines td WHERE td.teacher_id = $${idx++}
    //   )`;
    //   params.push(teacherId);
    // }
    
    // Оставляем только фильтр по дисциплине (если передан)
    if (discipline_id) { 
      where += ` AND p.discipline_id = $${idx++}`; 
      params.push(Number(discipline_id));
    }
    if (group_id)      { where += ` AND sd.group_id = $${idx++}`;     params.push(group_id); }
    if (course_id)     { where += ` AND sd.course_id = $${idx++}`;    params.push(course_id); }
    if (search)        { where += ` AND u.full_name ILIKE $${idx++}`; params.push(`%${search}%`); }

    const result = await query(
      `SELECT DISTINCT ON (u.id)
              u.id        AS student_id,
              u.full_name AS student_name,
              g.name      AS group_name,
              c.number    AS course_number,
              (
                SELECT p2.preview_path
                FROM portfolios p2
                WHERE p2.student_id = u.id
                AND p2.preview_path IS NOT NULL
                LIMIT 1
              ) AS preview_path,
              COUNT(p.id) OVER (PARTITION BY u.id) AS portfolio_count
       FROM portfolios p
       JOIN  users        u  ON u.id  = p.student_id
       LEFT JOIN student_data sd ON sd.user_id = u.id
       LEFT JOIN groups       g  ON g.id  = sd.group_id
       LEFT JOIN courses      c  ON c.id  = sd.course_id
       ${where}
       ORDER BY u.id, u.full_name`,
      params
    );
    return result.rows;
  }

  async findById(id) {
    const portfolioResult = await query(
      `SELECT
         p.id, p.title, p.description,
         p.model_path, p.model_filename, p.model_size, p.preview_path,
         p.created_at, p.updated_at,
         p.student_id, p.discipline_id,
         u.full_name  AS student_name,
         g.name       AS group_name,
         c.number     AS course_number,
         d.name       AS discipline_name,
         (
           SELECT STRING_AGG(u2.full_name, ', ' ORDER BY u2.full_name)
           FROM teacher_disciplines td2
           JOIN users u2 ON u2.id = td2.teacher_id
           WHERE td2.discipline_id = p.discipline_id
         ) AS teacher_names
       FROM portfolios p
       JOIN  users        u  ON u.id  = p.student_id
       LEFT JOIN student_data sd ON sd.user_id = u.id
       LEFT JOIN groups       g  ON g.id  = sd.group_id
       LEFT JOIN courses      c  ON c.id  = sd.course_id
       LEFT JOIN disciplines  d  ON d.id  = p.discipline_id
       WHERE p.id = $1`,
      [id]
    );

    if (!portfolioResult.rows.length) return null;

    const portfolio = portfolioResult.rows[0];

    const filesResult = await query(
      `SELECT id, file_type, file_path, original_name, file_size, uploaded_at
       FROM files
       WHERE portfolio_id = $1
       ORDER BY uploaded_at ASC`,
      [id]
    );

    portfolio.files = filesResult.rows;
    return portfolio;
  }

  async create(client, { student_id, title, description, discipline_id }) {
    const result = await client.query(
      `INSERT INTO portfolios (student_id, title, description, discipline_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [student_id, title, description || null, discipline_id || null]
    );
    return result.rows[0];
  }

  async update(client, id, fields) {
    const keys   = Object.keys(fields);
    const values = Object.values(fields);
    const sets   = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
    await client.query(
      `UPDATE portfolios SET ${sets}, updated_at = NOW() WHERE id = $1`,
      [id, ...values]
    );
  }

  async updateModel(client, portfolioId, { model_filename, model_path, model_size }) {
    await client.query(
      `UPDATE portfolios
       SET model_path = $2, model_filename = $3, model_size = $4, updated_at = NOW()
       WHERE id = $1`,
      [portfolioId, model_path, model_filename, model_size ?? null]
    );
  }

  async updatePreviewPath(portfolioId, previewPath) {
    await query(
      `UPDATE portfolios SET preview_path = $1, updated_at = NOW() WHERE id = $2`,
      [previewPath, portfolioId]
    );
  }

  async delete(id) {
    await query('DELETE FROM portfolios WHERE id = $1', [id]);
  }
}

module.exports = new PortfolioRepository();