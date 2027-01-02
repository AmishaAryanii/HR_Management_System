import { authenticate, authorize } from '../middleware/auth.js';
import { getTasks, getTask, createTask, updateTask, updateTaskStatus, deleteTask , assignTask} from '../controllers/taskController.js';
import express from 'express';

const router = express.Router();

router.get('/', authenticate, getTasks);
router.get('/:id', authenticate, getTask);
router.post('/', authenticate, authorize('admin', 'manager', 'employee'), createTask);
router.put('/:id', authenticate, authorize('admin', 'manager'), updateTask);
router.put('/:id/status', authenticate, authorize('admin', 'manager', 'employee'), updateTaskStatus);
router.delete('/:id', authenticate, authorize('admin'), deleteTask);
router.put('/:id/assign', authenticate, authorize('admin', 'manager'), assignTask);

export default router;
