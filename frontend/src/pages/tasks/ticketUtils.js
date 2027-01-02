export const STATUS_LABEL = { assigned: 'Assigned', in_progress: 'In Progress', completed: 'Completed', verified: 'Verified', closed: 'Closed', cancelled: 'Cancelled' };
export const STATUS_BADGE = { assigned: 'badge-info', in_progress: 'badge-warning', completed: 'badge-success', verified: 'badge-success', closed: 'badge-secondary', cancelled: 'badge-danger' };
export const PRIORITY_BADGE = { urgent: 'badge-danger', high: 'badge-warning', medium: 'badge-info', low: 'badge-secondary' };
export const CATEGORIES = ['IT', 'Admin', 'HR', 'Accounts', 'Other'];

export const fullName = (p) => (p ? `${p.firstName} ${p.lastName}` : '-');
export const ticketNo = (t) => `${t.type === 'ticket' ? 'TKT' : 'TSK'}-${String(t.id).padStart(4, '0')}`;

// Backend ke rules jaisa hi: sirf sahi buttons dikhane ke liye
const NEXT = {
  assigned: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: ['verified', 'in_progress'],
  verified: ['closed', 'in_progress'],
  closed: ['in_progress'],
  cancelled: [],
};

export function nextStatuses(task, role, isAssignee) {
  if (role === 'employee' && !isAssignee) return [];
  const list = NEXT[task.status] || [];
  if (role === 'admin' || (role === 'manager' && !isAssignee)) return list;
  if (['verified', 'closed'].includes(task.status)) return [];
  return list.filter((s) => s === 'in_progress' || s === 'completed');
}
