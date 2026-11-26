require('dotenv').config();
const { Pool }   = require('pg');
const bcrypt     = require('bcryptjs');

const pool = new Pool({
  host:     process.env.DB_HOST,
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function seed() {
  console.log('Seeding database...');

  try {
    // Хэши паролей
    const adminHash    = await bcrypt.hash('Admin123456',    12);
    const teacherHash  = await bcrypt.hash('Teacher123456',  12);
    const studentHash  = await bcrypt.hash('Student123456',  12);

    // Администратор
    await pool.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'admin')
       ON CONFLICT (email) DO NOTHING`,
      ['Администратор', 'admin@example.com', '+7 (999) 999-99-99', adminHash]
    );

    // Преподаватели
    await pool.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'teacher')
       ON CONFLICT (email) DO NOTHING`,
      ['Соснина Ольга Анатольевна', 'sosnina@example.com', '+7 (123) 456-78-90', teacherHash]
    );
    await pool.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'teacher')
       ON CONFLICT (email) DO NOTHING`,
      ['Малаканова Марина Александровна', 'malakanova@example.com', '+7 (234) 567-89-01', teacherHash]
    );

    // Студент
    const studentRes = await pool.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'student')
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id`,
      ['Коршунова Юлия Павловна', 'juliakorshunova00@yandex.ru', '+7 (456) 789-01-23', studentHash]
    );

    const studentId = studentRes.rows[0]?.id;

    // Привязка студента к группе и курсу
    if (studentId) {
      const groupRes  = await pool.query(`SELECT id FROM groups  WHERE name = '22-ИТД-2'`);
      const courseRes = await pool.query(`SELECT id FROM courses WHERE number = 4`);

      if (groupRes.rows[0] && courseRes.rows[0]) {
        await pool.query(
          `INSERT INTO student_data (user_id, group_id, course_id)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id) DO UPDATE
             SET group_id = EXCLUDED.group_id, course_id = EXCLUDED.course_id`,
          [studentId, groupRes.rows[0].id, courseRes.rows[0].id]
        );
      }
    }

    console.log('Users created');

    // Привязка дисциплин к преподавателям
    const sosnina    = await pool.query(`SELECT id FROM users WHERE email = 'sosnina@example.com'`);
    const malakanova = await pool.query(`SELECT id FROM users WHERE email = 'malakanova@example.com'`);
    const disc1      = await pool.query(`SELECT id FROM disciplines WHERE name = 'Визуализация объектов'`);
    const disc2      = await pool.query(`SELECT id FROM disciplines WHERE name = 'Моделирование архитектурных объектов'`);
    const disc3      = await pool.query(`SELECT id FROM disciplines WHERE name = 'Графические информационные технологии'`);

    const assignments = [
      [sosnina.rows[0]?.id,    disc1.rows[0]?.id],
      [sosnina.rows[0]?.id,    disc2.rows[0]?.id],
      [malakanova.rows[0]?.id, disc3.rows[0]?.id],
    ];

    for (const [teacherId, discId] of assignments) {
      if (teacherId && discId) {
        await pool.query(
          `INSERT INTO teacher_disciplines (teacher_id, discipline_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [teacherId, discId]
        );
      }
    }

    console.log('Teacher disciplines assigned');

    // Привязка группы к дисциплинам
    const groupRes = await pool.query(`SELECT id FROM groups WHERE name = '22-ИТД-2'`);
    const groupId  = groupRes.rows[0]?.id;
    const allDiscs = await pool.query(`SELECT id FROM disciplines`);

    if (groupId) {
      for (const d of allDiscs.rows) {
        await pool.query(
          `INSERT INTO group_disciplines (group_id, discipline_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [groupId, d.id]
        );
      }
      console.log('Group disciplines assigned');
    }

    console.log('Seed completed!');
    console.log('');
    console.log('Тестовые аккаунты:');
    console.log('  Администратор: admin@example.com      / Admin123456');
    console.log('  Преподаватель: sosnina@example.com    / Teacher123456');
    console.log('  Преподаватель: malakanova@example.com / Teacher123456');
    console.log('  Студент:       juliakorshunova00@yandex.ru / Student123456');

  } catch (err) {
    console.error('Seed error:', err.message);
  } finally {
    await pool.end();
  }
}

seed();