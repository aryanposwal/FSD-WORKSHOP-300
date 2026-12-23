import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Pin, Trash2, Pencil } from 'lucide-react';
import api, { formatDate, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

const EMPTY = { title: '', content: '', category: 'General', pinned: false };

const Announcements = () => {
  const { isManager } = useAuth();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/announcements');
      setItems(data.announcements || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/announcements/${editing._id}`, form);
        toast.success('Announcement updated.');
      } else {
        await api.post('/announcements', form);
        toast.success('Announcement posted.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/announcements/${id}`);
      toast.success('Announcement deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Announcements</h1>
          <p className="page-subtitle">Company-wide updates, policies, and upcoming events.</p>
        </div>
        {isManager ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setForm(EMPTY);
              setModalOpen(true);
            }}
          >
            <Plus size={16} /> Post Announcement
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="loading-inline"><div className="spinner" /> Loading announcements...</div>
      ) : items.length === 0 ? (
        <div className="card"><EmptyState title="No announcements yet" /></div>
      ) : (
        <div className="announcement-list">
          {items.map((item) => (
            <div key={item._id} className={`announcement-item ${item.pinned ? 'pinned' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '8px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {item.pinned ? <Pin size={15} color="#4f46e5" /> : null}
                    <h3 style={{ fontSize: 16, fontWeight: 700 }}>{item.title}</h3>
                    <StatusBadge status={item.category} />
                  </div>
                  <div className="cell-sub" style={{ marginTop: 2 }}>
                    Posted by {item.author?.name || 'HR'} on {formatDate(item.createdAt)}
                  </div>
                </div>
                {isManager ? (
                  <div className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        setEditing(item);
                        setForm({
                          title: item.title,
                          content: item.content,
                          category: item.category,
                          pinned: item.pinned,
                        });
                        setModalOpen(true);
                      }}
                    >
                      <Pencil size={15} />
                    </button>
                    <button type="button" className="icon-btn icon-btn-danger" onClick={() => handleDelete(item._id)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                ) : null}
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{item.content}</p>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Announcement' : 'Post Announcement'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="ann-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Post'}
            </button>
          </>
        }
      >
        <form id="ann-form" className="form-grid" onSubmit={handleSave}>
          <div className="form-group full">
            <label className="form-label">Title *</label>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="General">General</option>
              <option value="Policy">Policy</option>
              <option value="Event">Event</option>
              <option value="Holiday">Holiday</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
          <div className="form-group" style={{ justifyContent: 'flex-end' }}>
            <label className="checkbox-row" style={{ marginBottom: 8 }}>
              <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} />
              Pin to top
            </label>
          </div>
          <div className="form-group full">
            <label className="form-label">Message *</label>
            <textarea className="textarea" style={{ minHeight: 110 }} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Announcements;
