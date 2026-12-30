import { authenticate, authorize } from '../middleware/auth.js';
import { getPayrolls, processPayroll, getPayslips, getPayslip, approvePayroll, markPaid, downloadPayslipPDF } from '../controllers/payrollController.js';
import express from 'express';

const router = express.Router();

router.get('/', authenticate, authorize('admin'), getPayrolls);
router.post('/process', authenticate, authorize('admin'), processPayroll);
router.put('/:id/approve', authenticate, authorize('admin'), approvePayroll);
router.put('/:id/mark-paid', authenticate, authorize('admin'), markPaid);
router.get('/payslips', authenticate, getPayslips);
router.get('/payslips/:id', authenticate, getPayslip);
router.get('/payslips/:id/pdf', authenticate, downloadPayslipPDF);

export default router;
