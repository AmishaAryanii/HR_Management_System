import path from 'path';
import db from '../models/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { TICKET_DIR } from '../middleware/ticketUpload.js';
import { getVisibleIds } from './taskController.js';

const { Task } = db;
const toList = (value) => (typeof value === 'string' ? JSON.parse(value) : value || []);

export const loadTicket = asyncHandler(async (req, res, next) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Ticket not found' });

  if (req.user.role !== 'admin') {
    const ids = await getVisibleIds(req.user);
    if (!ids.includes(task.assignedTo) && !ids.includes(task.assignedBy)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
  }
  req.task = task;
  next();
});

export const addAttachment = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'Only PNG, JPG or PDF allowed' });

  const file = { filename: req.file.filename, name: req.file.originalname, uploadedAt: new Date() };
  await req.task.update({ attachments: [...toList(req.task.attachments), file] });
  res.status(201).json({ success: true, data: file });
});

export const downloadAttachment = asyncHandler(async (req, res) => {
  const file = toList(req.task.attachments).find((f) => f.filename === req.params.filename);
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });
  res.download(path.join(TICKET_DIR, file.filename), file.name);
});
