const { query } = require('../config/db');

class DisciplineRepository {
    // ОСНОВНОЙ метод findAll - возвращает все дисциплины с преподавателями
    async findAll() {
        const result = await query(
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
        );
        return result.rows;
    }

    // Для совместимости со старым кодом (если нужен teacher_name и group_name)
    async findAllWithDetails() {
        const result = await query(
            `SELECT d.*, 
                u.full_name as teacher_name,
                g.name as group_name
            FROM disciplines d
            LEFT JOIN users u ON d.teacher_id = u.id
            LEFT JOIN groups g ON d.group_id = g.id
            ORDER BY d.name`
        );
        return result.rows;
    }

    async findByTeacherId(teacherId) {
        const result = await query(
            `SELECT d.id, d.name
            FROM disciplines d
            JOIN teacher_disciplines td ON td.discipline_id = d.id
            WHERE td.teacher_id = $1
            ORDER BY d.name`,
            [teacherId]
        );
        return result.rows;
    }

    async findByGroupId(groupId) {
        const result = await query(
            `SELECT DISTINCT d.id, d.name
            FROM disciplines d
            JOIN group_disciplines gd ON gd.discipline_id = d.id
            WHERE gd.group_id = $1
            ORDER BY d.name`,
            [groupId]
        );
        return result.rows;
    }

    async findByStudentId(studentId) {
        const result = await query(
            `SELECT DISTINCT d.id, d.name
            FROM disciplines d
            JOIN student_disciplines sd ON sd.discipline_id = d.id
            WHERE sd.student_id = $1
            ORDER BY d.name`,
            [studentId]
        );
        return result.rows;
    }

    async getTeachersByDiscipline(disciplineId) {
        const result = await query(
            `SELECT u.id, u.full_name
            FROM users u
            JOIN teacher_disciplines td ON td.teacher_id = u.id
            WHERE td.discipline_id = $1
            ORDER BY u.full_name`,
            [disciplineId]
        );
        return result.rows;
    }

    async addTeacher(disciplineId, teacherId) {
        await query(
            `INSERT INTO teacher_disciplines (teacher_id, discipline_id)
            VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [teacherId, disciplineId]
        );
    }

    async removeTeacher(disciplineId, teacherId) {
        await query(
            `DELETE FROM teacher_disciplines
            WHERE teacher_id = $1 AND discipline_id = $2`,
            [teacherId, disciplineId]
        );
    }

    async setTeachersForTeacher(teacherId, disciplineIds) {
        const client = await require('../config/db').getClient();
        try {
            await client.query('BEGIN');
            await client.query(
                'DELETE FROM teacher_disciplines WHERE teacher_id = $1',
                [teacherId]
            );
            for (const discId of disciplineIds) {
                await client.query(
                    `INSERT INTO teacher_disciplines (teacher_id, discipline_id)
                    VALUES ($1, $2) ON CONFLICT DO NOTHING`,
                    [teacherId, discId]
                );
            }
            await client.query('COMMIT');
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }
}

module.exports = new DisciplineRepository();