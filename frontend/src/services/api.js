import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && window.location.pathname !== '/login') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getCompanies: () => api.get('/auth/companies'),
  getProfile: () => api.get('/auth/profile'),
  changePassword: (data) => api.put('/auth/change-password', data),
  getUsers: () => api.get('/auth/users'),
  createUser: (data) => api.post('/auth/users', data),
  deleteUser: (id) => api.delete(`/auth/users/${id}`),
  verifyEmail: (token, email) => api.get(`/auth/verify?token=${token}&email=${encodeURIComponent(email)}`),
};

export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
  getAnalytics: (days = 7) => api.get(`/dashboard/analytics?days=${days}`),
};

export const campaignAPI = {
  getAll: (params = {}) => api.get('/campaigns', { params }),
  getOne: (id) => api.get(`/campaigns/${id}`),
  create: (data) => api.post('/campaigns', data),
  update: (id, data) => api.put(`/campaigns/${id}`, data),
  start: (id) => api.post(`/campaigns/${id}/start`),
  stop: (id) => api.post(`/campaigns/${id}/stop`),
  reset: (id) => api.post(`/campaigns/${id}/reset`),
  getReport: (id) => api.get(`/campaigns/${id}/report`),
  getContacts: (id, params = {}) => api.get(`/campaigns/${id}/contacts`, { params }),
  addContacts: (id, data) => api.post(`/campaigns/${id}/contacts`, data),
  deleteContacts: (id, type) => api.delete(`/campaigns/${id}/contacts?type=${type}`),
  uploadAudio: (formData) => api.post('/campaigns/upload-audio', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export const callLogAPI = {
  getAll: (params = {}) => api.get('/call-logs', { params }),
  getToday: () => api.get('/call-logs/today'),
  getOne: (id) => api.get(`/call-logs/${id}`),
  create: (data) => api.post('/call-logs', data),
  update: (id, data) => api.put(`/call-logs/${id}`, data),
};

export const contactAPI = {
  getAll: (params = {}) => api.get('/contacts', { params }),
  create: (data) => api.post('/contacts', data),
  update: (id, data) => api.put(`/contacts/${id}`, data),
  delete: (id) => api.delete(`/contacts/${id}`),
  import: (formData) => api.post('/contacts/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export const dialerAPI = {
  getContacts: (campaignId) => api.get(`/dialer/contacts?campaignId=${campaignId}`),
  start: (campaignId) => api.post('/dialer/start', { campaignId }),
  stop: (campaignId) => api.post('/dialer/stop', { campaignId }),
  updateDisposition: (data) => api.post('/dialer/disposition', data),
  getToday: (campaignId) => api.get(`/dialer/today?campaignId=${campaignId}`),
  getDispositions: () => api.get('/dialer/dispositions'),
};

export default api;
