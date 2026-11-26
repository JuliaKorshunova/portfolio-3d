import { api } from '../utils/api';

export const disciplineService = {
  getAll: () => api.get('/disciplines'),

  getTeacher: (disciplineId) =>
    api.get(`/disciplines/${disciplineId}/teacher`),

  getTeachers: (disciplineId) =>
    api.get(`/disciplines/${disciplineId}/teachers`),
};
