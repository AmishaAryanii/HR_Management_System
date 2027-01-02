import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { taskAPI, employeeAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import Modal from '../../components/common/Modal';
import { CATEGORIES, fullName } from './ticketUtils';

const EMPTY = { title: '', description: '', priority: 'medium', category: 'IT', assignedTo: '', dueDate: '' };

// Naya task/ticket banane ya edit karne ka modal
export default function TicketForm({ isOpen, onClose, onSaved, task, parentTaskId }) {
  const { user, userRole } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [type, setType] = useState('ticket');
  const [file, setFile] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(task);
  const canPickType = !isEdit && !parentTaskId && userRole !== 'employee';
  const needsAssignee = !isEdit && (userRole === 'admin' || (userRole === 'manager' && type === 'task'));

  useEffect(() => {
    if (!isOpen) return;
    setForm(task ? {
      title: task.title, description: task.description || '', priority: task.priority,
      category: task.category || 'Other', assignedTo: '', dueDate: task.dueDate || '',
    } : EMPTY);
    setType(parentTaskId || userRole === 'employee' ? 'ticket' : 'task');
    setFile(null);
  }, [isOpen, task, parentTaskId, userRole]);

  useEffect(() => {
    if (!isOpen || !needsAssignee) return;
    employeeAPI.getLite()
      .then((res) => setEmployees(res.data.data || []))
      .catch(() => toast.error('Employees load nahi hue'));
  }, [isOpen, needsAssignee]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { assignedTo, ...fields } = form;
      const data = { ...fields, dueDate: fields.dueDate || null };
      if (isEdit) {
        await taskAPI.update(task.id, data);
      } else {
        const res = await taskAPI.create({ ...data, type, parentTaskId, ...(needsAssignee && { assignedTo }) });
        if (file) {
          await taskAPI.upload(res.data.data.id, file)
            .catch(() => toast.error('Ticket ban gaya, par file upload nahi hui'));
        }
      }
      toast.success(isEdit ? 'Updated' : 'Created');
      onClose();
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const title = isEdit ? 'Edit' : parentTaskId || type === 'ticket' ? 'Raise Ticket' : 'New Task';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <form onSubmit={submit} className="space-y-4">
        {canPickType && (
          <div>
            <label className="label">Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="input-field">
              <option value="task">Task (kaam dena)</option>
              <option value="ticket">Ticket (problem raise karna)</option>
            </select>
          </div>
        )}
        <div><label className="label">Title *</label><input value={form.title} onChange={set('title')} className="input-field" maxLength={200} required /></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="label">Category</label><select value={form.category} onChange={set('category')} className="input-field">{[...new Set([...CATEGORIES, form.category])].map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label">Priority</label><select value={form.priority} onChange={set('priority')} className="input-field">{['low', 'medium', 'high', 'urgent'].map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
          {needsAssignee && (
            <div>
              <label className="label">Assign To *</label>
              <select value={form.assignedTo} onChange={set('assignedTo')} className="input-field" required>
                <option value="">Select employee</option>
                {employees.filter((p) => type === 'ticket' || p.id !== user?.employee?.id).map((p) => <option key={p.id} value={p.id}>{fullName(p)}</option>)}
              </select>
            </div>
          )}
          {userRole !== 'employee' && <div><label className="label">Due Date</label><input type="date" value={form.dueDate} onChange={set('dueDate')} className="input-field" /></div>}
        </div>
        <div><label className="label">Description</label><textarea value={form.description} onChange={set('description')} className="input-field" rows={3} /></div>
        {!isEdit && (
          <div><label className="label">Attachment (PNG, JPG, PDF, max 5 MB)</label><input type="file" accept=".png,.jpg,.jpeg,.pdf" onChange={(e) => setFile(e.target.files[0] || null)} className="input-field" /></div>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
