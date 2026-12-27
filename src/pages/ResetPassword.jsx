import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Droplet } from 'lucide-react';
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
      setMessage('Password updated successfully. Redirecting to sign in...');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.message || 'Could not update password. Open the link from your email again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="lp-shell">
      <header className="lp-header">
        <div className="lp-header-inner">
          <Link to="/" className="lp-brand">
            <span className="us-brand-mark">
              <Droplet size={16} strokeWidth={1.75} />
            </span>
            <span>BloodSync</span>
          </Link>
        </div>
      </header>

      <main className="au-main">
        <div className="au-card">
          <div className="au-head">
            <h1>Set a new password</h1>
            <p>Choose a strong password for your BloodSync account.</p>
          </div>

          {error && <div className="au-alert is-error">{error}</div>}
          {message && <div className="au-alert is-success">{message}</div>}

          <form onSubmit={handleSubmit} className="au-form">
            <label className="au-field">
              <span>New password</span>
              <input
                type="password"
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>

            <label className="au-field">
              <span>Confirm password</span>
              <input
                type="password"
                minLength={6}
                placeholder="Re-enter password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </label>

            <button type="submit" className="lp-btn-primary lp-btn-lg au-submit" disabled={submitting}>
              {submitting ? 'Updating...' : 'Update password'}
            </button>
          </form>

          <p className="au-foot">
            <Link to="/login" className="au-link">
              Back to sign in
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
