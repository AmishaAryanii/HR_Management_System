import { authenticate, authorize } from '../middleware/auth.js';
import { getDocuments, getDocument, uploadDocument, verifyDocument, downloadDocument, deleteDocument } from '../controllers/documentController.js';
import express from 'express';
import upload from '../middleware/upload.js';

const router = express.Router();

router.get('/', authenticate, getDocuments);
router.get('/:id', authenticate, getDocument);
router.post('/upload', authenticate, upload.single('file'), uploadDocument);
router.put('/:id/verify', authenticate, authorize('admin'), verifyDocument);
router.get('/:id/download', authenticate, downloadDocument);
router.delete('/:id', authenticate, authorize('admin'), deleteDocument);

export default router;
