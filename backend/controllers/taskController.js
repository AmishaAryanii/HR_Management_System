import db from '../models/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { notifyUser } from '../services/notify.js';

const { Task, Employee, ActivityLog, Department, Sequelize } = db;

const { Op } = Sequelize;

const PEOPLE = ['id', 'firstName', 'lastName', 'employeeId'];
const include = [
  { association: 'assignee', attributes: PEOPLE },
  { association: 'assigner', attributes: PEOPLE },
  { association: 'department', attributes: ['id', 'name'] },
];
const EDITABLE_FIELDS = ['title', 'description', 'priority', 'dueDate', 'category', 'departmentId'];
const EMPLOYEE_STATUSES = ['in_progress', 'completed'];
const NEXT_STATUS = {
  assigned: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: ['verified', 'in_progress'],
  verified: ['closed', 'in_progress'],
  closed: ['in_progress'],
  cancelled: [],
};

const fail = (res, code, message) => res.status(code).json({ success: false, message });

// employee: khud, manager: khud + team
const getVisibleIds = async (user) => {
  const emp = await Employee.findOne({ where: { userId: user.id } });
  if (!emp) return [];
  if (user.role !== 'manager') return [emp.id];
  const team = await Employee.findAll({ where: { reportingManagerId: emp.id }, attributes: ['id'] });
  return [emp.id, ...team.map((m) => m.id)];
};

const canSee = (user, task, ids) =>
  user.role === 'admin' || ids.includes(task.assignedTo) || ids.includes(task.assignedBy);

const notify = async (employeeId, type, title, message, taskId) => {
  const emp = await Employee.findByPk(employeeId, { include: [{ association: 'user' }] });
  if (emp?.user) {
    await notifyUser({ userId: emp.user.id, employeeId: emp.id, type, title, message, actionUrl: `/tasks/${taskId}` });
  }
};

const getTasks = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, priority, type, assignedTo, assignedBy, departmentId, search } = req.query;
  const where = {};
  for (const [key, value] of Object.entries({ status, priority, type, assignedTo, assignedBy, departmentId })) {
    if (value) where[key] = value;
  }
  if (search) where.title = { [Op.like]: `%${search}%` };

  if (req.user.role !== 'admin') {
    const ids = await getVisibleIds(req.user);
    where[Op.and] = [{ [Op.or]: [{ assignedTo: ids }, { assignedBy: ids }] }];
  }

  const { count, rows } = await Task.findAndCountAll({
    where,
    include,
    order: [['createdAt', 'DESC']],
    limit: Number(limit),
    offset: (page - 1) * limit,
  });

  res.json({
    success: true,
    data: rows,
    pagination: { total: count, page: Number(page), limit: Number(limit), totalPages: Math.ceil(count / limit) },
  });
});

const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.params.id, {
    include: [...include, { association: 'tickets', include: [{ association: 'assignee', attributes: PEOPLE }] }],
  });
  if (!task) return fail(res, 404, 'Ticket not found');
  if (!canSee(req.user, task, await getVisibleIds(req.user))) return fail(res, 403, 'Not authorized to view this ticket');
  res.json({ success: true, data: task });
});

const createTask = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ where: { userId: req.user.id } });
  if (!emp) return fail(res, 404, 'Employee not found');

  const { title, description, priority, dueDate, category, parentTaskId } = req.body;
  let { assignedTo } = req.body;
  const { role } = req.user;
  const type = role === 'employee' || req.body.type === 'ticket' ? 'ticket' : 'task';
  const ids = await getVisibleIds(req.user);

  if (!title?.trim()) return fail(res, 400, 'Title required');

  if (parentTaskId) {
    const parent = await Task.findByPk(parentTaskId);
    if (!parent || !canSee(req.user, parent, ids)) return fail(res, 403, 'Invalid parent task');
  }

  // Ticket: employee ka manager ko, manager ka admin ko
  if (type === 'ticket' && role !== 'admin') {
    assignedTo = role === 'employee' ? emp.reportingManagerId : null;
    if (!assignedTo) {
      const admin = await Employee.findOne({ include: [{ association: 'user', where: { role: 'admin' } }] });
      assignedTo = admin?.id;
    }
  }

  if (!assignedTo || !(await Employee.findByPk(assignedTo))) return fail(res, 400, 'Valid assignee required');
  if (type === 'task' && role === 'manager' && !ids.includes(Number(assignedTo))) {
    return fail(res, 403, 'Assign only within your team');
  }
  if (type === 'task' && role === 'admin' && Number(assignedTo) === emp.id) {
    return fail(res, 400, 'Admin cannot assign tasks to themselves');
  }

  const task = await Task.create({
    title, description, priority, category, type, assignedTo,
    parentTaskId: parentTaskId || null,
    dueDate: role === 'employee' ? null : dueDate || null,
    assignedBy: emp.id,
    departmentId: emp.departmentId,
  });

  await notify(task.assignedTo, 'task_assigned', `New ${type} assigned`, `You have been assigned: ${title}`, task.id);
  res.status(201).json({ success: true, message: `${type === 'ticket' ? 'Ticket' : 'Task'} created successfully`, data: task });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) return fail(res, 404, 'Ticket not found');
  if (!canSee(req.user, task, await getVisibleIds(req.user))) return fail(res, 403, 'Not authorized to update this ticket');

  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (req.body[field] !== undefined) data[field] = req.body[field];
  }
  await task.update(data);
  res.json({ success: true, message: 'Ticket updated', data: task });
});

const assignTask = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) return fail(res, 404, 'Ticket not found');

  const assignee = await Employee.findByPk(req.body.assignedTo || 0);
  if (!assignee) return fail(res, 400, 'Employee not found');

  if (req.user.role === 'manager') {
    const ids = await getVisibleIds(req.user);
    if (!canSee(req.user, task, ids) || !ids.includes(assignee.id)) return fail(res, 403, 'You can assign only within your team');
  }
  if (['verified', 'closed', 'cancelled'].includes(task.status)) return fail(res, 400, 'This ticket is already finished');

  await task.update({ assignedTo: assignee.id, status: 'assigned', progress: 0, completedAt: null });
  await notify(assignee.id, 'task_assigned', 'Ticket assigned', `You have been assigned: ${task.title}`, task.id);
  res.json({ success: true, message: 'Ticket assigned', data: task });
});

const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) return fail(res, 404, 'Ticket not found');

  const { role } = req.user;
  const emp = await Employee.findOne({ where: { userId: req.user.id } });
  const isAssignee = Boolean(emp) && task.assignedTo === emp.id;

  if (role === 'employee' && !isAssignee) return fail(res, 403, 'Not authorized to update this ticket');
  if (role === 'manager' && !canSee(req.user, task, await getVisibleIds(req.user))) {
    return fail(res, 403, 'Not authorized to update this ticket');
  }

  const { status, progress } = req.body;
  const next = Number(progress) === 100 ? 'completed' : status || task.status;

  if (next !== task.status) {
    if (!NEXT_STATUS[task.status].includes(next)) return fail(res, 400, `Cannot change ${task.status} to ${next}`);
    // Assignee (admin ke alawa) apna kaam khud verify ya reopen nahi kar sakta
    const limited = role === 'employee' || (role !== 'admin' && isAssignee);
    const reopening = ['verified', 'closed'].includes(task.status);
    if (limited && (!EMPLOYEE_STATUSES.includes(next) || reopening)) return fail(res, 403, 'You are not allowed to set this status');
  }

  const data = { status: next };
  if (progress !== undefined) data.progress = progress;
  if (next !== task.status) {
    if (next === 'completed') data.completedAt = new Date();
    if (next === 'verified') { data.verifiedBy = req.user.id; data.verifiedAt = new Date(); }
    if (next === 'in_progress') { data.completedAt = null; data.verifiedBy = null; data.verifiedAt = null; }
  }
  const changed = next !== task.status;
  await task.update(data);

  if (changed && next === 'completed') {
    await notify(task.assignedBy, 'task_completed', 'Work completed', `"${task.title}" has been marked as completed`, task.id);
  } else if (changed && next === 'verified') {
    await notify(task.assignedTo, 'task_completed', 'Work verified', `"${task.title}" has been verified`, task.id);
  }

  res.json({ success: true, message: 'Task status updated', data: task });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
  await task.destroy();
  res.json({ success: true, message: 'Task deleted' });
});

export { getTasks, getTask, createTask, updateTask, assignTask, updateTaskStatus, deleteTask, getVisibleIds };
