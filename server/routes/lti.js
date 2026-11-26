const express = require('express');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const router = express.Router();

const LTI_KEY = 'portfolio_key_2026';

const groupMapping = {
    'ВО(в)': ['22-ИТД-1', '22-ИТД-2'],
    'ОАв': ['22-ИТД-1', '22-ИТД-2'],
    'МодАрхОб': ['23-ИТД-1', '23-ИТД-2'],
    'ГИТ': ['25-ИСТ-4-1', '25-ИСТ-4-2'],
};

// Функция для определения курса по названию группы
function getCourseNumberFromGroup(groupName) {
    if (!groupName) return null;
    
    // Проверяем начало названия группы
    if (groupName.startsWith('25-') || groupName.startsWith('М25-')) {
        return 1;
    }
    if (groupName.startsWith('24-') || groupName.startsWith('М24-')) {
        return 2;
    }
    if (groupName.startsWith('23-')) {
        return 3;
    }
    if (groupName.startsWith('22-')) {
        return 4;
    }
    
    return null;
}

router.post('/launch', express.urlencoded({ extended: true }), async (req, res) => {
  try {
    const oauthKey = req.body.oauth_consumer_key;
    if (oauthKey !== LTI_KEY) {
      return res.status(401).send('Неверный LTI-запрос');
    }

    const email = req.body.lis_person_contact_email_primary;
    const fullName = req.body.lis_person_name_full;
    const ltiRole = req.body.roles || '';
    const contextTitle = req.body.context_title;
    
    let groupName = req.body.custom_group ||
                   req.body.context_label ||
                   req.body.custom_context_group ||
                   null;
    
    const courseNumber = req.body.custom_course ||
                        req.body.context_id ||
                        null;

    if (!email) return res.status(400).send('Email не передан из Moodle');

    const role = ltiRole.toLowerCase().includes('instructor') ? 'teacher' : 'student';
    
    console.log('=== LTI LAUNCH ===');
    console.log('Email:', email);
    console.log('Full name:', fullName);
    console.log('Role:', role);
    console.log('Discipline (context_title):', contextTitle);
    console.log('Group (context_label):', req.body.context_label);
    console.log('Course (context_id):', req.body.context_id);
    console.log('==================');

    let result = await query('SELECT * FROM users WHERE email = $1', [email]);
    let user = result.rows[0];

    if (!user) {
      const bcrypt = require('bcryptjs');
      const crypto = require('crypto');
      const hash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
      const insert = await query(
        `INSERT INTO users (full_name, email, password_hash, role)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [fullName, email, hash, role]
      );
      user = insert.rows[0];
      console.log('Created new user:', email, 'role:', role);
    }

    if (role === 'student') {
        await query(
          `INSERT INTO student_data (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
          [user.id]
        );
        
        // Маппинг группы
        let actualGroupName = null;
        if (groupName && groupMapping[groupName]) {
            const targetGroups = groupMapping[groupName];
            if (Array.isArray(targetGroups)) {
                // Берем первую группу из массива для определения курса
                actualGroupName = targetGroups[0];
                for (const targetGroup of targetGroups) {
                    console.log('Group mapping applied:', groupName, '->', targetGroup);
                    
                    let groupResult = await query(
                        'SELECT id FROM groups WHERE name = $1', [targetGroup]
                    );
                    let group = groupResult.rows[0];
                    
                    if (!group) {
                        const newGroup = await query(
                            'INSERT INTO groups (name) VALUES ($1) RETURNING id',
                            [targetGroup]
                        );
                        group = newGroup.rows[0];
                        console.log('Created new group:', targetGroup, 'ID:', group.id);
                    }
                    
                    if (group) {
                        await query(
                            `UPDATE student_data SET group_id = $1 WHERE user_id = $2`,
                            [group.id, user.id]
                        );
                        console.log('Student', email, 'assigned to group:', targetGroup, 'ID:', group.id);
                    }
                }
            }
        } else if (groupName) {
            console.log('No mapping found for group:', groupName);
        }

        // Определяем курс по названию группы
        let finalCourseNumber = null;
        if (actualGroupName) {
            finalCourseNumber = getCourseNumberFromGroup(actualGroupName);
            console.log('Course determined from group:', actualGroupName, '-> course:', finalCourseNumber);
        } else if (courseNumber) {
            finalCourseNumber = parseInt(courseNumber);
            console.log('Using course from LTI:', finalCourseNumber);
        }

        // Привязываем курс
        if (finalCourseNumber) {
            console.log('Looking for course:', finalCourseNumber);
            let course = null;
            
            let courseResult = await query(
                'SELECT id FROM courses WHERE number = $1', [String(finalCourseNumber)]
            );
            course = courseResult.rows[0];
            
            if (!course) {
                console.log('Course not found, creating new course:', finalCourseNumber);
                const newCourse = await query(
                    'INSERT INTO courses (number) VALUES ($1) RETURNING id',
                    [String(finalCourseNumber)]
                );
                course = newCourse.rows[0];
                console.log('Created new course:', finalCourseNumber, 'ID:', course.id);
            }
            
            if (course) {
                await query(
                    `UPDATE student_data SET course_id = $1 WHERE user_id = $2`,
                    [course.id, user.id]
                );
                console.log('Student', email, 'assigned to course:', finalCourseNumber, 'ID:', course.id);
            }
        }

        // Привязываем дисциплину
        if (contextTitle) {
            const discResult = await query(
                'SELECT id FROM disciplines WHERE name = $1', [contextTitle]
            );
            const discipline = discResult.rows[0];

            if (discipline) {
                await query(
                    `INSERT INTO student_disciplines (student_id, discipline_id)
                     VALUES ($1, $2) ON CONFLICT (student_id, discipline_id) DO NOTHING`,
                    [user.id, discipline.id]
                );
                console.log('Student', email, 'linked to discipline:', contextTitle, 'ID:', discipline.id);
            } else {
                console.log('Discipline not found in DB:', contextTitle);
            }
        }
    }

    if (role === 'teacher') {
      console.log('Teacher', email, 'logged in via LTI');
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '12h' });
    const redirectUrl = process.env.CLIENT_URL + '/lti-login?token=' + token + '&role=' + role;
    console.log('Redirecting to:', redirectUrl);
    res.redirect(redirectUrl);

  } catch (err) {
    console.error('LTI launch error:', err);
    res.status(500).send('Ошибка сервера: ' + err.message);
  }
});

module.exports = router;