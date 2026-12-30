import { authenticate, authorize } from '../middleware/auth.js';
import { getDepartments, getDepartment, createDepartment, updateDepartment, deleteDepartment } from '../controllers/departmentController.js';
import express from 'express';

const router = express.Router();

router.get('/', authenticate, getDepartments);
router.get('/:id', authenticate, getDepartment);
router.post('/', authenticate, authorize('admin'), createDepartment);
router.put('/:id', authenticate, authorize('admin'), updateDepartment);
router.delete('/:id', authenticate, authorize('admin'), deleteDepartment);

export default router;
