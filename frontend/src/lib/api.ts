import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Lecture APIs ──────────────────────────────────────────────────────────────
export const lectureApi = {
  create: (data: { title: string; subject?: string; language?: string; notesLanguage?: string }) =>
    api.post('/lectures', data),

  getAll: (params?: { search?: string; subject?: string }) =>
    api.get('/lectures', { params }),

  getOne: (sessionId: string) =>
    api.get(`/lectures/${sessionId}`),

  update: (sessionId: string, data: Partial<{ title: string; subject: string; status: string; duration: number }>) =>
    api.patch(`/lectures/${sessionId}`, data),

  delete: (sessionId: string) =>
    api.delete(`/lectures/${sessionId}`),
};

// ─── Transcript APIs ───────────────────────────────────────────────────────────
export const transcriptApi = {
  uploadChunk: (formData: FormData) =>
    api.post('/transcript/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    }),

  get: (sessionId: string) =>
    api.get(`/transcript/${sessionId}`),
};

// ─── Notes APIs ────────────────────────────────────────────────────────────────
export const notesApi = {
  get: (sessionId: string) =>
    api.get(`/notes/${sessionId}`),

  finalize: (sessionId: string) =>
    api.post(`/notes/${sessionId}/finalize`),

  clear: (sessionId: string) =>
    api.delete(`/notes/${sessionId}/clear`),

  exportPDF: (sessionId: string) =>
    api.get(`/notes/${sessionId}/export/pdf`, { responseType: 'blob', timeout: 30000 }),

  exportDOCX: (sessionId: string) =>
    api.get(`/notes/${sessionId}/export/docx`, { responseType: 'blob', timeout: 30000 }),

  exportJSON: (sessionId: string) =>
    api.get(`/notes/${sessionId}/export/json`, { responseType: 'blob', timeout: 10000 }),
};
