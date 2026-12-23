import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Eye } from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

const INITIAL_FORM = {
  employeeCode: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  department: '',
  designation: '',
  employmentType: 'Full-Time',
  dateOfJoining: new Date().toISOString().slice(0, 10),
  salary: '',
  status: 'Active',
  location: 'Noida HQ',
  address: '',
  emergencyContact: '',
};

const Employees = () => {
  const { isManager } = useAuth();
  const toast = useToast();

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchEmployees = useCallback(async () => {
    try {
      const { data } = await api.get('/employees', {
        params: {
          search: search || undefined,
          department: deptFilter || undefined,
          status: statusFilter || undefined,
        },
      });
      setEmployees(data.employees || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load employees.'));
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, statusFilter, toast]);

  useEffect(() => {
    api.get('/departments')
      .then((res) => setDepartments(res.data.departments || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = window.setTimeout(fetchEmployees, 180);
    return () => window.clearTimeout(t);
  }, [fetchEmployees]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...INITIAL_FORM,
      department: departments[0]?._id || '',
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setForm({
      employeeCode: emp.employeeCode || '',
      firstName: emp.firstName || '',
      lastName: emp.lastName || '',
      email: emp.email || '',
      phone: emp.phone || '',
      department: emp.department?._id || emp.department || '',
      designation: emp.designation || '',
      employmentType: emp.employmentType || 'Full-Time',
      dateOfJoining: emp.dateOfJoining ? emp.dateOfJoining.slice(0, 10) : '',
      salary: emp.salary ?? '',
      status: emp.status || 'Active',
      location: emp.location || '',
      address: emp.address || '',
      emergencyContact: emp.emergencyContact || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/employees/${editing._id}`, form);
        toast.success('Employee updated successfully.');
      } else {
        await api.post('/employees', form);
        toast.success('Employee added successfully.');
      }
      setModalOpen(false);
      fetchEmployees();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await api.delete(`/employees/${deleting._id}`);
      toast.success('Employee deleted.');
      setDeleting(null);
      fetchEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Employee Directory</h1>
          <p className="page-subtitle">
            {employees.length} employee record(s) found
          </p>
        </div>
        {isManager ? (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Employee
          </button>
        ) : null}
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              className="input"
              placeholder="Search name, code, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="select"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>{d.name}</option>
            ))}
          </select>
          <select
            className="select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Resigned">Resigned</option>
            <option value="Terminated">Terminated</option>
          </select>
        </div>

        {loading ? (
          <div className="loading-inline"><div className="spinner" /> Loading employees...</div>
        ) : employees.length === 0 ? (
          <EmptyState
            title="No employees match your filters"
            description="Try adjusting your search query or add a new employee."
            action={
              isManager ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                  <Plus size={14} /> Add Employee
                </button>
              ) : null
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Code</th>
                  <th>Department</th>
                  <th>Type</th>
                  <th>Monthly Salary</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp._id}>
                    <td>
                      <div className="cell-main">
                        <div className="avatar">
                          {(emp.firstName?.[0] || '') + (emp.lastName?.[0] || '')}
                        </div>
                        <div>
                          <div className="cell-title">{emp.firstName} {emp.lastName}</div>
                          <div className="cell-sub">{emp.designation} • {emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="badge badge-neutral">{emp.employeeCode}</span></td>
                    <td>{emp.department?.name || '—'}</td>
                    <td>{emp.employmentType}</td>
                    <td>{formatCurrency(emp.salary)}</td>
                    <td><StatusBadge status={emp.status} /></td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="icon-btn" title="View profile" onClick={() => setViewing(emp)}>
                          <Eye size={16} />
                        </button>
                        {isManager ? (
                          <>
                            <button type="button" className="icon-btn" title="Edit" onClick={() => openEdit(emp)}>
                              <Pencil size={15} />
                            </button>
                            <button type="button" className="icon-btn icon-btn-danger" title="Delete" onClick={() => setDeleting(emp)}>
                              <Trash2 size={15} />
                            </button>
                          </>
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

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Employee (${editing.employeeCode})` : 'Add New Employee'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="employee-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Employee'}
            </button>
          </>
        }
      >
        <form id="employee-form" className="form-grid" onSubmit={handleSave}>
          {error ? <div className="error-inline form-group full">{error}</div> : null}

          <div className="form-group">
            <label className="form-label">First Name *</label>
            <input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Last Name *</label>
            <input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Work Email *</label>
            <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98100 00000" />
          </div>
          <div className="form-group">
            <label className="form-label">Department *</label>
            <select className="select" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} required>
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Designation *</label>
            <input className="input" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Employee Code (optional)</label>
            <input className="input" value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} placeholder="Auto-generated if blank" />
          </div>
          <div className="form-group">
            <label className="form-label">Employment Type</label>
            <select className="select" value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}>
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Contract">Contract</option>
              <option value="Intern">Intern</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Monthly Base Salary (INR) *</label>
            <input type="number" min="0" className="input" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Date of Joining *</label>
            <input type="date" className="input" value={form.dateOfJoining} onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Resigned">Resigned</option>
              <option value="Terminated">Terminated</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Work Location</label>
            <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div className="form-group full">
            <label className="form-label">Address</label>
            <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
        </form>
      </Modal>

      {/* View Details Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title="Employee Profile"
        footer={<button type="button" className="btn btn-secondary" onClick={() => setViewing(null)}>Close</button>}
      >
        {viewing ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="avatar" style={{ width: 52, height: 52, fontSize: 18 }}>
                {(viewing.firstName?.[0] || '') + (viewing.lastName?.[0] || '')}
              </div>
              <div>
                <h3 style={{ fontSize: 18 }}>{viewing.firstName} {viewing.lastName}</h3>
                <p className="page-subtitle">{viewing.designation} • {viewing.department?.name}</p>
                <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
                  <span className="badge badge-neutral">{viewing.employeeCode}</span>
                  <StatusBadge status={viewing.status} />
                </div>
              </div>
            </div>

            <div className="form-grid">
              <div><div className="cell-sub">Email</div><div>{viewing.email}</div></div>
              <div><div className="cell-sub">Phone</div><div>{viewing.phone || '—'}</div></div>
              <div><div className="cell-sub">Joined</div><div>{formatDate(viewing.dateOfJoining)}</div></div>
              <div><div className="cell-sub">Employment Type</div><div>{viewing.employmentType}</div></div>
              <div><div className="cell-sub">Monthly Salary</div><div><strong>{formatCurrency(viewing.salary)}</strong></div></div>
              <div><div className="cell-sub">Location</div><div>{viewing.location || '—'}</div></div>
              <div className="form-group full"><div className="cell-sub">Leave Balances</div>
                <div className="balance-pills" style={{ marginTop: 6 }}>
                  <div className="balance-pill"><div className="balance-pill-label">Annual</div><div className="balance-pill-value">{viewing.leaveBalance?.annual ?? 0}d</div></div>
                  <div className="balance-pill"><div className="balance-pill-label">Sick</div><div className="balance-pill-value">{viewing.leaveBalance?.sick ?? 0}d</div></div>
                  <div className="balance-pill"><div className="balance-pill-label">Casual</div><div className="balance-pill-value">{viewing.leaveBalance?.casual ?? 0}d</div></div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        busy={saving}
        title="Delete Employee"
        message={deleting ? `Delete ${deleting.firstName} ${deleting.lastName} (${deleting.employeeCode}) and all their attendance, leave, and payroll records?` : ''}
      />
    </div>
  );
};

export default Employees;
