import { api } from '../utils/api';

export const authService = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }),

  getMe: () =>
    api.get('/auth/me'),

  updateProfile: (data) =>
    api.patch('/auth/profile', data),

  forgotPassword: (email) =>
    api.post('/auth/forgot-password', { email }),

  validateToken: (token) =>
    api.get(`/auth/reset-password/validate?token=${token}`),

  resetPassword: (token, password) =>
    api.post('/auth/reset-password', { token, password }),
};
