const DisciplineRepository = require('../repositories/DisciplineRepository');

class DisciplineController {
  async getAll(req, res) {
    try {
      const disciplines = await DisciplineRepository.findAll();
      res.json(disciplines);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getTeacher(req, res) {
    try {
      const teacher = await DisciplineRepository.getTeacher(req.params.id);
      res.json(teacher);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = new DisciplineController();