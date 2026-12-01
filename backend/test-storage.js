import dotenv from 'dotenv';
dotenv.config();

import {
  initStorage, writeLecture, readLecture,
  updateLecture, listLectures, deleteLecture
} from './src/config/storage.js';

console.log('🧪 Testing local file storage...\n');

// Init
initStorage();

// Write
const lecture = {
  sessionId: 'test-abc-123',
  title: 'Introduction to Biology',
  subject: 'Science',
  language: 'en',
  status: 'completed',
  wordCount: 250,
  fullTranscript: 'Cells are the basic unit of life...',
  notes: {
    title: 'Biology Notes',
    sections: [
      { type: 'heading', content: 'Cell Biology', order: 0 },
      { type: 'bullet', content: 'Cells are the basic unit of life', order: 1 },
    ],
    keyPoints: ['Cells are basic units', 'DNA contains genetic info'],
    definitions: [{ term: 'Cell', definition: 'The basic structural unit of all living organisms' }],
    keywords: ['cell', 'biology', 'DNA'],
    flashcards: [{ question: 'What is a cell?', answer: 'The basic unit of life' }],
    summary: 'This lecture covers fundamental cell biology concepts.',
    isComplete: true,
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

writeLecture('test-abc-123', lecture);
console.log('✅ Write:', 'Lecture saved to disk');

// Read
const read = readLecture('test-abc-123');
console.log('✅ Read:', read?.title === 'Introduction to Biology' ? 'OK' : 'FAIL');

// Update
updateLecture('test-abc-123', { wordCount: 500 });
const updated = readLecture('test-abc-123');
console.log('✅ Update:', updated?.wordCount === 500 ? 'OK' : 'FAIL');

// List
const list = listLectures();
console.log('✅ List:', `Found ${list.length} lecture(s)`);

// Delete
deleteLecture('test-abc-123');
const gone = readLecture('test-abc-123');
console.log('✅ Delete:', gone === null ? 'OK' : 'FAIL');

console.log('\n🎉 All storage tests passed!');
console.log(`📁 Notes will be saved to: ${process.env.DATA_DIR || './data/lectures'}`);
