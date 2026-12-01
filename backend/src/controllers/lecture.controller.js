import { v4 as uuidv4 } from 'uuid';
import {
  readLecture, writeLecture, updateLecture,
  deleteLecture, listLectures,
} from '../config/storage.js';
import { AppError } from '../middleware/errorHandler.js';

// ─── Data shape for a new lecture file ───────────────────────────────────────
const createLectureData = ({ title, subject, language, notesLanguage, sessionId }) => ({
  sessionId,
  title,
  subject: subject || 'General',
  language: language || 'en',
  notesLanguage: notesLanguage || 'en',  // language the notes are written in
  status: 'recording',       // recording | processing | completed
  duration: 0,
  wordCount: 0,
  fullTranscript: '',
  notes: {
    title: '',
    sections: [],
    keyPoints: [],
    definitions: [],
    keywords: [],
    flashcards: [],
    summary: '',
    isComplete: false,
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

// POST /api/lectures
export const createLecture = (req, res) => {
  const { title, subject, language, notesLanguage } = req.body;
  if (!title?.trim()) throw new AppError('Title is required', 400);

  const sessionId = uuidv4();
  const lecture = createLectureData({ title: title.trim(), subject, language, notesLanguage, sessionId });
  writeLecture(sessionId, lecture);

  res.status(201).json({ success: true, data: lecture, sessionId });
};

// GET /api/lectures
export const getLectures = (req, res) => {
  const { search, subject } = req.query;
  let lectures = listLectures();

  if (search) {
    const q = search.toLowerCase();
    lectures = lectures.filter(
      (l) => l.title.toLowerCase().includes(q) || l.subject.toLowerCase().includes(q)
    );
  }
  if (subject) {
    lectures = lectures.filter((l) => l.subject === subject);
  }

  res.json({ success: true, data: lectures, total: lectures.length });
};

// GET /api/lectures/:sessionId
export const getLecture = (req, res) => {
  const lecture = readLecture(req.params.sessionId);
  if (!lecture) throw new AppError('Lecture not found', 404);
  res.json({ success: true, data: lecture });
};

// PATCH /api/lectures/:sessionId
export const updateLectureRoute = (req, res) => {
  const { title, subject, status, duration, notesLanguage } = req.body;
  const updates = {};
  if (title) updates.title = title;
  if (subject) updates.subject = subject;
  if (status) updates.status = status;
  if (duration !== undefined) updates.duration = duration;
  if (notesLanguage) updates.notesLanguage = notesLanguage;

  const updated = updateLecture(req.params.sessionId, updates);
  if (!updated) throw new AppError('Lecture not found', 404);
  res.json({ success: true, data: updated });
};

// DELETE /api/lectures/:sessionId
export const deleteLectureRoute = (req, res) => {
  const deleted = deleteLecture(req.params.sessionId);
  if (!deleted) throw new AppError('Lecture not found', 404);
  res.json({ success: true, message: 'Lecture deleted' });
};
