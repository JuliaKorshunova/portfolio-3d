const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserRepository = require('../repositories/UserRepository');
const DisciplineRepository = require('../repositories/DisciplineRepository');
const { query, getClient } = require('../config/db');

class AuthService {
    generateToken(userId) {
        return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '12h' });
    }

    buildUserDto(user, disciplines = []) {
        return {
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            phone: user.phone || null,
            role: user.role,
            status: user.status,
            group_id: user.group_id || null,
            group_name: user.group_name || null,
            course_id: user.course_id || null,
            course_number: user.course_number || null,
            disciplines,
        };
    }

    async login(email, password) {
        const user = await UserRepository.findByEmail(email.toLowerCase().trim());
        if (!user) throw new Error('Неверный адрес электронной почты или пароль');
        if (user.status === 'blocked') throw new Error('Учетная запись заблокирована. Обратитесь к администратору');
        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) throw new Error('Неверный адрес электронной почты или пароль');
        const token = this.generateToken(user.id);
        let disciplines = await this.getUserDisciplines(user);
        return { token, user: this.buildUserDto(user, disciplines) };
    }

    async getMe(userId) {
        const user = await UserRepository.findById(userId);
        if (!user) throw new Error('Пользователь не найден');
        const disciplines = await this.getUserDisciplines(user);
        return this.buildUserDto(user, disciplines);
    }

    async getUserDisciplines(user) {
        if (user.role === 'teacher') {
            const allDisciplines = await DisciplineRepository.findAll();
            return allDisciplines.map(d => ({
                ...d,
                readonly: true,
            }));
        } 
        
        if (user.role === 'student') {
            let disciplines = [];
            
            // 1. Дисциплины из LTI (student_disciplines)
            const ltiDisciplines = await DisciplineRepository.findByStudentId(user.id);
            
            // 2. Дисциплины из группы (group_disciplines) - ЕСЛИ ЕСТЬ ГРУППА
            let groupDisciplines = [];
            if (user.group_id) {
                groupDisciplines = await DisciplineRepository.findByGroupId(user.group_id);
                console.log('Group disciplines found:', groupDisciplines.map(d => d.name).join(', '));
            }
            
            // 3. Объединяем оба списка
            disciplines = [...ltiDisciplines, ...groupDisciplines];
            
            // 4. Убираем дубликаты по id
            const unique = [];
            const seen = new Set();
            for (const d of disciplines) {
                if (!seen.has(d.id)) {
                    seen.add(d.id);
                    unique.push(d);
                }
            }
            
            console.log('Final student disciplines:', unique.map(d => d.name).join(', '));
            return unique;
        }
        
        return [];
    }

    async updateProfile(userId, { full_name, email, phone }) {
        const client = await getClient();
        try {
            await client.query('BEGIN');

            if (email) {
                const exists = await client.query(
                    'SELECT id FROM users WHERE email = $1 AND id != $2',
                    [email.toLowerCase().trim(), userId]
                );
                if (exists.rows.length) throw new Error('Этот email уже используется');
            }

            const fields = [];
            const values = [];
            let idx = 1;

            if (full_name !== undefined) { fields.push(`full_name = $${idx++}`); values.push(full_name.trim()); }
            if (email !== undefined) { fields.push(`email = $${idx++}`); values.push(email.toLowerCase().trim()); }
            if (phone !== undefined) { fields.push(`phone = $${idx++}`); values.push(phone || null); }

            if (fields.length) {
                values.push(userId);
                await client.query(
                    `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}`,
                    values
                );
            }

            await client.query('COMMIT');
            return await this.getMe(userId);
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }
}

module.exports = new AuthService();