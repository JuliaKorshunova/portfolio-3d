import { api } from '../utils/api';

export const userService = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v != null))
    ).toString();
    return api.get(`/users${qs ? '?' + qs : ''}`);
  },

  getMeta: () => api.get('/users/meta'),

  getById: (id) => api.get(`/users/${id}`),

  getDisciplines: (userId) => api.get(`/users/${userId}/disciplines`),

  create: (data) => api.post('/users', data),

  update: (id, data) => api.put(`/users/${id}`, data),

  delete: (id) => api.delete(`/users/${id}`),
};
