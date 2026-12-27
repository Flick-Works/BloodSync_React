import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Droplets, LogIn } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const { signIn, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { profile } = await signIn(email.trim(), password);
      const role = profile?.role || 'user';
      navigate(`/${role}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container auth-page">
      <div className="auth-card">
        <Link to="/" className="brand-link">
          <Droplets size={22} className="icon-inline" />
          <span>BloodSync</span>
        </Link>
        <h2>Welcome back</h2>
        <p className="muted-sm">Sign in to your donor, hospital, or blood bank account.</p>

        {!isSupabaseConfigured && (
          <div className="alert warning">
            Supabase is not configured. Add your keys in <code>.env</code>.
          </div>
        )}

        {error && <div className="alert error">{error}</div>}

        <form onSubmit={handleSubmit} className="form">
          <label>
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </label>

          <button type="submit" className="btn primary" disabled={submitting}>
            <LogIn size={16} />
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <p className="auth-switch">
          Don&apos;t have an account? <Link to="/register">Create one</Link>
        </p>

        <div className="demo-box">
          <p className="demo-title">Demo accounts (password: <code>admin123</code>)</p>
          <div className="demo-chips">
            <button
              type="button"
              className="demo-chip"
              onClick={() => {
                setEmail('user@bloodsync.com');
                setPassword('admin123');
              }}
            >
              Donor
            </button>
            <button
              type="button"
              className="demo-chip"
              onClick={() => {
                setEmail('hospital@bloodsync.com');
                setPassword('admin123');
              }}
            >
              Hospital
            </button>
            <button
              type="button"
              className="demo-chip"
              onClick={() => {
                setEmail('bank@bloodsync.com');
                setPassword('admin123');
              }}
            >
              Blood Bank
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
