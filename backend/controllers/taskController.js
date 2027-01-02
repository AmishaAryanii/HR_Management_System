import db from '../models/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { notifyUser } from '../services/notify.js';

const { Task, Employee, ActivityLog, Department, Sequelize } = db;
const EMPLOYEE_STATUSES = ['in_progress', 'completed'];
const EDITABLE_FIELDS = ['title', 'description', 'priority', 'dueDate', 'assignedTo', 'departmentId'];
const { Op } = Sequelize;

const getVisibleIds = async (user) => {
  const emp = await Employee.findOne({ where: { userId: user.id } });
  if (!emp) return [];
  if (user.role !== 'manager') return [emp.id];
  const team = await Employee.findAll({ where: { reportingManagerId: emp.id }, attributes: ['id'] });
  return [emp.id, ...team.map((m) => m.id)];
};
const getTasks = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, priority, assignedTo, assignedBy, departmentId, search } = req.query;
  const offset = (page - 1) * limit;
  const where = {};

  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (assignedTo) where.assignedTo = assignedTo;
  if (assignedBy) where.assignedBy = assignedBy;
  if (departmentId) where.departmentId = departmentId;
  if (search) where.title = { [Op.like]: `%${search}%` };

    if (req.user.role !== 'admin') {
    const ids = await getVisibleIds(req.user);
    where[Op.and] = [{ [Op.or]: [{ assignedTo: ids }, { assignedBy: ids }] }];
  }



  const { count, rows } = await Task.findAndCountAll({
    where,
    include: [
      { model: Employee, as: 'assignee', attributes: ['id', 'firstName', 'lastName', 'employeeId'] },
      { model: Employee, as: 'assigner', attributes: ['id', 'firstName', 'lastName', 'employeeId'] },
      { model: Department, as: 'department', attributes: ['id', 'name'] }
    ],
    order: [['createdAt', 'DESC']],
    limit: parseInt(limit),
    offset: parseInt(offset)
  });

  res.json({ success: true, data: rows, pagination: { total: count, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(count / limit) } });
});

const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.params.id, {
  include: [
    { association: 'assignee', attributes: ['id', 'firstName', 'lastName', 'employeeId'] },
    { association: 'assigner', attributes: ['id', 'firstName', 'lastName', 'employeeId'] },
    { association: 'department', attributes: ['id', 'name'] },
  ],
});
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

  if (req.user.role !== 'admin') {
    const ids = await getVisibleIds(req.user);
    if (!ids.includes(task.assignedTo) && !ids.includes(task.assignedBy)) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this task' });
    }
  }

  res.json({ success: true, data: task });
});

const createTask = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ where: { userId: req.user.id } });
  if (!emp) return res.status(404).json({ success: false, message: 'Employee not found' });

  const { title, description, priority, dueDate, category } = req.body;
  let { assignedTo } = req.body;

  // Employee assign nahi kar sakta: ticket manager ya admin ke paas jayega
  if (req.user.role === 'employee') {
    assignedTo = emp.reportingManagerId;
    if (!assignedTo) {
      const admin = await Employee.findOne({ include: [{ association: 'user', where: { role: 'admin' } }] });
      assignedTo = admin?.id;
    }
  }

  if (!assignedTo) return res.status(400).json({ success: false, message: 'Assignee required' });

  if (req.user.role === 'admin' && Number(assignedTo) === emp.id) {
    return res.status(400).json({ success: false, message: 'Admin cannot assign tasks to themselves. Please assign to another employee.' });
  }

  const task = await Task.create({ title, description, priority, assignedTo, dueDate, category, assignedBy: emp.id, departmentId: emp.departmentId });

  const assignee = await Employee.findByPk(assignedTo, { include: [{ association: 'user' }] });
  if (assignee?.user) {
    await notifyUser({
      userId: assignee.user.id,
      employeeId: assignee.id,
      type: 'task_assigned',
      title: 'New Ticket Assigned',
      message: `You have been assigned: ${title}`,
      actionUrl: `/tasks/${task.id}`,
    });
  }

  res.status(201).json({ success: true, message: 'Ticket created successfully', data: task });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

  // Role-based authorization for task update
  if (req.user.role === 'employee') {
    const emp = await Employee.findOne({ where: { userId: req.user.id } });
    if (!emp || task.assignedTo !== emp.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this task' });
    }
  } else if (req.user.role === 'manager') {
    const emp = await Employee.findOne({ where: { userId: req.user.id } });
    if (emp) {
      const subordinates = await Employee.findAll({ where: { reportingManagerId: emp.id }, attributes: ['id'] });
      const subIds = subordinates.map(s => s.id);
      if (task.assignedTo !== emp.id && task.assignedBy !== emp.id && !subIds.includes(task.assignedTo) && !subIds.includes(task.assignedBy)) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this task' });
      }
    }
  }
  // Admin can update any task

const data = {};
for (const field of EDITABLE_FIELDS) {
  if (___ !== undefined) data[field] = ___;
}
await task.update(___);
  res.json({ success: true, message: 'Task updated', data: task });
});

const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

  // Role-based authorization for task status update
  // Employees can only update their own tasks, managers can update team tasks, admins can update any
  if (req.user.role === 'employee') {
    const emp = await Employee.findOne({ where: { userId: req.user.id } });
    if (!emp || task.assignedTo !== emp.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this task status' });
    }
  } else if (req.user.role === 'manager') {
    const emp = await Employee.findOne({ where: { userId: req.user.id } });
    if (emp) {
      const subordinates = await Employee.findAll({ where: { reportingManagerId: emp.id }, attributes: ['id'] });
      const subIds = subordinates.map(s => s.id);
      if (task.assignedTo !== emp.id && !subIds.includes(task.assignedTo)) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this task status' });
      }
    }
  }

  const { status, progress } = req.body;
  if(req.user.role == 'employee' && !EMPLOYEE_STATUSES.includes(status)){
     return res.status(403).json({
    success: false,
    message: 'You are not allowed to set this status',
  });
  } 
  const updateData = { status };
  if (progress !== undefined) updateData.progress = progress;
  if (status === 'completed') { updateData.completedAt = new Date(); }
  if (status === 'verified') { updateData.verifiedBy = req.user.id; updateData.verifiedAt = new Date(); }
  if (progress === 100) { updateData.status = 'completed'; updateData.completedAt = new Date(); }

  await task.update(updateData);

  // Notifications based on status changes
  if (task.status === 'completed') {
    const assigner = await Employee.findByPk(task.assignedBy, { include: [{ association: 'user' }] });
    if (assigner?.user) {
      await notifyUser({
        userId: assigner.user.id,
        employeeId: assigner.id,
        type: 'task_completed',
        title: 'Task Completed',
        message: `Task "${task.title}" has been marked as completed`,
        actionUrl: `/tasks/${task.id}`
      });
    }
  } else if (task.status === 'verified') {
    const assignee = await Employee.findByPk(task.assignedTo, { include: [{ association: 'user' }] });
    if (assignee?.user) {
      await notifyUser({
        userId: assignee.user.id,
        employeeId: assignee.id,
        type: 'task_completed',
        title: 'Task Verified',
        message: `Task "${task.title}" has been verified and closed.`,
        actionUrl: `/tasks/${task.id}`
      });
    }
  }

  res.json({ success: true, message: 'Task status updated', data: task });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
  await task.destroy();
  res.json({ success: true, message: 'Task deleted' });
});

const assignTask = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Ticket not found' });

  const assignee = await Employee.findByPk(req.body.assignedTo || 0, { include: [{ association: 'user' }] });
  if (!assignee) return res.status(400).json({ success: false, message: 'Employee not found' });

  if (req.user.role === 'manager') {
    const ids = await getVisibleIds(req.user);
    const ownTicket = ids.includes(task.assignedTo) || ids.includes(task.assignedBy);
    if (!ownTicket || !ids.includes(assignee.id)) {
      return res.status(403).json({ success: false, message: 'You can assign only within your team' });
    }
  }

  if (['verified', 'closed', 'cancelled'].includes(task.status)) {
    return res.status(400).json({ success: false, message: 'This ticket is already finished' });
  }

  await task.update({ assignedTo: assignee.id, status: 'assigned', progress: 0, completedAt: null });

  if (assignee.user) {
    await notifyUser({
      userId: assignee.user.id,
      employeeId: assignee.id,
      type: 'task_assigned',
      title: 'Ticket Assigned',
      message: `You have been assigned: ${task.title}`,
      actionUrl: `/tasks/${task.id}`,
    });
  }

  res.json({ success: true, message: 'Ticket assigned', data: task });
});
export { getTasks, getTask, createTask, updateTask, updateTaskStatus, deleteTask ,assignTask};
