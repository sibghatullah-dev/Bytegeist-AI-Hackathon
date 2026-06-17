import { api } from './api.js';

export async function fetchAnnouncements({ q, priority, archived } = {}) {
  const params = {};
  if (q) params.q = q;
  if (priority) params.priority = priority;
  if (archived) params.archived = 'true';
  const { data } = await api.get('/announcements', { params });
  return data;
}

export async function fetchAnnouncement(id) {
  const { data } = await api.get(`/announcements/${id}`);
  return data.announcement;
}

export async function fetchUnreadAnnouncementCount() {
  const { data } = await api.get('/announcements/unread/count');
  return data.unread;
}

export async function createAnnouncement(payload) {
  const { data } = await api.post('/announcements', payload);
  return data.announcement;
}

export async function updateAnnouncement(id, payload) {
  const { data } = await api.patch(`/announcements/${id}`, payload);
  return data.announcement;
}

export async function deleteAnnouncement(id) {
  await api.delete(`/announcements/${id}`);
}

export async function markAnnouncementRead(id) {
  await api.post(`/announcements/${id}/read`);
}
