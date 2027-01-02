import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { taskAPI, employeeAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import TicketForm from './TicketForm';
import { STATUS_LABEL, STATUS_BADGE, PRIORITY_BADGE, fullName, ticketNo, nextStatuses } from './ticketUtils';

const toList = (v) => (typeof v === 'string' ? JSON.parse(v) : v || []);

export default function TaskDetail() {
  const { id } = useParams();
  const { user, userRole } = useAuth();
  const [task, setTask] = useState(null);
  const [error, setError] = useState('');
  const [employees, setEmployees] = useState([]);
  const [editOpen, setEditOpen] = useState(false);
  const [raiseOpen, setRaiseOpen] = useState(false);

  const canManage = userRole === 'admin' || userRole === 'manager';

  const load = useCallback(async () => {
    try {
      setTask((await taskAPI.getById(id)).data.data);
      setError('');
    } catch (err) { setError(err.response?.data?.message || 'Ticket load nahi hua'); }
  }, [id]);

  useEffect(() => { setTask(null); load(); }, [load]);

  useEffect(() => {
    if (!canManage) return;
    employeeAPI.getLite().then((res) => {
      const list = res.data.data || [];
      // Manager ki list mein sirf team aati hai, use khud ko bhi jodo
      const me = user?.employee;
      setEmployees(me && !list.some((p) => p.id === me.id) ? [me, ...list] : list);
    }).catch(() => toast.error('Employees load nahi hue'));
  }, [canManage, user]);

  const run = async (action, message) => {
    try { await action(); toast.success(message); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const download = async (file) => {
    try {
      const res = await taskAPI.download(id, file.filename);
      const url = URL.createObjectURL(res.data);
      const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
      a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Download nahi hua'); }
  };

  if (error) return <div className="card p-6"><p>{error}</p><Link to="/tasks" className="text-primary-600">Back to tickets</Link></div>;
  if (!task || String(task.id) !== id) return <div className="card p-6">Loading...</div>;

  const isAssignee = task.assignedTo === user?.employee?.id;
  const finished = ['verified', 'closed', 'cancelled'].includes(task.status);
  const attachments = toList(task.attachments);

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/tasks" className="text-sm text-primary-600">← Tickets</Link>
          <h1 className="page-title">{ticketNo(task)} · {task.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManage && <button onClick={() => setEditOpen(true)} className="btn-secondary">Edit</button>}
          {task.type === 'task' && <button onClick={() => setRaiseOpen(true)} className="btn-secondary">Raise Ticket</button>}
          {nextStatuses(task, userRole, isAssignee).map((s) => (
            <button key={s} onClick={() => run(() => taskAPI.updateStatus(task.id, { status: s }), 'Status updated')} className={s === 'cancelled' ? 'btn-secondary' : 'btn-primary'}>
              Mark {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-5">
            <h3 className="font-semibold mb-2">Description</h3>
            <p className="text-sm whitespace-pre-wrap break-words">{task.description || 'No description'}</p>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold mb-2">Attachments</h3>
            {attachments.map((f) => <button key={f.filename} onClick={() => download(f)} className="block text-sm text-primary-600 hover:underline">{f.name}</button>)}
            <input type="file" accept=".png,.jpg,.jpeg,.pdf" className="input-field mt-3"
              onChange={(e) => { const file = e.target.files[0]; e.target.value = ''; if (file) run(() => taskAPI.upload(task.id, file), 'File uploaded'); }} />
          </div>

          {task.type === 'task' && (
            <div className="card p-5">
              <h3 className="font-semibold mb-2">Ticket History</h3>
              {!task.tickets?.length && <p className="text-sm text-secondary-500">Is task par koi ticket nahi</p>}
              {task.tickets?.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 py-2 border-t border-gray-100 text-sm">
                  <span>{ticketNo(t)} · {t.title}</span>
                  <span className="flex items-center gap-2">{fullName(t.assignee)}<span className={`badge ${STATUS_BADGE[t.status]}`}>{STATUS_LABEL[t.status]}</span></span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5 space-y-3 text-sm h-fit">
          <div className="flex justify-between"><span className="text-secondary-500">Status</span><span className={`badge ${STATUS_BADGE[task.status]}`}>{STATUS_LABEL[task.status]}</span></div>
          <div className="flex justify-between"><span className="text-secondary-500">Priority</span><span className={`badge ${PRIORITY_BADGE[task.priority]}`}>{task.priority}</span></div>
          <div className="flex justify-between"><span className="text-secondary-500">Category</span><span>{task.category || '-'}</span></div>
          <div className="flex justify-between"><span className="text-secondary-500">Raised By</span><span>{fullName(task.assigner)}</span></div>
          <div className="flex justify-between"><span className="text-secondary-500">Assigned To</span><span>{fullName(task.assignee)}</span></div>
          <div className="flex justify-between"><span className="text-secondary-500">Due Date</span><span>{task.dueDate || '-'}</span></div>
          {canManage && !finished && (
            <div>
              <label className="label">Reassign</label>
              <select value="" className="input-field" onChange={(e) => { if (e.target.value) run(() => taskAPI.assign(task.id, e.target.value), 'Assigned'); }}>
                <option value="">Select employee</option>
                {employees.filter((p) => p.id !== task.assignedTo).map((p) => <option key={p.id} value={p.id}>{fullName(p)}</option>)}
              </select>
            </div>
          )}
        </div>
      </div>

      <TicketForm isOpen={editOpen} onClose={() => setEditOpen(false)} onSaved={load} task={task} />
      <TicketForm isOpen={raiseOpen} onClose={() => setRaiseOpen(false)} onSaved={load} parentTaskId={task.id} />
    </div>
  );
}
