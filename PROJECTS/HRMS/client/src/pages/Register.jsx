import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';

const Register = () => {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await register(name, email, password);
      toast.success(`Account created for ${user.name}!`);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-brand">
          <div className="brand-mark">P</div>
          <span>PulseHR</span>
        </div>
        <div className="auth-hero-copy">
          <h1>Self-service access for every team member.</h1>
          <p>
            If your work email already matches an employee record created by HR, your account
            will automatically link to your profile, attendance, leaves, and payslips.
          </p>
        </div>
        <div style={{ fontSize: '12px', color: '#94a3b8' }}>
          PulseHR • Employee Portal
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <h2>Create account</h2>
          <p className="page-subtitle">Register as an employee to access self-service tools.</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {error ? <div className="error-inline">{error}</div> : null}

            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Work Email</label>
              <input
                id="reg-email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                minLength={6}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '4px' }}>
              <UserPlus size={16} />
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <div className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
