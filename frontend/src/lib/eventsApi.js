import { api } from './api.js';

export async function fetchEvents({ category, upcoming = true } = {}) {
  const params = {};
  if (category) params.category = category;
  if (upcoming) params.upcoming = 'true';
  const { data } = await api.get('/events', { params });
  return data;
}

export async function fetchEvent(id) {
  const { data } = await api.get(`/events/${id}`);
  return data.event;
}

export async function createEvent(payload) {
  const { data } = await api.post('/events', payload);
  return data.event;
}

export async function updateEvent(id, payload) {
  const { data } = await api.patch(`/events/${id}`, payload);
  return data.event;
}

export async function deleteEvent(id) {
  await api.delete(`/events/${id}`);
}

export async function registerForEvent(id) {
  const { data } = await api.post(`/events/${id}/register`);
  return data;
}

export async function unregisterFromEvent(id) {
  const { data } = await api.delete(`/events/${id}/register`);
  return data;
}
