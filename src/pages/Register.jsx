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
import { checkRateLimit, sanitizeText } from '../lib/security';
import Footer from '../components/Footer';

const ROLES = [
  { id: 'user', label: 'Donor', icon: Heart },
  { id: 'hospital', label: 'Hospital', icon: Building2 },
  { id: 'bank', label: 'Blood bank', icon: Activity },
];

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = ROLES.some((r) => r.id === searchParams.get('role'))
    ? searchParams.get('role')
    : 'user';

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '+91 ',
    date_of_birth: '',
    city: '',
    address: '',
    password: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function computeAge(dobStr) {
    if (!dobStr) return null;
    const birth = new Date(dobStr);
    if (Number.isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
    return age >= 0 && age <= 120 ? age : null;
  }

  const computedAge = computeAge(form.date_of_birth);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!form.email.trim().toLowerCase().endsWith('@gmail.com')) {
      setError('Only @gmail.com email addresses are allowed to register.');
      return;
    }
    const rl = checkRateLimit('register', { maxAttempts: 4, windowMs: 60_000 });
    if (!rl.allowed) {
      setError(`Too many signup attempts. Please wait ${rl.retryAfterSec}s.`);
      return;
    }
    setSubmitting(true);
    try {
      const data = await signUp({
        ...form,
        name: sanitizeText(form.name, 100),
        city: sanitizeText(form.city, 80),
        address: sanitizeText(form.address, 200),
        role,
        age: role === 'user' ? computedAge : null,
      });
      if (data?.session) {
        navigate(`/${role}`, { replace: true });
      } else {
        setMessage(
          'Account created. Please confirm your email in Supabase (or disable Confirm Email for testing), then sign in.'
        );
      }
    } catch (err) {
      setError(err.message || 'Registration failed.');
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
            <Link to="/" className="lp-nav-link">Home</Link>
            <Link to="/centers" className="lp-nav-link">Find centers</Link>
            <Link to={`/login?role=${role}`} className="lp-btn-outline" style={{ height: 38 }}>
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main className="au-main">
        <div className="au-card au-card-wide">
          <div className="au-head">
            <h1>Create your account</h1>
            <p>Join BloodSync as a donor, hospital, or blood bank.</p>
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

          {error && <div className="au-alert is-error">{error}</div>}
          {message && <div className="au-alert is-success">{message}</div>}
          {role !== 'user' && (
            <div className="au-alert" style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af' }}>
              Hospital and blood bank accounts start as pending applications and require administrator approval before center features are enabled.
            </div>
          )}

          <form onSubmit={handleSubmit} className="au-form">
            <div className="au-row-2">
              <label className="au-field">
                <span>
                  {role === 'bank'
                    ? 'Blood bank name'
                    : role === 'hospital'
                    ? 'Hospital name'
                    : 'Full name'}
                </span>
                <input
                  type="text"
                  placeholder={role === 'user' ? 'Enter your name' : 'Enter center name'}
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  required
                />
              </label>

              <label className="au-field">
                <span>Email address</span>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="au-row-2">
              <label className="au-field">
                <span>Phone number</span>
                <input
                  type="tel"
                  placeholder="+91 9876543210"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  required
                />
              </label>

              {role === 'user' ? (
                <label className="au-field">
                  <span>Date of birth</span>
                  <input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={form.date_of_birth}
                    onChange={(e) => updateField('date_of_birth', e.target.value)}
                  />
                  {computedAge !== null && (
                    <small className="au-age">
                      Age {computedAge}{' '}
                      {computedAge < 18 ? '· Must be 18+ to donate' : '· Eligible'}
                    </small>
                  )}
                </label>
              ) : (
                <label className="au-field">
                  <span>City</span>
                  <input
                    type="text"
                    placeholder="e.g. Ahmedabad"
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                  />
                </label>
              )}
            </div>

            {role !== 'user' && (
              <label className="au-field">
                <span>Full address</span>
                <input
                  type="text"
                  placeholder="Street, area, landmark"
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                />
              </label>
            )}

            <label className="au-field">
              <span>Password</span>
              <div className="au-pass-wrap">
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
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
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="au-foot">
            Already have an account?{' '}
            <Link to={`/login?role=${role}`} className="au-link">
              Sign in
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
