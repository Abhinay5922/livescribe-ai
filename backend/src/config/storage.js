import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Base data directory: backend/data/lectures/
const DATA_DIR = path.resolve(
  __dirname,
  '../../',
  process.env.DATA_DIR || './data/lectures'
);

/**
 * Ensure the data directory exists on startup
 */
export const initStorage = () => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    console.log(`📁 Storage initialized at: ${DATA_DIR}`);
  } else {
    console.log(`📁 Storage folder: ${DATA_DIR}`);
  }
};

/**
 * Get the file path for a lecture JSON file
 * Each lecture is stored as: data/lectures/<sessionId>.json
 */
export const getLecturePath = (sessionId) =>
  path.join(DATA_DIR, `${sessionId}.json`);

export const getDataDir = () => DATA_DIR;

// ─── CRUD helpers ────────────────────────────────────────────────────────────

/** Read a lecture JSON file */
export const readLecture = (sessionId) => {
  const filePath = getLecturePath(sessionId);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
};

/** Write / overwrite a lecture JSON file */
export const writeLecture = (sessionId, data) => {
  const filePath = getLecturePath(sessionId);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return data;
};

/** Update specific fields of a lecture file (shallow merge) */
export const updateLecture = (sessionId, updates) => {
  const existing = readLecture(sessionId);
  if (!existing) return null;
  const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
  return writeLecture(sessionId, updated);
};

/** Delete a lecture JSON file */
export const deleteLecture = (sessionId) => {
  const filePath = getLecturePath(sessionId);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    return true;
  }
  return false;
};

/** List all lectures (reads all JSON files in data dir) */
export const listLectures = () => {
  if (!fs.existsSync(DATA_DIR)) return [];
  return fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf-8'));
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};
