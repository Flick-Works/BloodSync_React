import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Droplet,
  Heart,
  Building2,
  Activity,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { checkRateLimit } from '../lib/security';
import Footer from '../components/Footer';

const ROLES = [
  { id: 'user', label: 'Donor', icon: Heart },
  { id: 'hospital', label: 'Hospital', icon: Building2 },
  { id: 'bank', label: 'Blood bank', icon: Activity },
];

export default function Login() {
  const { signIn, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fixedRole = searchParams.get('role');
  const hasFixedRole = ROLES.some((r) => r.id === fixedRole);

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
      setError(`Too many login attempts. Please wait ${rl.retryAfterSec}s.`);
      return;
    }
    setSubmitting(true);
    try {
      const { profile } = await signIn(email.trim(), password);
      if (!profile || !profile.role) {
        setError(
          'Signed in successfully, but your profile could not be loaded from Supabase. Ensure your user exists in public.profiles and RLS allows SELECT for auth.uid() = id.'
        );
        return;
      }
      navigate(`/${profile.role}`, { replace: true });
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
            <Link to="/" className="lp-nav-link">Home</Link>
            <Link to="/centers" className="lp-nav-link">Find centers</Link>
            <Link to={`/register?role=${role}`} className="lp-btn-outline" style={{ height: 38 }}>
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <main className="au-main">
        <div className="au-card">
          <div className="au-head">
            <h1>Sign in to BloodSync</h1>
            <p>Access your donor, hospital, or blood bank workspace.</p>
          </div>

          <div className="au-roles" role="tablist">
            {ROLES.map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={role === r.id}
                  className={`au-role-btn ${role === r.id ? 'is-active' : ''}`}
                  onClick={() => setRole(r.id)}
                >
                  <Icon size={15} strokeWidth={1.6} />
                  <span>{r.label}</span>
                </button>
              );
            })}
          </div>

          {!isSupabaseConfigured && (
            <div className="au-alert is-error">
              Supabase is not configured. Check your <code>.env</code> file.
            </div>
          )}
          {error && <div className="au-alert is-error">{error}</div>}

          <form onSubmit={handleSubmit} className="au-form">
            <label className="au-field">
              <span>Email address</span>
              <input
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label className="au-field">
              <span className="au-label-row">
                <span>Password</span>
                <Link to="/forgot-password" className="au-link">
                  Forgot password?
                </Link>
              </span>
              <div className="au-pass-wrap">
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="au-pass-toggle"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <button type="submit" className="lp-btn-primary lp-btn-lg au-submit" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="au-demo">
            <span>Quick demo fill (password: <code>admin123</code>)</span>
            <div className="au-demo-row">
              <button type="button" onClick={() => fillDemo('user', 'user@bloodsync.com')}>
                Donor
              </button>
              <button type="button" onClick={() => fillDemo('hospital', 'hospital@bloodsync.com')}>
                Hospital
              </button>
              <button type="button" onClick={() => fillDemo('bank', 'bank@bloodsync.com')}>
                Blood bank
              </button>
            </div>
          </div>

          <p className="au-foot">
            Don&apos;t have an account?{' '}
            <Link to={`/register?role=${role}`} className="au-link">
              Create one
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
