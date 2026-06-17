import { api } from './api.js';

export async function fetchDepartments() {
  const { data } = await api.get('/departments');
  return data.departments;
}

export async function submitRequest(payload, files = []) {
  const fd = new FormData();
  fd.append('title', payload.title);
  fd.append('description', payload.description);
  fd.append('category', payload.category);
  fd.append('priority', payload.priority);
  fd.append('departmentId', payload.departmentId);
  if (payload.location) fd.append('location', JSON.stringify(payload.location));
  for (const f of files) fd.append('attachments', f);
  const { data } = await api.post('/requests', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.request;
}

export async function fetchRequests(params = {}) {
  const { data } = await api.get('/requests', { params });
  return data;
}

export async function fetchRequest(id) {
  const { data } = await api.get(`/requests/${id}`);
  return data;
}

export async function aiCategorize({ title, description }) {
  const { data } = await api.post('/ai/categorize', { title, description });
  return data.suggestion;
}

export async function updateRequest(id, payload) {
  const { data } = await api.patch(`/requests/${id}`, payload);
  return data.request;
}

export async function addComment(requestId, body, isInternal = false) {
  const { data } = await api.post(`/requests/${requestId}/comments`, { body, isInternal });
  return data.comment;
}

export async function rateRequest(requestId, rating, comment) {
  const { data } = await api.post(`/requests/${requestId}/rate`, { rating, comment });
  return data.request;
}
