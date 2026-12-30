import { authenticate, authorize } from '../middleware/auth.js';
import { getAdminDashboard, getManagerDashboard, getEmployeeDashboard } from '../controllers/dashboardController.js';
import express from 'express';

const router = express.Router();

router.get('/admin', authenticate, authorize('admin'), getAdminDashboard);
router.get('/manager', authenticate, authorize('manager', 'admin'), getManagerDashboard);
router.get('/employee', authenticate, getEmployeeDashboard);

export default router;
