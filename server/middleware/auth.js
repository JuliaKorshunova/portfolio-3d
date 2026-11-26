const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Токен не предоставлен' });
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id };

    // Подгружаем роль пользователя для authorize
    const { query } = require('../config/db');
    query(
      `SELECT u.id, u.role, u.status, sd.group_id
       FROM users u
       LEFT JOIN student_data sd ON sd.user_id = u.id
       WHERE u.id = $1`,
      [payload.id]
    ).then(result => {
      if (!result.rows.length) {
        return res.status(401).json({ error: 'Пользователь не найден' });
      }
      const user = result.rows[0];
      if (user.status === 'blocked') {
        return res.status(403).json({ error: 'Аккаунт заблокирован' });
      }
      req.user = {
        id:       user.id,
        role:     user.role,
        group_id: user.group_id,
      };
      next();
    }).catch(err => {
      res.status(500).json({ error: err.message });
    });
  } catch (err) {
    res.status(401).json({ error: 'Недействительный токен' });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Нет доступа' });
    }
    next();
  };
}

module.exports = { authenticate, authorize };