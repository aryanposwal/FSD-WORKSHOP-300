import React, { useEffect, useState, useCallback } from 'react';
import { Sparkles, CheckCircle2, FileText, Printer, Trash2, Wallet, TrendingUp, Clock } from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage, MONTHS } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

const Payroll = () => {
  const { isManager } = useAuth();
  const toast = useToast();
  const now = new Date();

  const [payrolls, setPayrolls] = useState([]);
  const [summary, setSummary] = useState({ totalNet: 0, totalGross: 0, paidCount: 0, pendingCount: 0 });
  const [loading, setLoading] = useState(true);
  const [monthFilter, setMonthFilter] = useState(String(now.getMonth() + 1));
  const [yearFilter, setYearFilter] = useState(String(now.getFullYear()));
  const [statusFilter, setStatusFilter] = useState('');

  const [genOpen, setGenOpen] = useState(false);
  const [genMonth, setGenMonth] = useState(now.getMonth() + 1);
  const [genYear, setGenYear] = useState(now.getFullYear());
  const [generating, setGenerating] = useState(false);

  const [slip, setSlip] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/payroll', {
        params: {
          month: monthFilter || undefined,
          year: yearFilter || undefined,
          status: statusFilter || undefined,
        },
      });
      setPayrolls(data.payrolls || []);
      setSummary(data.summary || { totalNet: 0, totalGross: 0, paidCount: 0, pendingCount: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [monthFilter, yearFilter, statusFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const { data } = await api.post('/payroll/generate', {
        month: Number(genMonth),
        year: Number(genYear),
      });
      toast.success(data.message);
      setMonthFilter(String(genMonth));
      setYearFilter(String(genYear));
      setGenOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleMarkPaid = async (record) => {
    try {
      await api.put(`/payroll/${record._id}`, { status: 'Paid' });
      toast.success('Marked as Paid.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/payroll/${id}`);
      toast.success('Payroll record deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Payroll</h1>
          <p className="page-subtitle">Monthly salary runs, deductions, payment status, and printable payslips.</p>
        </div>
        {isManager ? (
          <button type="button" className="btn btn-primary" onClick={() => setGenOpen(true)}>
            <Sparkles size={16} /> Generate Payroll
          </button>
        ) : null}
      </div>

      <div className="stats-grid">
        <StatCard label="Total Net Payout" value={formatCurrency(summary.totalNet)} icon={Wallet} tone="indigo" />
        <StatCard label="Total Gross" value={formatCurrency(summary.totalGross)} icon={TrendingUp} tone="sky" />
        <StatCard label="Paid Slips" value={summary.paidCount} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Pending Slips" value={summary.pendingCount} icon={Clock} tone="amber" />
      </div>

      <div className="card">
        <div className="toolbar">
          <select className="select" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
            <option value="">All Months</option>
            {MONTHS.map((m, idx) => (
              <option key={m} value={idx + 1}>{m}</option>
            ))}
          </select>
          <select className="select" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
            {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((yr) => (
              <option key={yr} value={yr}>{yr}</option>
            ))}
          </select>
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Processed">Processed</option>
            <option value="Paid">Paid</option>
          </select>
        </div>

        {loading ? (
          <div className="loading-inline"><div className="spinner" /> Loading payroll...</div>
        ) : payrolls.length === 0 ? (
          <EmptyState
            title="No payroll records for this period"
            description={isManager ? 'Click "Generate Payroll" to create slips for active employees.' : 'Your payslips will appear here once processed by HR.'}
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Period</th>
                  <th>Basic</th>
                  <th>Allowances + Bonus</th>
                  <th>Deductions + Tax</th>
                  <th>Net Pay</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payrolls.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="cell-title">
                        {p.employee ? `${p.employee.firstName} ${p.employee.lastName}` : '—'}
                      </div>
                      <div className="cell-sub">{p.employee?.department?.name || p.employee?.employeeCode}</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{MONTHS[p.month - 1]} {p.year}</td>
                    <td>{formatCurrency(p.basicSalary)}</td>
                    <td>{formatCurrency((p.allowances || 0) + (p.bonus || 0))}</td>
                    <td>{formatCurrency((p.deductions || 0) + (p.tax || 0))}</td>
                    <td><strong>{formatCurrency(p.netSalary)}</strong></td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="icon-btn" title="View payslip" onClick={() => setSlip(p)}>
                          <FileText size={16} />
                        </button>
                        {isManager && p.status !== 'Paid' ? (
                          <button type="button" className="icon-btn icon-btn-success" title="Mark as Paid" onClick={() => handleMarkPaid(p)}>
                            <CheckCircle2 size={16} />
                          </button>
                        ) : null}
                        {isManager ? (
                          <button type="button" className="icon-btn icon-btn-danger" title="Delete" onClick={() => handleDelete(p._id)}>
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

      {/* Generate Modal */}
      <Modal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate Monthly Payroll"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setGenOpen(false)}>Cancel</button>
            <button type="submit" form="gen-payroll-form" className="btn btn-primary" disabled={generating}>
              {generating ? 'Generating...' : 'Generate Now'}
            </button>
          </>
        }
      >
        <form id="gen-payroll-form" className="form-grid" onSubmit={handleGenerate}>
          <p className="form-group full" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Automatically calculates allowances (15%), PF/deductions (5%), tax (8%), and approved unpaid leave deductions for all active employees. Existing slips for this month are skipped safely.
          </p>
          <div className="form-group">
            <label className="form-label">Month</label>
            <select className="select" value={genMonth} onChange={(e) => setGenMonth(e.target.value)}>
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>{m}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Year</label>
            <input type="number" className="input" value={genYear} onChange={(e) => setGenYear(e.target.value)} min="2020" max="2100" required />
          </div>
        </form>
      </Modal>

      {/* Payslip Modal */}
      <Modal
        open={Boolean(slip)}
        onClose={() => setSlip(null)}
        title="Salary Payslip"
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
              <Printer size={15} /> Print Payslip
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setSlip(null)}>
              Close
            </button>
          </>
        }
      >
        {slip ? (
          <div className="payslip">
            <div className="payslip-header">
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 800 }}>PulseHR Technologies</h2>
                <p className="page-subtitle">Official Salary Statement</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700 }}>{MONTHS[slip.month - 1]} {slip.year}</div>
                <StatusBadge status={slip.status} />
              </div>
            </div>

            <div className="payslip-grid">
              <div><div className="cell-sub">Employee Name</div><strong>{slip.employee?.firstName} {slip.employee?.lastName}</strong></div>
              <div><div className="cell-sub">Employee Code</div><strong>{slip.employee?.employeeCode}</strong></div>
              <div><div className="cell-sub">Department</div><div>{slip.employee?.department?.name || '—'}</div></div>
              <div><div className="cell-sub">Designation</div><div>{slip.employee?.designation || '—'}</div></div>
              <div><div className="cell-sub">Unpaid Leave Days</div><div>{slip.unpaidLeaveDays || 0} day(s)</div></div>
              <div><div className="cell-sub">Payment Date</div><div>{slip.paidAt ? formatDate(slip.paidAt) : 'Pending'}</div></div>
            </div>

            <div className="grid-2" style={{ marginBottom: 0 }}>
              <div>
                <h4 style={{ marginBottom: 8, fontSize: 13, textTransform: 'uppercase', color: 'var(--success)' }}>Earnings</h4>
                <div className="payslip-row"><span>Basic Salary</span><strong>{formatCurrency(slip.basicSalary)}</strong></div>
                <div className="payslip-row"><span>Allowances</span><strong>{formatCurrency(slip.allowances)}</strong></div>
                <div className="payslip-row"><span>Bonus</span><strong>{formatCurrency(slip.bonus)}</strong></div>
              </div>
              <div>
                <h4 style={{ marginBottom: 8, fontSize: 13, textTransform: 'uppercase', color: 'var(--danger)' }}>Deductions</h4>
                <div className="payslip-row"><span>PF / Deductions</span><strong>{formatCurrency(slip.deductions)}</strong></div>
                <div className="payslip-row"><span>Income Tax</span><strong>{formatCurrency(slip.tax)}</strong></div>
              </div>
            </div>

            <div className="payslip-net">
              <span>Net Payable Salary</span>
              <span>{formatCurrency(slip.netSalary)}</span>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default Payroll;
