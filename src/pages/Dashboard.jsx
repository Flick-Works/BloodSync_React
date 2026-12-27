import { useNavigate } from 'react-router-dom';
import { LogOut, Droplets, UserCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const ROLE_LABELS = {
  user: 'Donor / User Portal',
  hospital: 'Hospital Portal',
  bank: 'Blood Bank Portal',
};

export default function Dashboard({ role }) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <main className="container">
      <header className="topbar">
        <div className="brand-link" style={{ marginBottom: 0 }}>
          <Droplets size={22} className="icon-inline" />
          <span>BloodSync</span>
        </div>
        <button onClick={handleLogout} className="btn secondary">
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </header>

      <section className="card" style={{ marginTop: 24 }}>
        <div className="badge" style={{ marginBottom: 14 }}>
          <UserCheck size={15} />
          <span>{ROLE_LABELS[role] || 'Dashboard'}</span>
        </div>
        <h2 style={{ fontSize: '1.6rem', marginBottom: 8 }}>
          Welcome, {profile?.name || user?.email}
        </h2>
        <p className="muted-sm">
          Signed in as <strong>{user?.email}</strong>
          {profile?.city ? ` · ${profile.city}` : ''}
        </p>
        <p style={{ marginTop: 18, color: '#a1a1aa', lineHeight: 1.6 }}>
          Auth is connected cleanly with Supabase! Next we can wire live{' '}
          <strong>inventory</strong>, <strong>donations</strong>,{' '}
          <strong>requests</strong>, and <strong>real-time updates</strong> right here.
        </p>
      </section>

      <footer className="footer">
        <span>Made with &#10084;&#65039; by <strong>Vansh</strong></span>
      </footer>
    </main>
  );
}
