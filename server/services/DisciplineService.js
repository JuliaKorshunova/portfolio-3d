const DisciplineRepository = require('../repositories/DisciplineRepository');

class DisciplineService {
  async getAll(user) {
    if (user.role === 'teacher') {
      return DisciplineRepository.findByTeacherId(user.id);
    }
    return DisciplineRepository.findAll();
  }

  async getTeacher(disciplineId) {
    const disc = await DisciplineRepository.findById(disciplineId);
    if (!disc) throw new Error('Дисциплина не найдена');
    return { id: disc.teacher_id, full_name: disc.teacher_name };
  }
}

module.exports = new DisciplineService();