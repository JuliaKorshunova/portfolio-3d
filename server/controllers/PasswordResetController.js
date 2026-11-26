const PasswordResetService = require('../services/PasswordResetService');

class PasswordResetController {
  async request(req, res) {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ error: 'Email обязателен' });
      const sentTo = await PasswordResetService.requestReset(email);
      res.json({ message: 'Письмо отправлено', email: sentTo });
    } catch (err) {
      console.error('Forgot password error:', err.message);
      res.status(400).json({ error: err.message });
    }
  }

  async validate(req, res) {
    try {
      const { token } = req.query;
      console.log('Validate token request, token:', token?.substring(0, 20));
      if (!token) return res.status(400).json({ error: 'Токен обязателен' });
      const data = await PasswordResetService.validateToken(token);
      res.json({ valid: true, email: data.email });
    } catch (err) {
      console.error('Validate token error:', err.message);
      res.status(400).json({ error: err.message });
    }
  }

  async reset(req, res) {
    try {
      const { token, password } = req.body;
      if (!token || !password) {
        return res.status(400).json({ error: 'Токен и пароль обязательны' });
      }
      await PasswordResetService.resetPassword(token, password);
      res.json({ message: 'Пароль успешно изменён' });
    } catch (err) {
      console.error('Reset password error:', err.message);
      res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new PasswordResetController();