import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';

const Login = () => {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@hrms.local');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-brand">
          <div className="brand-mark">P</div>
          <span>PulseHR</span>
        </div>

        <div className="auth-hero-copy">
          <h1>Modern HR operations in one clean workspace.</h1>
          <p>
            Manage employees, departments, daily attendance, leave approvals, payroll slips,
            and company announcements backed by MongoDB.
          </p>
          <div className="auth-features">
            <div className="auth-feature">Role-based access (Admin, HR, Employee)</div>
            <div className="auth-feature">Real-time attendance check-in & check-out</div>
            <div className="auth-feature">Leave balance tracking & overlap protection</div>
            <div className="auth-feature">Automated monthly payroll & printable slips</div>
          </div>
        </div>

        <div style={{ fontSize: '12px', color: '#94a3b8' }}>
          PulseHR • Full-Stack MERN Human Resource Management System
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <h2>Sign in</h2>
          <p className="page-subtitle">Enter your credentials to access your HRMS workspace.</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {error ? <div className="error-inline">{error}</div> : null}

            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Work Email</label>
              <input
                id="login-email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '4px' }}>
              <LogIn size={16} />
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="demo-accounts">
            <div className="demo-title">Quick fill demo accounts</div>
            <div className="demo-grid">
              <button type="button" className="demo-btn" onClick={() => fillDemo('admin@hrms.local', 'Admin@123')}>
                Admin
              </button>
              <button type="button" className="demo-btn" onClick={() => fillDemo('hr@hrms.local', 'Hr@12345')}>
                HR Manager
              </button>
              <button type="button" className="demo-btn" onClick={() => fillDemo('employee@hrms.local', 'Emp@1234')}>
                Employee
              </button>
            </div>
          </div>

          <div className="auth-switch">
            New employee? <Link to="/register">Create an account</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
