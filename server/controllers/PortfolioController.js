const PortfolioService = require('../services/PortfolioService');

class PortfolioController {
  async getMy(req, res) {
    try {
      const data = await PortfolioService.getMy(
        req.user.id,
        { discipline_id: req.query.discipline_id }
      );
      res.json(data);
    } catch (err) {
      console.error('getMy error:', err.message);
      res.status(500).json({ error: err.message });
    }
  }

  async getCatalog(req, res) {
    try {
      const data = await PortfolioService.getCatalog(req.user, req.query);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getStudents(req, res) {
    try {
      const data = await PortfolioService.getStudents(req.user, req.query);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getById(req, res) {
    try {
      const data = await PortfolioService.getById(req.params.id);
      if (!data) return res.status(404).json({ error: 'Портфолио не найдено' });
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async create(req, res) {
    try {
      const data = await PortfolioService.create(req.user.id, req.files, req.body);
      res.status(201).json(data);
    } catch (err) {
      console.error('create error:', err.message);
      res.status(400).json({ error: err.message });
    }
  }

  async update(req, res) {
    try {
      const data = await PortfolioService.update(
        req.params.id, req.user.id, req.files, req.body
      );
      res.json(data);
    } catch (err) {
      console.error('update error:', err.message);
      res.status(400).json({ error: err.message });
    }
  }

  async delete(req, res) {
    try {
      await PortfolioService.delete(req.params.id, req.user.id);
      res.json({ message: 'Портфолио удалено' });
    } catch (err) {
      console.error('delete error:', err.message);
      res.status(400).json({ error: err.message });
    }
  }

  async deleteFile(req, res) {
    try {
      await PortfolioService.deleteFile(
        req.params.id, req.params.fileId, req.user.id
      );
      res.json({ message: 'Файл удалён' });
    } catch (err) {
      console.error('deleteFile error:', err.message);
      res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new PortfolioController();