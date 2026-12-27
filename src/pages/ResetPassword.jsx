import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Footer from '../components/Footer';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!supabase) {
      setError('Supabase is not configured.');
      return;
    }
    setSubmitting(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      setMessage('Password updated successfully! Redirecting to Sign In...');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.message || 'Could not update password. Open the link from your email again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <div className="logo">🩸</div>
          BloodSync
        </Link>
      </nav>

      <div className="auth-wrapper">
        <div className="auth-layout animate-in">
          <aside className="auth-aside">
            <div className="auth-aside-brand">
              <span>🩸</span> BloodSync
            </div>
            <div className="auth-aside-copy">
              <h2>Choose a strong new password.</h2>
              <p>Keep your donor, hospital, or blood bank account secure.</p>
            </div>
            <div className="auth-aside-note">
              <strong>Protected</strong>
              <span>End-to-end hashed by Supabase Auth.</span>
            </div>
          </aside>

          <div className="auth-card">
            <div className="auth-header">
              <h1>Reset Password</h1>
              <p>Set a new password for your account.</p>
            </div>
            <div className="auth-body">
              {error && <div className="error-msg">{error}</div>}
              {message && (
                <div
                  className="error-msg"
                  style={{
                    background: 'var(--success-bg)',
                    color: 'var(--success)',
                    borderColor: 'var(--success-border)',
                  }}
                >
                  {message}
                </div>
              )}
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    className="form-input"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <input
                    type="password"
                    className="form-input"
                    minLength={6}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
            <div className="auth-footer">
              <Link to="/login">← Back to Sign In</Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
