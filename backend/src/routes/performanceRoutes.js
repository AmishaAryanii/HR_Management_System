import { authenticate, authorize } from '../middleware/auth.js';
import { getReviews, getReview, createReview, updateReview, getPerformanceStats } from '../controllers/performanceController.js';
import express from 'express';

const router = express.Router();

router.get('/stats', authenticate, authorize('admin', 'manager'), getPerformanceStats);
router.get('/', authenticate, getReviews);
router.get('/:id', authenticate, getReview);
router.post('/', authenticate, authorize('admin', 'manager'), createReview);
router.put('/:id', authenticate, authorize('admin', 'manager'), updateReview);

export default router;
