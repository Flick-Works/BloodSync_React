import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Droplet } from 'lucide-react';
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
      setMessage('Password reset link sent. Please check your email inbox.');
    } catch (err) {
      setError(err.message || 'Could not send reset email.');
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
          <nav className="lp-nav">
            <Link to="/login" className="lp-btn-outline" style={{ height: 38 }}>
              Back to sign in
            </Link>
          </nav>
        </div>
      </header>

      <main className="au-main">
        <div className="au-card">
          <div className="au-head">
            <h1>Reset your password</h1>
            <p>Enter your account email and we&apos;ll send a password reset link.</p>
          </div>

          {error && <div className="au-alert is-error">{error}</div>}
          {message && <div className="au-alert is-success">{message}</div>}

          <form onSubmit={handleSubmit} className="au-form">
            <label className="au-field">
              <span>Email address</span>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <button type="submit" className="lp-btn-primary lp-btn-lg au-submit" disabled={submitting}>
              {submitting ? 'Sending link...' : 'Send reset link'}
            </button>
          </form>

          <p className="au-foot">
            Remembered your password?{' '}
            <Link to="/login" className="au-link">
              Sign in
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
