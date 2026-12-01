import multer from 'multer';
import { AppError } from './errorHandler.js';

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  // Accept all common audio formats including WAV
  const allowed = ['audio/wav', 'audio/wave', 'audio/x-wav', 'audio/mpeg',
    'audio/mp4', 'audio/m4a', 'audio/ogg', 'audio/webm', 'video/mp4'];

  const isAudio = file.mimetype.startsWith('audio/') || file.mimetype.startsWith('video/');
  const isAllowed = allowed.includes(file.mimetype);

  if (isAudio || isAllowed) {
    cb(null, true);
  } else {
    cb(new AppError(`Unsupported format: ${file.mimetype}. Use WAV, MP3, MP4, OGG, or WEBM.`, 400));
  }
};

export const uploadAudio = multer({
  storage,
  fileFilter,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB max
});
