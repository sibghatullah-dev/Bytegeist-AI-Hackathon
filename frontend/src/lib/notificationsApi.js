import { api } from './api.js';

export async function fetchNotifications({ unread = false, limit = 25 } = {}) {
  const params = { limit };
  if (unread) params.unread = '1';
  const { data } = await api.get('/notifications', { params });
  return data;
}

export async function markNotificationRead(id) {
  const { data } = await api.patch(`/notifications/${id}/read`);
  return data.notification;
}

export async function markAllNotificationsRead() {
  const { data } = await api.post('/notifications/read-all');
  return data.updated;
}
