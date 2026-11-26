const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { query, getClient } = require('../config/db');
const { sendPasswordReset } = require('../config/mailer');

class PasswordResetService {

  async requestReset(email) {
    const result = await query(
      'SELECT id, email, full_name FROM users WHERE LOWER(email) = LOWER($1)',
      [email.trim()]
    );
    if (!result.rows.length) {
      throw new Error('Такого пользователя не существует');
    }

    const user = result.rows[0];
    const token = crypto.randomBytes(32).toString('hex');
    
    // Время истечения: 1 час от текущего момента в UTC
    const expiresAt = new Date();
    expiresAt.setUTCHours(expiresAt.getUTCHours() + 1);

    // Удаляем старые неиспользованные токены для этого пользователя
    await query(
      'DELETE FROM password_reset_tokens WHERE user_id = $1 AND used = FALSE',
      [user.id]
    );

    // Сохраняем новый токен
    await query(
      `INSERT INTO password_reset_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, token, expiresAt]
    );

    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
    console.log('Reset URL:', resetUrl);
    console.log('Token expires at (UTC):', expiresAt.toISOString());

    await sendPasswordReset(user.email, token, user.full_name);

    return user.email;
  }

  async validateToken(token) {
    if (!token) throw new Error('Токен не передан');

    const result = await query(
      `SELECT prt.*, u.email, u.full_name
       FROM password_reset_tokens prt
       JOIN users u ON u.id = prt.user_id
       WHERE prt.token = $1`,
      [token]
    );

    if (!result.rows.length) {
      throw new Error('Ссылка недействительна или истекла');
    }

    const row = result.rows[0];

    if (row.used) {
      throw new Error('Ссылка уже была использована');
    }

    // Сравниваем время в UTC
    const now = new Date();
    const expiresAt = new Date(row.expires_at);
    
    console.log('Current time (UTC):', now.toISOString());
    console.log('Expires at (UTC):', expiresAt.toISOString());
    
    if (expiresAt < now) {
      throw new Error('Ссылка истекла. Запросите новую');
    }

    return row;
  }

  async resetPassword(token, newPassword) {
    if (!newPassword || newPassword.length < 8) {
      throw new Error('Пароль должен содержать не менее 8 символов');
    }

    const client = await getClient();
    try {
      await client.query('BEGIN');

      const tokenData = await this.validateToken(token);
      const hash = await bcrypt.hash(newPassword, 12);

      await client.query(
        'UPDATE users SET password_hash = $1 WHERE id = $2',
        [hash, tokenData.user_id]
      );

      await client.query(
        'UPDATE password_reset_tokens SET used = TRUE WHERE token = $1',
        [token]
      );

      await client.query('COMMIT');
      console.log('Password reset successful for user:', tokenData.email);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = new PasswordResetService();