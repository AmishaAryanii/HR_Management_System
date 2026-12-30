import { authenticate, authorize } from '../middleware/auth.js';
import { getEmployees, getEmployeesLite, getEmployee, createEmployee, updateEmployee, deleteEmployee, getEmployeeStats, updateUserRole, uploadProfilePhoto, updateSelf, getMyTeam } from '../controllers/employeeController.js';
import express from 'express';
import upload from '../middleware/upload.js';

const router = express.Router();

router.get('/stats', authenticate, authorize('admin'), getEmployeeStats);
router.get('/lite', authenticate, getEmployeesLite);
router.get('/my-team', authenticate, getMyTeam);
router.get('/', authenticate, getEmployees);
router.get('/:id', authenticate, getEmployee);
router.post('/', authenticate, authorize('admin'), upload.single('profilePhoto'), createEmployee);

// Self-update routes must be BEFORE /:id PUT to avoid :id catching 'profile'
router.put('/profile/photo', authenticate, upload.single('profilePhoto'), uploadProfilePhoto);
router.put('/profile', authenticate, updateSelf);

router.put('/:id/role', authenticate, authorize('admin'), updateUserRole);
router.put('/:id', authenticate, authorize('admin'), upload.single('profilePhoto'), updateEmployee);
router.delete('/:id', authenticate, authorize('admin'), deleteEmployee);

export default router;
