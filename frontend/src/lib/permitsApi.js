import { api } from './api.js';

export async function fetchDraft() {
  const { data } = await api.get('/permits/draft');
  return data.draft;
}

export async function saveDraft(payload) {
  const { data } = await api.put('/permits/draft', payload);
  return data.draft;
}

export async function discardDraft() {
  const { data } = await api.delete('/permits/draft');
  return data;
}

export async function submitPermit(type, formData, files = []) {
  const fd = new FormData();
  fd.append('type', type);
  fd.append('formData', JSON.stringify(formData));
  for (const f of files) fd.append('documents', f);
  const { data } = await api.post('/permits', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.permit;
}

export async function fetchPermits(params = {}) {
  const { data } = await api.get('/permits', { params });
  return data;
}

export async function fetchPermit(id) {
  const { data } = await api.get(`/permits/${id}`);
  return data.permit;
}

export async function updatePermit(id, payload) {
  const { data } = await api.patch(`/permits/${id}`, payload);
  return data.permit;
}

export async function resubmitPermit(id) {
  const { data } = await api.post(`/permits/${id}/resubmit`);
  return data.permit;
}

export async function uploadPermitDocuments(id, files) {
  const fd = new FormData();
  for (const f of files) fd.append('documents', f);
  const { data } = await api.post(`/permits/${id}/documents`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.permit;
}

async function downloadBlob(path, filename) {
  const { data } = await api.get(path, { responseType: 'blob' });
  const url = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadCertificate(id, permitId) {
  return downloadBlob(`/permits/${id}/certificate.pdf`, `${permitId}-certificate.pdf`);
}

export async function downloadReceipt(id, permitId) {
  return downloadBlob(`/permits/${id}/receipt.pdf`, `${permitId || id}-receipt.pdf`);
}
