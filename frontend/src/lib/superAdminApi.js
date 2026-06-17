import api from './api.js';

export async function fetchUsers() {
  const { data } = await api.get('/users');
  return data.users;
}

export async function updateUser(id, payload) {
  const { data } = await api.patch(`/users/${id}`, payload);
  return data.user;
}

export async function createDepartment(payload) {
  const { data } = await api.post('/departments', payload);
  return data.department;
}

export async function updateDepartment(id, payload) {
  const { data } = await api.patch(`/departments/${id}`, payload);
  return data.department;
}

export async function fetchAuditLogs() {
  const { data } = await api.get('/audit');
  return data.logs;
}

export async function fetchAllDepartments() {
  const { data } = await api.get('/departments?all=true');
  return data.departments;
}
