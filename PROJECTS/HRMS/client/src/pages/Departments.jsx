import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Building2 } from 'lucide-react';
import api, { formatCurrency, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';

const EMPTY_FORM = { name: '', code: '', description: '', managerName: '', budget: '' };

const Departments = () => {
  const { isManager } = useAuth();
  const toast = useToast();

  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/departments');
      setDepartments(data.departments || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditing(dept);
    setForm({
      name: dept.name,
      code: dept.code,
      description: dept.description || '',
      managerName: dept.managerName || '',
      budget: dept.budget ?? '',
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
        await api.put(`/departments/${editing._id}`, form);
        toast.success('Department updated.');
      } else {
        await api.post('/departments', form);
        toast.success('Department created.');
      }
      setModalOpen(false);
      load();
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
      await api.delete(`/departments/${deleting._id}`);
      toast.success('Department deleted.');
      setDeleting(null);
      load();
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
          <h1>Departments</h1>
          <p className="page-subtitle">Organize teams, heads of department, and annual budgets.</p>
        </div>
        {isManager ? (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Department
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="loading-inline"><div className="spinner" /> Loading departments...</div>
      ) : departments.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No departments yet"
            description="Create departments before adding employees."
            action={isManager ? <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}><Plus size={14} /> Add Department</button> : null}
          />
        </div>
      ) : (
        <div className="grid-3">
          {departments.map((dept) => (
            <div key={dept._id} className="dept-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className="stat-icon stat-icon-indigo" style={{ width: 38, height: 38 }}>
                    <Building2 size={18} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700 }}>{dept.name}</h3>
                    <span className="badge badge-neutral">{dept.code}</span>
                  </div>
                </div>
                {isManager ? (
                  <div className="actions-cell">
                    <button type="button" className="icon-btn" title="Edit" onClick={() => openEdit(dept)}>
                      <Pencil size={15} />
                    </button>
                    <button type="button" className="icon-btn icon-btn-danger" title="Delete" onClick={() => setDeleting(dept)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                ) : null}
              </div>

              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', minHeight: '38px' }}>
                {dept.description || 'No description provided.'}
              </p>

              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Department Head: <strong style={{ color: 'var(--text)' }}>{dept.managerName || 'Unassigned'}</strong>
              </div>

              <div className="dept-metrics">
                <div>
                  <div className="dept-metric-label">Employees</div>
                  <div className="dept-metric-value">{dept.employeeCount}</div>
                </div>
                <div>
                  <div className="dept-metric-label">Annual Budget</div>
                  <div className="dept-metric-value">{formatCurrency(dept.budget)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Department' : 'Create Department'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="dept-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create'}
            </button>
          </>
        }
      >
        <form id="dept-form" className="form-grid" onSubmit={handleSave}>
          {error ? <div className="error-inline form-group full">{error}</div> : null}
          <div className="form-group">
            <label className="form-label">Department Name *</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Code *</label>
            <input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. ENG" maxLength={12} required />
          </div>
          <div className="form-group">
            <label className="form-label">Department Head</label>
            <input className="input" value={form.managerName} onChange={(e) => setForm({ ...form, managerName: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Annual Budget (INR)</label>
            <input type="number" min="0" className="input" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
          </div>
          <div className="form-group full">
            <label className="form-label">Description</label>
            <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        busy={saving}
        title="Delete Department"
        message={deleting ? `Are you sure you want to delete "${deleting.name}"?` : ''}
      />
    </div>
  );
};

export default Departments;
