import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { checkRateLimit } from '../lib/security';
import Footer from '../components/Footer';

const ROLE_NAMES = {
  user: '👤 User',
  hospital: '🚑 Hospital',
  bank: '🏥 Blood Bank',
};
const ROLE_ACCOUNT_NAMES = {
  user: 'donor',
  hospital: 'hospital',
  bank: 'blood bank',
};

export default function Login() {
  const { signIn, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fixedRole = searchParams.get('role');
  const hasFixedRole = fixedRole && Boolean(ROLE_NAMES[fixedRole]);

  const [role, setRole] = useState(hasFixedRole ? fixedRole : 'user');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const rl = checkRateLimit('login', { maxAttempts: 5, windowMs: 60_000 });
    if (!rl.allowed) {
      setError(`Too many login attempts. Please wait ${rl.retryAfterSec}s and try again.`);
      return;
    }
    setSubmitting(true);
    try {
      const { profile } = await signIn(email.trim(), password);
      const targetRole = profile?.role || role || 'user';
      navigate(`/${targetRole}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoRole, demoEmail) {
    setRole(demoRole);
    setEmail(demoEmail);
    setPassword('admin123');
    setError('');
  }

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <div className="logo">🩸</div>
          BloodSync
        </Link>
        <div className="navbar-actions">
          <Link to="/" className="nav-btn nav-btn-ghost">
            ← Home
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
              <h2>Every drop creates a second chance.</h2>
              <p>
                Access your BloodSync workspace and help keep donors, hospitals, and
                blood banks connected.
              </p>
            </div>
            <div className="auth-aside-note">
              <strong>24/7</strong>
              <span>Connected care for every urgent moment.</span>
            </div>
          </aside>

          <div className="auth-card">
            <div className="auth-header">
              <h1>
                {role === 'user' && !hasFixedRole
                  ? 'Welcome Back'
                  : `${ROLE_NAMES[role]} Sign In`}
              </h1>
              <p>Sign in to your {ROLE_ACCOUNT_NAMES[role]} account</p>
            </div>

            {!hasFixedRole && (
              <div
                className={`role-tabs ${role === 'hospital' ? 'is-hospital' : ''} ${
                  role === 'bank' ? 'is-bank' : ''
                }`}
              >
                <button
                  type="button"
                  className={`role-tab ${role === 'user' ? 'active' : ''}`}
                  aria-pressed={role === 'user'}
                  onClick={() => setRole('user')}
                >
                  👤 User
                </button>
                <button
                  type="button"
                  className={`role-tab ${role === 'hospital' ? 'active' : ''}`}
                  aria-pressed={role === 'hospital'}
                  onClick={() => setRole('hospital')}
                >
                  🚑 Hospital
                </button>
                <button
                  type="button"
                  className={`role-tab ${role === 'bank' ? 'active' : ''}`}
                  aria-pressed={role === 'bank'}
                  onClick={() => setRole('bank')}
                >
                  🏥 Blood Bank
                </button>
              </div>
            )}

            <div className="auth-body">
              {!isSupabaseConfigured && (
                <div className="error-msg" role="alert">
                  Supabase is not configured. Check your <code>.env</code> file.
                </div>
              )}
              {error && (
                <div className="error-msg" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <label className="form-label">Password</label>
                    <Link
                      to="/forgot-password"
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--primary)',
                        textDecoration: 'none',
                        fontWeight: 600,
                      }}
                    >
                      Forgot Password?
                    </Link>
                  </div>
                  <div className="password-wrapper">
                    <input
                      type={showPass ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPass((p) => !p)}
                      title="Toggle password visibility"
                    >
                      {showPass ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting
                    ? 'Signing in...'
                    : role === 'user'
                    ? 'Sign In'
                    : `Sign In as ${role === 'bank' ? 'Blood Bank' : 'Hospital'}`}
                </button>
              </form>

              <div className="demo-fill-box">
                <span className="demo-fill-label">
                  Demo accounts (password: <code>admin123</code>)
                </span>
                <div className="demo-fill-row">
                  <button
                    type="button"
                    className="demo-pill"
                    onClick={() => fillDemo('user', 'user@bloodsync.com')}
                  >
                    Donor
                  </button>
                  <button
                    type="button"
                    className="demo-pill"
                    onClick={() => fillDemo('hospital', 'hospital@bloodsync.com')}
                  >
                    Hospital
                  </button>
                  <button
                    type="button"
                    className="demo-pill"
                    onClick={() => fillDemo('bank', 'bank@bloodsync.com')}
                  >
                    Blood Bank
                  </button>
                </div>
              </div>
            </div>

            <div className="auth-footer">
              Don&apos;t have an account?{' '}
              <Link to={`/register?role=${role}`}>Create one</Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
