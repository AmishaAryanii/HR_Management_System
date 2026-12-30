import { authenticate, authorize } from '../middleware/auth.js';
import { getAttendances, getAttendance, checkIn, checkOut, breakIn, breakOut, getMonthlyReport, markAttendance } from '../controllers/attendanceController.js';
import express from 'express';

const router = express.Router();

router.get('/', authenticate, getAttendances);
router.get('/monthly', authenticate, getMonthlyReport);
router.get('/:id', authenticate, getAttendance);
router.post('/check-in', authenticate, checkIn);
router.post('/check-out', authenticate, checkOut);
router.post('/break-in', authenticate, breakIn);
router.post('/break-out', authenticate, breakOut);
router.post('/mark', authenticate, authorize('admin'), markAttendance);

export default router;
