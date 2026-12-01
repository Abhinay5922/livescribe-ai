import express from 'express';
import {
  createLecture, getLectures, getLecture,
  updateLectureRoute, deleteLectureRoute,
} from '../controllers/lecture.controller.js';

const router = express.Router();

router.post('/', createLecture);
router.get('/', getLectures);
router.get('/:sessionId', getLecture);
router.patch('/:sessionId', updateLectureRoute);
router.delete('/:sessionId', deleteLectureRoute);

export default router;
