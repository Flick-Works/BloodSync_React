import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Droplets, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
    phone: '',
    city: '',
    address: '',
  });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const data = await signUp(form);
      if (data?.session) {
        navigate(`/${form.role}`, { replace: true });
      } else {
        setMessage(
          'Account created! Please check your email to verify your account, then sign in.'
        );
      }
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container auth-page">
      <div className="auth-card auth-card-wide">
        <Link to="/" className="brand-link">
          <Droplets size={22} className="icon-inline" />
          <span>BloodSync</span>
        </Link>
        <h2>Create an account</h2>
        <p className="muted-sm">Join as a Donor, Hospital, or Blood Bank.</p>

        {error && <div className="alert error">{error}</div>}
        {message && <div className="alert success">{message}</div>}

        <form onSubmit={handleSubmit} className="form">
          <div className="form-row">
            <label>
              Full Name / Center Name
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g. Vansh Patel"
              />
            </label>

            <label>
              Role
              <select
                value={form.role}
                onChange={(e) => updateField('role', e.target.value)}
              >
                <option value="user">Donor / User</option>
                <option value="hospital">Hospital</option>
                <option value="bank">Blood Bank</option>
              </select>
            </label>
          </div>

          <div className="form-row">
            <label>
              Email
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="you@example.com"
              />
            </label>

            <label>
              Phone
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="+91 9876543210"
              />
            </label>
          </div>

          <div className="form-row">
            <label>
              City
              <input
                type="text"
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="Ahmedabad"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                placeholder="Min 6 characters"
              />
            </label>
          </div>

          <label>
            Address
            <input
              type="text"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Street / Area"
            />
          </label>

          <button type="submit" className="btn primary" disabled={submitting}>
            <UserPlus size={16} />
            <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
