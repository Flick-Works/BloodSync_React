import { Routes, Route, Link } from 'react-router-dom';
import {
  Droplets,
  ShieldCheck,
  MapPin,
  Building2,
  HeartHandshake,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';

function Home() {
  const { user, profile, isSupabaseConfigured } = useAuth();

  return (
    <main className="container">
      <header className="hero">
        <div className="badge">
          <Droplets size={16} />
          <span>BloodSync React + Supabase</span>
        </div>
        <h1>
          Connect Donors, Hospitals &amp; Blood Banks in <span>Real Time</span>
        </h1>
        <p className="subtitle">
          Open-source blood coordination platform rebuilt with React, Vite, Supabase
          (PostgreSQL + Auth + Realtime + RLS), and deployed on GitHub Pages.
        </p>

        <div className="cta-row">
          {user ? (
            <Link to={`/${profile?.role || 'user'}`} className="btn primary">
              <span>Go to Dashboard</span>
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn primary">
                <LogIn size={16} />
                <span>Sign In</span>
              </Link>
              <Link to="/register" className="btn secondary">
                <UserPlus size={16} />
                <span>Create Account</span>
              </Link>
            </>
          )}
        </div>

        <div className="status-pill" data-ok={isSupabaseConfigured}>
          <ShieldCheck size={16} />
          <span>
            {isSupabaseConfigured
              ? 'Supabase environment connected'
              : 'Demo mode: copy .env.example to .env to connect Supabase'}
          </span>
        </div>

        <div className="grid">
          <div className="card">
            <HeartHandshake size={22} className="icon" />
            <h3>Donor Portal</h3>
            <p>Find nearby urgent requests, track donations, and manage eligibility.</p>
          </div>
          <div className="card">
            <Building2 size={22} className="icon" />
            <h3>Hospital Portal</h3>
            <p>Raise blood requests, check live availability, and monitor fulfillment.</p>
          </div>
          <div className="card">
            <MapPin size={22} className="icon" />
            <h3>Blood Bank Portal</h3>
            <p>Manage inventory atomically with Postgres RPC transactions and live sync.</p>
          </div>
        </div>
      </header>

      <footer className="footer">
        <span>Made with &#10084;&#65039; by <strong>Vansh</strong></span>
        <span>&middot;</span>
        <Link to="/status">System Status</Link>
      </footer>
    </main>
  );
}

function StatusPage() {
  const { isSupabaseConfigured } = useAuth();
  return (
    <main className="container">
      <div className="card" style={{ maxWidth: 640, margin: '64px auto' }}>
        <h2>System Status</h2>
        <p style={{ marginTop: 8, color: '#a8a8b3' }}>
          Frontend: Ready (React + Vite + HashRouter)
        </p>
        <p style={{ marginTop: 6, color: '#a8a8b3' }}>
          Supabase Configured: <strong>{isSupabaseConfigured ? 'Yes' : 'No (.env not set)'}</strong>
        </p>
        <Link to="/" className="back-link">
          &larr; Back to Home
        </Link>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/status" element={<StatusPage />} />
        <Route
          path="/user"
          element={
            <ProtectedRoute allowedRoles={['user']}>
              <Dashboard role="user" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hospital"
          element={
            <ProtectedRoute allowedRoles={['hospital']}>
              <Dashboard role="hospital" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/bank"
          element={
            <ProtectedRoute allowedRoles={['bank']}>
              <Dashboard role="bank" />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AuthProvider>
  );
}
