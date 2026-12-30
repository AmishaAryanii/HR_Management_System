import { authenticate, authorize } from '../middleware/auth.js';
import { getTimesheets, createTimesheet, updateTimesheetStatus, deleteTimesheet } from '../controllers/timesheetController.js';
import express from 'express';

const router = express.Router();

router.use(authenticate);

router.get('/', getTimesheets);
router.post('/', createTimesheet);
router.put('/:id/status', authorize('admin', 'manager'), updateTimesheetStatus);
router.delete('/:id', authorize('admin', 'manager'), deleteTimesheet);

export default router;
