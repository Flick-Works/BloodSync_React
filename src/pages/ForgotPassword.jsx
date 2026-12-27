import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { checkRateLimit } from '../lib/security';
import Footer from '../components/Footer';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    const rl = checkRateLimit('forgot_password', { maxAttempts: 3, windowMs: 60_000 });
    if (!rl.allowed) {
      setError(`Too many reset requests. Please wait ${rl.retryAfterSec}s.`);
      return;
    }
    if (!supabase) {
      setError('Supabase is not configured. Check your .env file.');
      return;
    }
    setSubmitting(true);
    try {
      const redirectTo = `${window.location.origin}${window.location.pathname}#/reset-password`;
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });
      if (err) throw err;
      setMessage('Password reset link sent! Please check your email inbox.');
    } catch (err) {
      setError(err.message || 'Could not send reset email.');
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
        <div className="navbar-actions">
          <Link to="/login" className="nav-btn nav-btn-ghost">
            ← Back to Sign In
          </Link>
        </div>
      </nav>

      <div className="auth-wrapper">
        <div className="auth-layout animate-in">
          <aside className="auth-aside">
            <div className="auth-aside-brand">
              <span>🩸</span> BloodSync
            </div>
            <div className="auth-aside-copy">
              <h2>Account recovery made simple.</h2>
              <p>We&apos;ll send a secure Supabase password reset link straight to your registered email.</p>
            </div>
            <div className="auth-aside-note">
              <strong>100% Free</strong>
              <span>Secured by Supabase Auth.</span>
            </div>
          </aside>

          <div className="auth-card">
            <div className="auth-header">
              <h1>Forgot Password?</h1>
              <p>Enter your account email to receive a reset link.</p>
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
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Sending link...' : 'Send Reset Link'}
                </button>
              </form>
            </div>
            <div className="auth-footer">
              Remembered your password? <Link to="/login">Sign In</Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
