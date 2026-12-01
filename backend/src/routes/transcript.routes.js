import express from 'express';
import { uploadAudioChunk, getTranscript } from '../controllers/transcript.controller.js';
import { uploadAudio } from '../middleware/upload.js';

const router = express.Router();

router.post('/upload', uploadAudio.single('audio'), uploadAudioChunk);
router.get('/:sessionId', getTranscript);

export default router;
