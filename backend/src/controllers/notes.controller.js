import { readLecture, updateLecture } from '../config/storage.js';
import { generateFinalSummary } from '../services/notes.service.js';
import { generatePDF, generateDOCX } from '../services/export.service.js';
import { AppError } from '../middleware/errorHandler.js';

// GET /api/notes/:sessionId
export const getNotes = (req, res) => {
  const lecture = readLecture(req.params.sessionId);
  if (!lecture) throw new AppError('Notes not found', 404);
  res.json({ success: true, data: lecture.notes });
};

// POST /api/notes/:sessionId/finalize
export const finalizeNotes = async (req, res) => {
  const { sessionId } = req.params;
  const lecture = readLecture(sessionId);
  if (!lecture) throw new AppError('Lecture not found', 404);
  if (!lecture.fullTranscript?.trim()) throw new AppError('No transcript to generate notes from', 400);

  const finalNotes = await generateFinalSummary(lecture.fullTranscript, lecture.subject, lecture.notesLanguage || 'en');

  const completedNotes = {
    title: finalNotes.title || lecture.title,
    sections: (finalNotes.sections || []).map((s, i) => ({ ...s, order: i })),
    keyPoints: finalNotes.keyPoints || [],
    definitions: finalNotes.definitions || [],
    keywords: finalNotes.keywords || [],
    summary: finalNotes.summary || '',
    flashcards: finalNotes.flashcards || [],
    isComplete: true,
  };

  updateLecture(sessionId, { notes: completedNotes, status: 'completed' });

  res.json({ success: true, data: completedNotes });
};

// GET /api/notes/:sessionId/export/pdf
export const exportPDF = async (req, res) => {
  const lecture = readLecture(req.params.sessionId);
  if (!lecture) throw new AppError('Lecture not found', 404);

  const pdfBuffer = await generatePDF(lecture.notes, lecture.title);
  const filename = lecture.title.replace(/\s+/g, '_') + '.pdf';

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Content-Length': pdfBuffer.length,
  });
  res.send(pdfBuffer);
};

// GET /api/notes/:sessionId/export/docx
export const exportDOCX = async (req, res) => {
  const lecture = readLecture(req.params.sessionId);
  if (!lecture) throw new AppError('Lecture not found', 404);

  const docxBuffer = await generateDOCX(lecture.notes, lecture.title);
  const filename = lecture.title.replace(/\s+/g, '_') + '.docx';

  res.set({
    'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Content-Length': docxBuffer.length,
  });
  res.send(docxBuffer);
};

// GET /api/notes/:sessionId/export/json
export const exportJSON = (req, res) => {
  const lecture = readLecture(req.params.sessionId);
  if (!lecture) throw new AppError('Lecture not found', 404);

  const filename = lecture.title.replace(/\s+/g, '_') + '.json';
  res.set({
    'Content-Type': 'application/json',
    'Content-Disposition': `attachment; filename="${filename}"`,
  });
  res.send(JSON.stringify(lecture, null, 2));
};

// DELETE /api/notes/:sessionId/clear
export const clearNotes = (req, res) => {
  const lecture = readLecture(req.params.sessionId);
  if (!lecture) throw new AppError('Lecture not found', 404);

  const empty = {
    title: '', sections: [], keyPoints: [], definitions: [],
    keywords: [], flashcards: [], summary: '', isComplete: false,
  };
  updateLecture(req.params.sessionId, { notes: empty });
  res.json({ success: true, data: empty });
};
