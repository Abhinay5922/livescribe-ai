import { readLecture, updateLecture } from '../config/storage.js';
import { transcribeAudio } from '../services/whisper.service.js';
import { generateNotes } from '../services/notes.service.js';
import { AppError } from '../middleware/errorHandler.js';
import { broadcast } from '../server.js';

// Minimum chunk size — skip silence/noise
const MIN_AUDIO_BYTES = 8000; // 8KB

// POST /api/transcript/upload
export const uploadAudioChunk = async (req, res) => {
  if (!req.file) throw new AppError('No audio file provided', 400);

  const { sessionId } = req.body;
  if (!sessionId) throw new AppError('sessionId is required', 400);

  const lecture = readLecture(sessionId);
  if (!lecture) throw new AppError('Lecture session not found', 404);

  // Skip chunks that are too small (silence/noise)
  if (req.file.buffer.length < MIN_AUDIO_BYTES) {
    console.log(`[${sessionId}] Skipping tiny chunk: ${req.file.buffer.length} bytes`);
    return res.json({ success: true, data: { text: '', skipped: true } });
  }

  console.log(`[${sessionId}] Processing chunk: ${(req.file.buffer.length / 1024).toFixed(1)}KB`);
  broadcast(sessionId, { type: 'status', message: 'Transcribing audio...', status: 'processing' });

  // ── Step 1: Transcribe with Whisper ─────────────────────────────────────────
  let transcription;
  try {
    transcription = await transcribeAudio(
      req.file.buffer,
      req.file.originalname,
      lecture.language
    );
  } catch (err) {
    console.error(`[${sessionId}] Transcription failed:`, err.message);
    broadcast(sessionId, { type: 'error', message: 'Transcription failed: ' + err.message });
    return res.json({ success: false, error: err.message });
  }

  // No speech detected
  if (!transcription.text?.trim()) {
    console.log(`[${sessionId}] No speech detected in chunk`);
    broadcast(sessionId, { type: 'status', message: 'No speech detected', status: 'idle' });
    return res.json({ success: true, data: { text: '', skipped: true, reason: 'no speech' } });
  }

  const newText = transcription.text.trim();
  console.log(`[${sessionId}] Transcribed: "${newText.substring(0, 80)}..." (${newText.split(' ').length} words)`);

  // ── Step 2: Append to full running transcript ────────────────────────────────
  const updatedTranscript = lecture.fullTranscript
    ? lecture.fullTranscript + '\n\n' + newText   // Use double newline for clear paragraph separation
    : newText;

  const updatedWordCount = lecture.wordCount + newText.trim().split(/\s+/).length;

  // Immediately broadcast the new transcript text to frontend
  broadcast(sessionId, {
    type: 'transcript_update',
    data: { newText, fullTranscript: updatedTranscript },
  });

  // ── Step 3: Generate detailed notes ─────────────────────────────────────────
  broadcast(sessionId, { type: 'status', message: 'Generating detailed notes...', status: 'processing' });

  let generatedNotes;
  try {
    generatedNotes = await generateNotes(newText, lecture.subject, lecture.notes, lecture.notesLanguage || 'en');
  } catch (err) {
    console.error(`[${sessionId}] Notes generation failed:`, err.message);
    // Save transcript even if notes fail
    updateLecture(sessionId, { fullTranscript: updatedTranscript, wordCount: updatedWordCount });
    broadcast(sessionId, {
      type: 'transcript_update',
      data: { newText, fullTranscript: updatedTranscript },
    });
    broadcast(sessionId, { type: 'status', message: 'Ready (notes failed)', status: 'idle' });
    return res.json({ success: true, data: { transcript: newText }, warning: 'Notes failed: ' + err.message });
  }

  // ── Step 4: Merge new notes with existing ────────────────────────────────────
  const existingNotes = lecture.notes;
  const sectionOffset = existingNotes.sections?.length || 0;

  const mergedNotes = {
    ...existingNotes,
    title: generatedNotes.title || existingNotes.title || lecture.title,
    sections: [
      ...(existingNotes.sections || []),
      ...(generatedNotes.sections || []).map((s, i) => ({ ...s, order: sectionOffset + i })),
    ],
    keyPoints: [...new Set([
      ...(existingNotes.keyPoints || []),
      ...(generatedNotes.keyPoints || []),
    ])],
    definitions: [
      ...(existingNotes.definitions || []),
      ...(generatedNotes.definitions || []),
    ],
    keywords: [...new Set([
      ...(existingNotes.keywords || []),
      ...(generatedNotes.keywords || []),
    ])],
    flashcards: [
      ...(existingNotes.flashcards || []),
      ...(generatedNotes.flashcards || []),
    ],
    summary: generatedNotes.summary
      ? (existingNotes.summary ? existingNotes.summary + ' ' + generatedNotes.summary : generatedNotes.summary)
      : existingNotes.summary || '',
  };

  // ── Step 5: Save everything to disk ──────────────────────────────────────────
  updateLecture(sessionId, {
    fullTranscript: updatedTranscript,
    wordCount: updatedWordCount,
    notes: mergedNotes,
    status: 'processing',
  });

  console.log(`[${sessionId}] Saved. Total transcript: ${updatedWordCount} words. Notes sections: ${mergedNotes.sections.length}`);

  // ── Step 6: Push full update to frontend ─────────────────────────────────────
  broadcast(sessionId, {
    type: 'notes_update',
    data: {
      transcript: newText,
      fullTranscript: updatedTranscript,
      newSections: generatedNotes.sections || [],
      keyPoints: generatedNotes.keyPoints || [],
      keywords: generatedNotes.keywords || [],
      summary: generatedNotes.summary || '',
      definitions: generatedNotes.definitions || [],
      flashcards: generatedNotes.flashcards || [],
    },
  });

  res.json({
    success: true,
    data: {
      transcript: newText,
      wordCount: updatedWordCount,
      sectionsAdded: (generatedNotes.sections || []).length,
    },
  });
};

// GET /api/transcript/:sessionId
export const getTranscript = (req, res) => {
  const lecture = readLecture(req.params.sessionId);
  if (!lecture) throw new AppError('Transcript not found', 404);
  res.json({
    success: true,
    data: {
      rawText: lecture.fullTranscript,
      wordCount: lecture.wordCount,
      sessionId: req.params.sessionId,
    },
  });
};
