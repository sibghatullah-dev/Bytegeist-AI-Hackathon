import api from './api.js';

export async function fetchStaff() {
  const { data } = await api.get('/staff');
  return data;
}

export async function createStaff(payload) {
  const { data } = await api.post('/staff', payload);
  return data;
}

export async function updateStaff(id, payload) {
  const { data } = await api.patch(`/staff/${id}`, payload);
  return data;
}
