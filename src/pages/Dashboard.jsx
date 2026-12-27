import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import Footer from '../components/Footer';

const BLOOD_TYPES = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];

const ROLE_LABELS = {
  user: 'USER PORTAL',
  hospital: 'HOSPITAL PORTAL',
  bank: 'BLOOD BANK PORTAL',
};

const ROLE_TITLES = {
  user: 'Donor & Recipient Dashboard',
  hospital: 'Hospital Care Hub',
  bank: 'Blood Bank Command Center',
};

export default function Dashboard({ role }) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    centers: 0,
    donations: 0,
    requests: 0,
    totalUnits: 0,
  });
  const [inventory, setInventory] = useState([]);

  useEffect(() => {
    if (!supabase || !user) return;
    async function load() {
      const [
        { count: centerCount },
        { count: donationCount },
        { count: requestCount },
        { data: invRows },
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .in('role', ['bank', 'hospital']),
        supabase.from('donations').select('*', { count: 'exact', head: true }),
        supabase.from('requests').select('*', { count: 'exact', head: true }),
        supabase.from('inventory').select('blood_type, units'),
      ]);

      const totals = BLOOD_TYPES.reduce((acc, t) => ({ ...acc, [t]: 0 }), {});
      let grand = 0;
      (invRows || []).forEach((r) => {
        if (totals[r.blood_type] !== undefined) {
          totals[r.blood_type] += r.units;
          grand += r.units;
        }
      });

      setStats({
        centers: centerCount ?? 0,
        donations: donationCount ?? 0,
        requests: requestCount ?? 0,
        totalUnits: grand,
      });
      setInventory(BLOOD_TYPES.map((t) => ({ blood_type: t, units: totals[t] })));
    }
    load();
  }, [user]);

  async function handleLogout() {
    await signOut();
    navigate('/', { replace: true });
  }

  const displayName = profile?.name || user?.email?.split('@')[0] || 'User';

  return (
    <>
      <nav className="navbar" aria-label="Dashboard navigation">
        <Link to="/" className="navbar-brand">
          <div className="logo">🩸</div>
          BloodSync
        </Link>
        <div className="navbar-actions">
          <Link to="/" className="nav-btn nav-btn-ghost">
            🏠 Home
          </Link>
          <Link to="/centers" className="nav-btn nav-btn-highlight">
            📍 Find Centers
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="nav-btn nav-btn-primary"
          >
            Sign Out
          </button>
        </div>
      </nav>

      <main className="page-wrapper user-dashboard">
        <div className="page-header">
          <div>
            <span className="dashboard-eyebrow">{ROLE_LABELS[role] || 'PORTAL'}</span>
            <h1>Welcome, {displayName}</h1>
            <p>{ROLE_TITLES[role] || 'Connected to BloodSync via Supabase Free Tier.'}</p>
          </div>
          <div className="dashboard-status">
            <span></span> Live · Supabase Free Tier
          </div>
        </div>

        <div className="dashboard-stats">
          <div className="dashboard-stat">
            <div className="dashboard-stat-icon">🩸</div>
            <div>
              <span>Total Blood Units</span>
              <strong>{stats.totalUnits}</strong>
            </div>
          </div>
          <div className="dashboard-stat">
            <div className="dashboard-stat-icon stat-icon-blue">🏥</div>
            <div>
              <span>Active Centers</span>
              <strong>{stats.centers}</strong>
            </div>
          </div>
          <div className="dashboard-stat">
            <div className="dashboard-stat-icon stat-icon-green">❤️</div>
            <div>
              <span>Donations / Requests</span>
              <strong>
                {stats.donations} / {stats.requests}
              </strong>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: 28, marginBottom: 24 }}>
          <h2 style={{ marginBottom: 16, fontSize: '1.2rem' }}>
            🩸 Live Blood Availability Snapshot
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              gap: 12,
            }}
          >
            {inventory.map((item) => (
              <div
                key={item.blood_type}
                style={{
                  background: item.units < 5 ? 'var(--danger-bg)' : 'var(--surface-alt)',
                  border: `1px solid ${item.units < 5 ? 'var(--danger-border)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius)',
                  padding: '16px 12px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: '1.25rem',
                    color: 'var(--primary)',
                  }}
                >
                  {item.blood_type}
                </div>
                <div
                  style={{
                    fontSize: '0.84rem',
                    color: 'var(--text-secondary)',
                    marginTop: 4,
                  }}
                >
                  {item.units} units
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="portal-grid">
          <Link to="/centers" className="portal-card portal-card-donor">
            <div className="portal-card-top">
              <span className="portal-icon portal-icon-user">📍</span>
              <span className="portal-card-number">01 / DIRECTORY</span>
            </div>
            <h3>Find a Center</h3>
            <p>Search blood banks and hospitals by city and required blood group.</p>
            <span className="portal-link">Explore centers ↗</span>
          </Link>
          <div className="portal-card portal-card-hospital">
            <div className="portal-card-top">
              <span className="portal-icon portal-icon-hospital">✚</span>
              <span className="portal-card-number">02 / REQUESTS</span>
            </div>
            <h3>Blood Requests</h3>
            <p>Emergency &amp; standard blood request workflow powered by Supabase RPC.</p>
            <span className="portal-link">Coming next →</span>
          </div>
          <div className="portal-card portal-card-bank">
            <div className="portal-card-top">
              <span className="portal-icon portal-icon-bank">♥</span>
              <span className="portal-card-number">03 / DONATIONS</span>
            </div>
            <h3>Donation Pledges</h3>
            <p>Track donations and unlock verified certificates of appreciation.</p>
            <span className="portal-link">Coming next →</span>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
