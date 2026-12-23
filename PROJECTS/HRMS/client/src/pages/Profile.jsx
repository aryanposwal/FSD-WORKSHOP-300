import React, { useState } from 'react';
import { Save, KeyRound } from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';

const Profile = () => {
  const { user, updateUserState } = useAuth();
  const toast = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.employee?.phone || '',
    address: user?.employee?.address || '',
    emergencyContact: user?.employee?.emergencyContact || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      updateUserState(data.user);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      const { data } = await api.put('/auth/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success(data.message);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  const emp = user?.employee;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p className="page-subtitle">Manage your account details and password.</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Personal Information</h3>
            <StatusBadge status={user?.role} />
          </div>
          <div className="card-body">
            <form className="form-grid" onSubmit={handleProfileSubmit}>
              <div className="form-group full">
                <label className="form-label">Full Name</label>
                <input className="input" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} required />
              </div>
              <div className="form-group full">
                <label className="form-label">Email</label>
                <input className="input" value={user?.email || ''} disabled style={{ background: 'var(--surface-subtle)' }} />
              </div>
              {emp ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="input" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact</label>
                    <input className="input" value={profileForm.emergencyContact} onChange={(e) => setProfileForm({ ...profileForm, emergencyContact: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Address</label>
                    <input className="input" value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} />
                  </div>
                </>
              ) : null}
              <div className="form-group full">
                <button type="submit" className="btn btn-primary" disabled={savingProfile} style={{ alignSelf: 'flex-start' }}>
                  <Save size={15} /> {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {emp ? (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Employment Summary</h3>
                <span className="badge badge-neutral">{emp.employeeCode}</span>
              </div>
              <div className="card-body form-grid">
                <div><div className="cell-sub">Designation</div><strong>{emp.designation}</strong></div>
                <div><div className="cell-sub">Department</div><strong>{emp.department?.name || '—'}</strong></div>
                <div><div className="cell-sub">Joined</div><div>{formatDate(emp.dateOfJoining)}</div></div>
                <div><div className="cell-sub">Monthly Base Salary</div><strong>{formatCurrency(emp.salary)}</strong></div>
              </div>
            </div>
          ) : null}

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Change Password</h3>
            </div>
            <div className="card-body">
              <form className="auth-form" onSubmit={handlePasswordSubmit}>
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <input type="password" className="input" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input type="password" className="input" minLength={6} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input type="password" className="input" minLength={6} value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required />
                </div>
                <button type="submit" className="btn btn-secondary" disabled={savingPw} style={{ alignSelf: 'flex-start' }}>
                  <KeyRound size={15} /> {savingPw ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
