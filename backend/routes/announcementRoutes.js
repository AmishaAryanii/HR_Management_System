import { authenticate, authorize } from '../middleware/auth.js';
import { getAnnouncements, getAnnouncement, createAnnouncement, updateAnnouncement, deleteAnnouncement, publishAnnouncement, unpublishAnnouncement } from '../controllers/announcementController.js';
import express from 'express';

const router = express.Router();

// All authenticated users can view announcements
router.get('/', authenticate, getAnnouncements);
router.get('/:id', authenticate, getAnnouncement);

// Only admin can create, update, delete, publish/unpublish
router.post('/', authenticate, authorize('admin'), createAnnouncement);
router.put('/:id', authenticate, authorize('admin'), updateAnnouncement);
router.delete('/:id', authenticate, authorize('admin'), deleteAnnouncement);
router.put('/:id/publish', authenticate, authorize('admin'), publishAnnouncement);
router.put('/:id/unpublish', authenticate, authorize('admin'), unpublishAnnouncement);

export default router;
