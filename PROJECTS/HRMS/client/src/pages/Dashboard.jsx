import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  Clock,
  CalendarDays,
  Wallet,
  LogIn,
  LogOut,
  ArrowRight,
  Pin,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api, { formatCurrency, formatDate, formatTime, getErrorMessage, MONTHS } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

const PIE_COLORS = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

const Dashboard = () => {
  const { user, isManager } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCheckIn = async () => {
    setPunching(true);
    try {
      const res = await api.post('/attendance/check-in');
      toast.success(res.data.message);
      loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPunching(false);
    }
  };

  const handleCheckOut = async () => {
    setPunching(true);
    try {
      const res = await api.post('/attendance/check-out');
      toast.success(res.data.message);
      loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPunching(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-inline">
        <div className="spinner" />
        <span>Loading dashboard insights...</span>
      </div>
    );
  }

  if (!data) {
    return <EmptyState title="Unable to load dashboard" description="Please refresh or verify the backend connection." />;
  }

  const { stats, departmentStats, attendanceTrend, recentLeaves, announcements, mySummary } = data;
  const myAtt = mySummary?.todayAttendance;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="page-subtitle">
            Here is your live workforce overview for {formatDate(data.today)}.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/leaves" className="btn btn-secondary">
            <CalendarDays size={16} />
            Leave Requests
          </Link>
          {isManager ? (
            <Link to="/employees" className="btn btn-primary">
              <Users size={16} />
              Manage Employees
            </Link>
          ) : null}
        </div>
      </div>

      {mySummary?.employee ? (
        <div className="check-banner">
          <div>
            <h3>Daily Attendance — {mySummary.employee.designation}</h3>
            <p>
              {!myAtt?.checkIn
                ? 'You have not checked in yet today.'
                : !myAtt?.checkOut
                  ? `Checked in at ${formatTime(myAtt.checkIn)} (${myAtt.status}). Remember to check out.`
                  : `Completed shift: ${formatTime(myAtt.checkIn)} – ${formatTime(myAtt.checkOut)} (${myAtt.workHours} hrs).`}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {!myAtt?.checkIn ? (
              <button
                type="button"
                className="btn"
                style={{ background: '#fff', color: 'var(--primary)' }}
                onClick={handleCheckIn}
                disabled={punching}
              >
                <LogIn size={16} />
                {punching ? 'Saving...' : 'Check In'}
              </button>
            ) : !myAtt?.checkOut ? (
              <button
                type="button"
                className="btn"
                style={{ background: '#fff', color: 'var(--danger)' }}
                onClick={handleCheckOut}
                disabled={punching}
              >
                <LogOut size={16} />
                {punching ? 'Saving...' : 'Check Out'}
              </button>
            ) : (
              <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', fontSize: '12px', padding: '7px 12px' }}>
                Shift Completed
              </span>
            )}
          </div>
        </div>
      ) : null}

      <div className="stats-grid">
        <StatCard
          label="Total Employees"
          value={stats.totalEmployees}
          hint={`${stats.activeEmployees} active across ${stats.totalDepartments} dept(s)`}
          icon={Users}
          tone="indigo"
        />
        <StatCard
          label="Present Today"
          value={stats.presentToday}
          hint={`${stats.onLeaveToday} on leave today`}
          icon={Clock}
          tone="emerald"
        />
        <StatCard
          label="Pending Leaves"
          value={stats.pendingLeaves}
          hint="Awaiting review"
          icon={CalendarDays}
          tone="amber"
        />
        <StatCard
          label={`${MONTHS[(stats.payrollMonth || 1) - 1]} Payroll`}
          value={formatCurrency(stats.payrollTotal)}
          hint={`${stats.payrollPaidCount}/${stats.payrollRecordCount} paid`}
          icon={Wallet}
          tone="sky"
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">7-Day Attendance Trend</h3>
              <p className="card-subtitle">Daily present vs absent vs leave counts</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="present" name="Present" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="absent" name="Absent" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="leave" name="On Leave" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Headcount by Department</h3>
              <p className="card-subtitle">Distribution across active departments</p>
            </div>
            <Link to="/departments" className="btn btn-ghost btn-sm">
              <Building2 size={14} /> View all
            </Link>
          </div>
          <div className="card-body" style={{ height: 280, display: 'flex', alignItems: 'center' }}>
            {departmentStats.length === 0 ? (
              <EmptyState title="No department data yet" />
            ) : (
              <div style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 180px', height: 230 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={departmentStats}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={86}
                        paddingAngle={3}
                      >
                        {departmentStats.map((entry, idx) => (
                          <Cell key={entry.code} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ flex: '1 1 150px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {departmentStats.map((entry, idx) => (
                    <div key={entry.code} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            background: PIE_COLORS[idx % PIE_COLORS.length],
                            display: 'inline-block',
                          }}
                        />
                        <span>{entry.name}</span>
                      </div>
                      <strong>{entry.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Leave Requests</h3>
            <Link to="/leaves" className="btn btn-ghost btn-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {recentLeaves.length === 0 ? (
            <EmptyState title="No leave requests" description="Requests submitted by employees will appear here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLeaves.map((leave) => (
                    <tr key={leave._id}>
                      <td>
                        <div className="cell-title">
                          {leave.employee ? `${leave.employee.firstName} ${leave.employee.lastName}` : '—'}
                        </div>
                        <div className="cell-sub">{leave.employee?.department?.name || ''}</div>
                      </td>
                      <td>{leave.leaveType} ({leave.days}d)</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '13px' }}>{formatDate(leave.startDate)}</td>
                      <td><StatusBadge status={leave.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Announcements</h3>
            <Link to="/announcements" className="btn btn-ghost btn-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body">
            {announcements.length === 0 ? (
              <EmptyState title="No announcements posted" />
            ) : (
              <div className="announcement-list">
                {announcements.map((item) => (
                  <div key={item._id} className={`announcement-item ${item.pinned ? 'pinned' : ''}`}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '14px' }}>
                        {item.pinned ? <Pin size={13} color="#4f46e5" /> : null}
                        <span>{item.title}</span>
                      </div>
                      <StatusBadge status={item.category} />
                    </div>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{item.content}</p>
                    <div className="cell-sub" style={{ marginTop: '6px' }}>
                      {item.author?.name || 'HR'} • {formatDate(item.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
