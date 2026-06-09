import { http } from '@/utils/request'

export const authApi = {
  login: (data) => http.post('/auth/login', data),
  register: (data) => http.post('/auth/register', data),
  logout: () => http.post('/auth/logout'),
}

export const userApi = {
  me: () => http.get('/users/me'),
  update: (data) => http.put('/users/me', data),
  abilities: () => http.get('/users/me/abilities'),
  teams: () => http.get('/users/me/teams'),
  checkTimeQuota: (additionalHours) =>
    http.post('/users/me/time-quota/check', { additionalHours }, { silent: true }),
}

export const dashboardApi = {
  get: () => http.get('/dashboard'),
}

export const teamApi = {
  create: (data) => http.post('/teams', data),
  square: (params) => http.get('/teams/square', params),
  detail: (id) => http.get(`/teams/${id}`),
  apply: (id, data) => http.post(`/teams/${id}/apply`, data),
  members: (id) => http.get(`/teams/${id}/members`),
  analytics: (id) => http.get(`/teams/${id}/analytics`),
  tasks: (id, params) => http.get(`/teams/${id}/tasks`, params),
  createTask: (id, data) => http.post(`/teams/${id}/tasks`, data),
  blockers: (id, params) => http.get(`/teams/${id}/blockers`, params),
  chat: (id, params) => http.get(`/teams/${id}/chat`, params),
  sendChat: (id, data) => http.post(`/teams/${id}/chat`, data),
  applications: (id) => http.get(`/teams/${id}/applications`),
  reviewApplication: (id, appId, data) =>
    http.put(`/teams/${id}/applications/${appId}`, data),
  leave: (id) => http.delete(`/teams/${id}/members/me`),
}

export const taskApi = {
  detail: (id) => http.get(`/tasks/${id}`),
  claim: (id) => http.put(`/tasks/${id}/claim`),
  submitReport: (id, data) => http.post(`/tasks/${id}/reports`, data),
  saveDraft: (id, data) => http.put(`/tasks/${id}/reports/draft`, data),
  review: (id, data) => http.put(`/tasks/${id}/review`, data),
}

export const blockerApi = {
  solve: (id, data) => http.put(`/blockers/${id}/solve`, data),
  convert: (id, data) => http.post(`/blockers/${id}/convert`, data),
}

export const notificationApi = {
  list: (params) => http.get('/notifications', params),
  read: (data) => http.put('/notifications/read', data),
}
