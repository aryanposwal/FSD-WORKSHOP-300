import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Check, X, Ban, Trash2 } from 'lucide-react';
import api, { formatDate, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

const Leaves = () => {
  const { user, isManager, refreshUser } = useAuth();
  const toast = useToast();

  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    employee: '',
    leaveType: 'Annual',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/leaves', {
        params: {
          status: statusFilter || undefined,
          leaveType: typeFilter || undefined,
        },
      });
      setLeaves(data.leaves || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isManager) return;
    api.get('/employees').then((res) => setEmployees(res.data.employees || [])).catch(() => {});
  }, [isManager]);

  const handleApply = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/leaves', form);
      toast.success('Leave request submitted.');
      setModalOpen(false);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const { data } = await api.patch(`/leaves/${id}/status`, { status });
      toast.success(data.message);
      load();
      refreshUser();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/leaves/${id}`);
      toast.success('Leave record deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const balances = user?.employee?.leaveBalance;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Leave Management</h1>
          <p className="page-subtitle">Apply for leave, track balances, and review team requests.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setForm({
              employee: user?.employee?._id || employees[0]?._id || '',
              leaveType: 'Annual',
              startDate: new Date().toISOString().slice(0, 10),
              endDate: new Date().toISOString().slice(0, 10),
              reason: '',
            });
            setError('');
            setModalOpen(true);
          }}
        >
          <Plus size={16} /> Apply Leave
        </button>
      </div>

      {balances ? (
        <div className="balance-pills" style={{ marginBottom: '18px' }}>
          <div className="balance-pill">
            <div className="balance-pill-label">Annual Balance</div>
            <div className="balance-pill-value">{balances.annual ?? 0} days</div>
          </div>
          <div className="balance-pill">
            <div className="balance-pill-label">Sick Balance</div>
            <div className="balance-pill-value">{balances.sick ?? 0} days</div>
          </div>
          <div className="balance-pill">
            <div className="balance-pill-label">Casual Balance</div>
            <div className="balance-pill-value">{balances.casual ?? 0} days</div>
          </div>
        </div>
      ) : null}

      <div className="card">
        <div className="toolbar">
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <select className="select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            <option value="Annual">Annual</option>
            <option value="Sick">Sick</option>
            <option value="Casual">Casual</option>
            <option value="Unpaid">Unpaid</option>
          </select>
        </div>

        {loading ? (
          <div className="loading-inline"><div className="spinner" /> Loading leaves...</div>
        ) : leaves.length === 0 ? (
          <EmptyState title="No leave requests found" description="Submitted leave requests will appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Type</th>
                  <th>Period</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((l) => (
                  <tr key={l._id}>
                    <td>
                      <div className="cell-title">
                        {l.employee ? `${l.employee.firstName} ${l.employee.lastName}` : '—'}
                      </div>
                      <div className="cell-sub">{l.employee?.department?.name || l.employee?.employeeCode}</div>
                    </td>
                    <td><span className="badge badge-primary">{l.leaveType}</span></td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                      {formatDate(l.startDate)} → {formatDate(l.endDate)}
                    </td>
                    <td><strong>{l.days}</strong></td>
                    <td style={{ maxWidth: 260, fontSize: 13, color: 'var(--text-secondary)' }}>{l.reason}</td>
                    <td><StatusBadge status={l.status} /></td>
                    <td>
                      <div className="actions-cell">
                        {isManager && l.status === 'Pending' ? (
                          <>
                            <button
                              type="button"
                              className="icon-btn icon-btn-success"
                              title="Approve"
                              onClick={() => handleStatusChange(l._id, 'Approved')}
                            >
                              <Check size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-danger"
                              title="Reject"
                              onClick={() => handleStatusChange(l._id, 'Rejected')}
                            >
                              <X size={16} />
                            </button>
                          </>
                        ) : null}
                        {!isManager && l.status === 'Pending' ? (
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            title="Cancel request"
                            onClick={() => handleStatusChange(l._id, 'Cancelled')}
                          >
                            <Ban size={15} />
                          </button>
                        ) : null}
                        {isManager ? (
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            title="Delete"
                            onClick={() => handleDelete(l._id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Apply for Leave"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="leave-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit Request'}
            </button>
          </>
        }
      >
        <form id="leave-form" className="form-grid" onSubmit={handleApply}>
          {error ? <div className="error-inline form-group full">{error}</div> : null}
          {isManager ? (
            <div className="form-group full">
              <label className="form-label">Employee *</label>
              <select className="select" value={form.employee} onChange={(e) => setForm({ ...form, employee: e.target.value })} required>
                <option value="">Select employee</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="form-group full">
            <label className="form-label">Leave Type *</label>
            <select className="select" value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
              <option value="Annual">Annual Leave</option>
              <option value="Sick">Sick Leave</option>
              <option value="Casual">Casual Leave</option>
              <option value="Unpaid">Unpaid Leave</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Start Date *</label>
            <input type="date" className="input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">End Date *</label>
            <input type="date" className="input" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
          </div>
          <div className="form-group full">
            <label className="form-label">Reason *</label>
            <textarea className="textarea" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Briefly describe your reason..." required />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Leaves;
