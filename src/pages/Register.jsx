import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { checkRateLimit, sanitizeText } from '../lib/security';
import Footer from '../components/Footer';

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = ['user', 'hospital', 'bank'].includes(searchParams.get('role'))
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
          'Account created! Please confirm your email in Supabase (or disable Confirm Email for testing), then sign in.'
        );
      }
    } catch (err) {
      setError(err.message || 'Registration failed.');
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
          <Link to="/" className="nav-btn nav-btn-ghost">
            ← Home
          </Link>
        </div>
      </nav>

      <div className="auth-wrapper">
        <div className="auth-layout animate-in">
          <aside className="auth-aside" style={{ minHeight: 620 }}>
            <div className="auth-aside-brand">
              <span>🩸</span> BloodSync
            </div>
            <div className="auth-aside-copy">
              <h2>Join the people keeping care in motion.</h2>
              <p>
                Create your BloodSync account and become part of a connected community
                built around timely blood support.
              </p>
            </div>
            <div className="auth-aside-note">
              <strong>1 account</strong>
              <span>One place to donate, request, and manage care.</span>
            </div>
          </aside>

          <div className="auth-card">
            <div className="auth-header">
              <h1>Create Account</h1>
              <p>Join BloodSync and save lives</p>
            </div>

            <div
              className={`role-tabs ${role === 'hospital' ? 'is-hospital' : ''} ${
                role === 'bank' ? 'is-bank' : ''
              }`}
            >
              <button
                type="button"
                className={`role-tab ${role === 'user' ? 'active' : ''}`}
                onClick={() => setRole('user')}
              >
                👤 User
              </button>
              <button
                type="button"
                className={`role-tab ${role === 'hospital' ? 'active' : ''}`}
                onClick={() => setRole('hospital')}
              >
                🚑 Hospital
              </button>
              <button
                type="button"
                className={`role-tab ${role === 'bank' ? 'active' : ''}`}
                onClick={() => setRole('bank')}
              >
                🏥 Blood Bank
              </button>
            </div>

            <div className="auth-body">
              {error && (
                <div className="error-msg" role="alert">
                  {error}
                </div>
              )}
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
                  <label className="form-label">
                    {role === 'bank'
                      ? 'Blood Bank Name'
                      : role === 'hospital'
                      ? 'Hospital Name'
                      : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder={
                      role === 'user' ? 'Enter your name' : 'Enter center name'
                    }
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    placeholder="+91 9876543210"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    required
                  />
                </div>

                {role === 'user' && (
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      type="date"
                      className="form-input"
                      max={new Date().toISOString().slice(0, 10)}
                      value={form.date_of_birth}
                      onChange={(e) => updateField('date_of_birth', e.target.value)}
                    />
                    {computedAge !== null && (
                      <div className="age-preview">
                        Age: {computedAge}{' '}
                        {computedAge < 18
                          ? '(Note: Donors must be 18+ to donate)'
                          : '· Eligible donor age ✓'}
                      </div>
                    )}
                  </div>
                )}

                {(role === 'hospital' || role === 'bank') && (
                  <>
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. Ahmedabad"
                        value={form.city}
                        onChange={(e) => updateField('city', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Full Address</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Enter full address"
                        value={form.address}
                        onChange={(e) => updateField('address', e.target.value)}
                      />
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="password-wrapper">
                    <input
                      type={showPass ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Min 6 characters"
                      minLength={6}
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPass((p) => !p)}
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
                  {submitting ? 'Creating account...' : 'Create Account'}
                </button>
              </form>
            </div>

            <div className="auth-footer">
              Already have an account?{' '}
              <Link to={`/login?role=${role}`}>Sign In</Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
