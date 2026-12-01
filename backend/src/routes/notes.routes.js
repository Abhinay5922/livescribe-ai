import express from 'express';
import {
  getNotes, finalizeNotes, exportPDF,
  exportDOCX, exportJSON, clearNotes,
} from '../controllers/notes.controller.js';

const router = express.Router();

router.get('/:sessionId', getNotes);
router.post('/:sessionId/finalize', finalizeNotes);
router.get('/:sessionId/export/pdf', exportPDF);
router.get('/:sessionId/export/docx', exportDOCX);
router.get('/:sessionId/export/json', exportJSON);
router.delete('/:sessionId/clear', clearNotes);

export default router;
