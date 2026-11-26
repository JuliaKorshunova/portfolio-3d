import { api } from '../utils/api';

export const groupService = {
  getAll: () => api.get('/groups'),

  getDisciplines: (groupId) =>
    api.get(`/groups/${groupId}/disciplines`),

  addDiscipline: (groupId, disciplineId) =>
    api.post(`/groups/${groupId}/disciplines`, { discipline_id: disciplineId }),

  removeDiscipline: (groupId, disciplineId) =>
    api.delete(`/groups/${groupId}/disciplines/${disciplineId}`),
};
