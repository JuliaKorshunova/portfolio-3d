const UserService = require('../services/UserService');

class UserController {
  async getAll(req, res) {
    try {
      const users = await UserService.getAll(req.query);
      res.json(users);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getMeta(req, res) {
    try {
      const meta = await UserService.getMeta();
      res.json(meta);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getById(req, res) {
    try {
      const user = await UserService.getById(req.params.id);
      if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
      res.json(user);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async create(req, res) {
    try {
      const user = await UserService.create(req.body);
      res.status(201).json(user);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async update(req, res) {
    try {
      const user = await UserService.update(req.params.id, req.body);
      res.json(user);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async delete(req, res) {
    try {
      await UserService.delete(req.params.id);
      res.json({ message: 'Пользователь удалён' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = new UserController();