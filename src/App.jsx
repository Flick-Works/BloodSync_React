import { Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Centers from './pages/Centers';
import VerifyCertificate from './pages/VerifyCertificate';
import Certificate from './pages/Certificate';
import RequestDetails from './pages/RequestDetails';
import Terms from './pages/Terms';
import Footer from './components/Footer';

function StatusPage() {
  const { isSupabaseConfigured } = useAuth();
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
      <main className="page-wrapper user-dashboard">
        <div className="card" style={{ maxWidth: 640, margin: '48px auto', padding: 32 }}>
          <span className="dashboard-eyebrow">SYSTEM STATUS</span>
          <h2 style={{ marginBottom: 12 }}>System Verification</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>
            Frontend: Ready (React + Vite + HashRouter + OG BloodSync Ruby-Glass UI)
          </p>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            Supabase Connected: <strong>{isSupabaseConfigured ? 'Yes ✅' : 'No (.env not set)'}</strong>
          </p>
          <Link to="/" className="nav-btn nav-btn-primary">
            ← Back to Home
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/centers" element={<Centers />} />
        <Route path="/verify" element={<VerifyCertificate />} />
        <Route path="/certificate/:id" element={<Certificate />} />
        <Route path="/request/:id" element={<RequestDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/terms" element={<Terms />} />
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
        <Route path="*" element={<Home />} />
      </Routes>
    </AuthProvider>
  );
}
