import React, { useEffect, useState, useCallback } from 'react';
import { LogIn, LogOut, Plus, Trash2, Clock, CheckCircle2, AlertTriangle, CalendarOff } from 'lucide-react';
import api, { formatDate, formatTime, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

const Attendance = () => {
  const { isManager } = useAuth();
  const toast = useToast();

  const today = new Date().toISOString().slice(0, 10);
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ total: 0, present: 0, late: 0, halfDay: 0, absent: 0, onLeave: 0 });
  const [todayStatus, setTodayStatus] = useState({ linked: false, record: null });
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);

  const [dateFilter, setDateFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState(today.slice(0, 7));
  const [statusFilter, setStatusFilter] = useState('');
  const [empFilter, setEmpFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    employee: '',
    date: today,
    status: 'Present',
    checkInTime: '09:05',
    checkOutTime: '18:00',
    notes: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [attRes, todayRes] = await Promise.all([
        api.get('/attendance', {
          params: {
            date: dateFilter || undefined,
            month: !dateFilter ? monthFilter || undefined : undefined,
            status: statusFilter || undefined,
            employee: isManager ? empFilter || undefined : undefined,
          },
        }),
        api.get('/attendance/today-status'),
      ]);
      setRecords(attRes.data.records || []);
      setSummary(attRes.data.summary || { total: 0, present: 0, late: 0, halfDay: 0, absent: 0, onLeave: 0 });
      setTodayStatus(todayRes.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [dateFilter, monthFilter, statusFilter, empFilter, isManager, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!isManager) return;
    api.get('/employees').then((res) => setEmployees(res.data.employees || [])).catch(() => {});
  }, [isManager]);

  const handleCheckIn = async () => {
    setPunching(true);
    try {
      const { data } = await api.post('/attendance/check-in');
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPunching(false);
    }
  };

  const handleCheckOut = async () => {
    setPunching(true);
    try {
      const { data } = await api.post('/attendance/check-out');
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPunching(false);
    }
  };

  const handleMarkSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/attendance', form);
      toast.success('Attendance saved.');
      setModalOpen(false);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/attendance/${id}`);
      toast.success('Record removed.');
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const myRec = todayStatus.record;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Attendance</h1>
          <p className="page-subtitle">Daily check-in/out logs and shift tracking.</p>
        </div>
        {isManager ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setForm({
                employee: employees[0]?._id || '',
                date: today,
                status: 'Present',
                checkInTime: '09:05',
                checkOutTime: '18:00',
                notes: '',
              });
              setError('');
              setModalOpen(true);
            }}
          >
            <Plus size={16} /> Mark Attendance
          </button>
        ) : null}
      </div>

      {todayStatus.linked ? (
        <div className="check-banner">
          <div>
            <h3>Today ({formatDate(today)})</h3>
            <p>
              {!myRec?.checkIn
                ? 'Ready to start your shift? Check in to record attendance.'
                : !myRec?.checkOut
                  ? `Checked in at ${formatTime(myRec.checkIn)} — Status: ${myRec.status}`
                  : `Checked in ${formatTime(myRec.checkIn)} • Checked out ${formatTime(myRec.checkOut)} • ${myRec.workHours} hrs`}
            </p>
          </div>
          <div>
            {!myRec?.checkIn ? (
              <button type="button" className="btn" style={{ background: '#fff', color: 'var(--primary)' }} onClick={handleCheckIn} disabled={punching}>
                <LogIn size={16} /> {punching ? 'Checking in...' : 'Check In'}
              </button>
            ) : !myRec?.checkOut ? (
              <button type="button" className="btn" style={{ background: '#fff', color: 'var(--danger)' }} onClick={handleCheckOut} disabled={punching}>
                <LogOut size={16} /> {punching ? 'Checking out...' : 'Check Out'}
              </button>
            ) : (
              <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', padding: '7px 12px', fontSize: 12 }}>
                Completed
              </span>
            )}
          </div>
        </div>
      ) : null}

      <div className="stats-grid">
        <StatCard label="Present" value={summary.present} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Late" value={summary.late} icon={AlertTriangle} tone="amber" />
        <StatCard label="Absent" value={summary.absent} icon={Clock} tone="rose" />
        <StatCard label="On Leave" value={summary.onLeave} icon={CalendarOff} tone="sky" />
      </div>

      <div className="card">
        <div className="toolbar">
          <input
            type="date"
            className="input"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            title="Filter by exact date"
          />
          {!dateFilter ? (
            <input
              type="month"
              className="input"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              title="Filter by month"
            />
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDateFilter('')}>
              Clear date
            </button>
          )}
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Present">Present</option>
            <option value="Late">Late</option>
            <option value="Half Day">Half Day</option>
            <option value="Absent">Absent</option>
            <option value="On Leave">On Leave</option>
          </select>
          {isManager ? (
            <select className="select" value={empFilter} onChange={(e) => setEmpFilter(e.target.value)}>
              <option value="">All Employees</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.firstName} {emp.lastName} ({emp.employeeCode})
                </option>
              ))}
            </select>
          ) : null}
        </div>

        {loading ? (
          <div className="loading-inline"><div className="spinner" /> Loading attendance...</div>
        ) : records.length === 0 ? (
          <EmptyState title="No attendance records found" description="Try another date or month filter." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Employee</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Work Hours</th>
                  <th>Status</th>
                  {isManager ? <th>Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec._id}>
                    <td style={{ whiteSpace: 'nowrap', fontWeight: 500 }}>{formatDate(rec.date)}</td>
                    <td>
                      <div className="cell-title">
                        {rec.employee ? `${rec.employee.firstName} ${rec.employee.lastName}` : '—'}
                      </div>
                      <div className="cell-sub">{rec.employee?.department?.name || rec.employee?.employeeCode}</div>
                    </td>
                    <td>{formatTime(rec.checkIn)}</td>
                    <td>{formatTime(rec.checkOut)}</td>
                    <td>{rec.workHours ? `${rec.workHours} hrs` : '—'}</td>
                    <td><StatusBadge status={rec.status} /></td>
                    {isManager ? (
                      <td>
                        <button type="button" className="icon-btn icon-btn-danger" title="Delete" onClick={() => handleDelete(rec._id)}>
                          <Trash2 size={15} />
                        </button>
                      </td>
                    ) : null}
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
        title="Mark / Update Attendance"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="att-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Record'}
            </button>
          </>
        }
      >
        <form id="att-form" className="form-grid" onSubmit={handleMarkSave}>
          {error ? <div className="error-inline form-group full">{error}</div> : null}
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
          <div className="form-group">
            <label className="form-label">Date *</label>
            <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Status *</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="Present">Present</option>
              <option value="Late">Late</option>
              <option value="Half Day">Half Day</option>
              <option value="Absent">Absent</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Check-In Time</label>
            <input type="time" className="input" value={form.checkInTime} onChange={(e) => setForm({ ...form, checkInTime: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Check-Out Time</label>
            <input type="time" className="input" value={form.checkOutTime} onChange={(e) => setForm({ ...form, checkOutTime: e.target.value })} />
          </div>
          <div className="form-group full">
            <label className="form-label">Notes</label>
            <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional note..." />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Attendance;
