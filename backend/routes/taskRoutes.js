import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { getTasks, getTask, createTask, updateTask, assignTask, updateTaskStatus, deleteTask } from '../controllers/taskController.js';
import { loadTicket, addAttachment, downloadAttachment } from '../controllers/attachmentController.js';
import { ticketUpload } from '../middleware/ticketUpload.js';

const router = express.Router();

router.get('/', authenticate, getTasks);
router.get('/:id', authenticate, getTask);
router.post('/', authenticate, authorize('admin', 'manager', 'employee'), createTask);
router.put('/:id', authenticate, authorize('admin', 'manager'), updateTask);
router.put('/:id/assign', authenticate, authorize('admin', 'manager'), assignTask);
router.put('/:id/status', authenticate, authorize('admin', 'manager', 'employee'), updateTaskStatus);
router.delete('/:id', authenticate, authorize('admin'), deleteTask);
router.post('/:id/attachments', authenticate, loadTicket, ticketUpload, addAttachment);
router.get('/:id/attachments/:filename', authenticate, loadTicket, downloadAttachment);

export default router;
