import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlineClipboardList, HiOutlineCheckCircle, HiOutlineClock } from 'react-icons/hi';
import { taskAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import DataTable from '../../components/common/DataTable';
import StatCard from '../../components/common/StatCard';
import TicketForm from './TicketForm';
import { STATUS_LABEL, STATUS_BADGE, PRIORITY_BADGE, fullName, ticketNo } from './ticketUtils';

export default function TaskPage() {
  const { userRole } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [query, setQuery] = useState({ page: 1, limit: 10, search: '', type: '', status: '', priority: '' });
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const fetchRows = useCallback(async () => {
    try {
      const res = await taskAPI.getAll(query);
      setRows(res.data.data || []);
      setPagination({ ...res.data.pagination, pageSize: query.limit });
    } catch { toast.error('Failed to load tickets'); }
    finally { setLoading(false); }
  }, [query]);

  // Cards ke liye poori ginti (sirf current page ki nahi)
  const fetchCounts = useCallback(async () => {
    const count = async (status) => (await taskAPI.getAll({ status, limit: 1 })).data.pagination.total;
    try {
      const [assigned, inProgress, completed, verified, closed] = await Promise.all(
        ['assigned', 'in_progress', 'completed', 'verified', 'closed'].map(count)
      );
      setCounts({ open: assigned, inProgress, done: completed + verified + closed });
    } catch { setCounts({}); }
  }, []);

  useEffect(() => { fetchRows(); }, [fetchRows]);
  useEffect(() => { fetchCounts(); }, [fetchCounts]);

  const filter = (key) => (e) => setQuery((q) => ({ ...q, page: 1, [key]: e.target.value }));

  const columns = [
    { header: 'No.', render: (r) => ticketNo(r) },
    { header: 'Title', accessor: 'title' },
    { header: 'Raised By', render: (r) => fullName(r.assigner) },
    { header: 'Assigned To', render: (r) => fullName(r.assignee) },
    { header: 'Priority', render: (r) => <span className={`badge ${PRIORITY_BADGE[r.priority]}`}>{r.priority}</span> },
    { header: 'Status', render: (r) => <span className={`badge ${STATUS_BADGE[r.status]}`}>{STATUS_LABEL[r.status]}</span> },
    { header: 'Due Date', render: (r) => r.dueDate || '-' },
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Tickets</h1><p className="page-subtitle">Tasks aur tickets</p></div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <HiOutlinePlus className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-1.5" /> {userRole === 'employee' ? 'Raise Ticket' : 'New'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 mb-6 sm:mb-8">
        <StatCard icon={HiOutlineClipboardList} label="Open" value={counts.open} color="primary" />
        <StatCard icon={HiOutlineClock} label="In Progress" value={counts.inProgress} color="warning" />
        <StatCard icon={HiOutlineCheckCircle} label="Completed" value={counts.done} color="success" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <select value={query.type} onChange={filter('type')} className="input-field"><option value="">All types</option><option value="task">Tasks</option><option value="ticket">Tickets</option></select>
        <select value={query.status} onChange={filter('status')} className="input-field"><option value="">All status</option>{Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select value={query.priority} onChange={filter('priority')} className="input-field"><option value="">All priority</option>{Object.keys(PRIORITY_BADGE).map((p) => <option key={p} value={p}>{p}</option>)}</select>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        serverPagination
        pagination={pagination}
        onPageChange={(page, limit) => setQuery((q) => ({ ...q, page, limit }))}
        onSearchChange={(search) => setQuery((q) => ({ ...q, page: 1, search }))}
        onRowClick={(r) => navigate(`/tasks/${r.id}`)}
        emptyMessage="Abhi koi ticket nahi hai"
      />

      <TicketForm isOpen={modalOpen} onClose={() => setModalOpen(false)} onSaved={() => { fetchRows(); fetchCounts(); }} />
    </div>
  );
}
