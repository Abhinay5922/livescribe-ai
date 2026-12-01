/**
 * Full pipeline test: WAV → Whisper → Notes → Storage
 * Run: node test-full-pipeline.js
 */
import dotenv from 'dotenv';
dotenv.config();

import { transcribeAudio } from './src/services/whisper.service.js';
import { generateNotes, generateFinalSummary } from './src/services/notes.service.js';
import { initStorage, writeLecture, readLecture, updateLecture, deleteLecture } from './src/config/storage.js';

// Build a real 3-second WAV with a 440Hz sine wave (audible tone)
function buildTestWav(durationSeconds = 3) {
  const sampleRate = 16000;
  const numSamples = sampleRate * durationSeconds;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Gentle sine wave at 440Hz so it's not pure silence
  for (let i = 0; i < numSamples; i++) {
    const sample = Math.sin(2 * Math.PI * 440 * i / sampleRate) * 0.1;
    view.setInt16(44 + i * 2, sample * 0x7FFF, true);
  }
  return Buffer.from(buffer);
}

async function run() {
  console.log('🧪 Full Pipeline Test\n');
  initStorage();

  // 1. Test WAV transcription
  console.log('── Test 1: Whisper with WAV ──');
  const wav = buildTestWav(3);
  console.log(`WAV file: ${(wav.length / 1024).toFixed(1)}KB`);
  try {
    const result = await transcribeAudio(wav, 'test.wav', 'en');
    console.log('✅ Whisper OK. Text:', result.text || '(silence/tone detected)');
  } catch (e) {
    console.log('❌ Whisper failed:', e.message);
  }

  // 2. Test Notes generation with real text
  console.log('\n── Test 2: Notes Generation ──');
  const sampleTranscript = `Today we are going to study photosynthesis. 
  Photosynthesis is the process by which plants use sunlight, water, and carbon dioxide 
  to produce oxygen and energy in the form of glucose. 
  The chemical equation is: 6CO2 + 6H2O + light energy → C6H12O6 + 6O2.
  There are two main stages: the light-dependent reactions which occur in the thylakoid membrane,
  and the Calvin cycle which occurs in the stroma of the chloroplast.
  Chlorophyll is the green pigment that absorbs light energy, primarily red and blue wavelengths.
  The glucose produced is used for cellular respiration to provide energy for the plant.`;

  try {
    const notes = await generateNotes(sampleTranscript, 'Biology');
    console.log('✅ Notes generated:');
    console.log('   Title:', notes.title);
    console.log('   Sections:', notes.sections?.length, 'items');
    console.log('   Key points:', notes.keyPoints?.length);
    console.log('   Definitions:', notes.definitions?.length);
    console.log('   Flashcards:', notes.flashcards?.length);
    console.log('   Summary length:', notes.summary?.length, 'chars');
    if (notes.sections?.length > 0) {
      console.log('   First section:', notes.sections[0]);
    }
  } catch (e) {
    console.log('❌ Notes generation failed:', e.message);
  }

  // 3. Test Storage
  console.log('\n── Test 3: File Storage ──');
  const sid = 'test-pipeline-' + Date.now();
  writeLecture(sid, { sessionId: sid, title: 'Test', notes: {}, fullTranscript: 'Hello world', createdAt: new Date().toISOString() });
  const saved = readLecture(sid);
  console.log('✅ Storage write/read:', saved?.title === 'Test' ? 'OK' : 'FAIL');
  deleteLecture(sid);
  console.log('✅ Storage delete:', readLecture(sid) === null ? 'OK' : 'FAIL');

  console.log('\n🎉 Pipeline test complete!');
}

run().catch(console.error);
