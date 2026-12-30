import { authenticate, authorize } from '../middleware/auth.js';
import { getLeaves, getLeave, applyLeave, approveByManager, approveByAdmin, rejectLeave, cancelLeave, getLeaveBalances } from '../controllers/leaveController.js';
import express from 'express';

const router = express.Router();

router.get('/balances', authenticate, getLeaveBalances);
router.get('/', authenticate, getLeaves);
router.get('/:id', authenticate, getLeave);
router.post('/', authenticate, applyLeave);
router.put('/:id/approve-manager', authenticate, authorize('manager', 'admin'), approveByManager);
router.put('/:id/approve-admin', authenticate, authorize('admin'), approveByAdmin);
router.put('/:id/reject', authenticate, authorize('manager', 'admin'), rejectLeave);
router.put('/:id/cancel', authenticate, cancelLeave);

export default router;
