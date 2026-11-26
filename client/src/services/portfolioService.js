import { api } from '../utils/api';

function buildQs(params = {}) {
  return new URLSearchParams(
    Object.fromEntries(
      Object.entries(params).filter(([, v]) => v != null)
    )
  ).toString();
}

export const portfolioService = {
  getMy: (params = {}) => {
    const qs = buildQs(params);
    return api.get(`/portfolios/my${qs ? '?' + qs : ''}`);
  },

  getCatalog: (params = {}) => {
    const qs = buildQs(params);
    return api.get(`/portfolios/catalog${qs ? '?' + qs : ''}`);
  },

  getStudents: (params = {}) => {
    const qs = buildQs(params);
    return api.get(`/portfolios/students${qs ? '?' + qs : ''}`);
  },

  getById: (id) =>
    api.get(`/portfolios/${id}`),

  create: (formData) =>
    api.postForm('/portfolios', formData),

  update: (id, formData) =>
    api.putForm(`/portfolios/${id}`, formData),

  delete: (id) =>
    api.delete(`/portfolios/${id}`),

  deleteFile: (portfolioId, fileId) =>
    api.delete(`/portfolios/${portfolioId}/files/${fileId}`),

  uploadPreview: (portfolioId, blob) => {
    const fd = new FormData();
    fd.append('preview', blob, 'preview.jpg');

    return api.postForm(
      `/portfolios/${portfolioId}/preview`,
      fd
    );
  },
};
