import { authenticate, authorize } from '../middleware/auth.js';
import { getOverview, getEmployeeReports, getAttendanceReport, getLeaveReport, getPayrollReport, getRecruitmentReport, getPerformanceReport } from '../controllers/reportController.js';
import express from 'express';

const router = express.Router();

// All report routes require authentication
router.use(authenticate);

// Reports - accessible by admin and manager
router.get('/overview', authorize('admin', 'manager'), getOverview);
router.get('/employees', authorize('admin', 'manager'), getEmployeeReports);
router.get('/attendance', authorize('admin', 'manager'), getAttendanceReport);
router.get('/leaves', authorize('admin', 'manager'), getLeaveReport);
router.get('/payroll', authorize('admin'), getPayrollReport);
router.get('/recruitment', authorize('admin'), getRecruitmentReport);
router.get('/performance', authorize('admin', 'manager'), getPerformanceReport);

export default router;
