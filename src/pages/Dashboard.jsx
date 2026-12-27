import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Droplets,
  LogOut,
  HeartHandshake,
  Activity,
  MapPin,
  Clock,
  ShieldCheck,
  PlusCircle,
  Bell,
  Building2,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

const BLOOD_TYPES = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];

const ROLE_META = {
  user: {
    title: 'Donor / User Portal',
    subtitle: 'Find blood, pledge donations, and track your requests in real time.',
    icon: HeartHandshake,
  },
  hospital: {
    title: 'Hospital Operations Hub',
    subtitle: 'Raise emergency requisitions and monitor fulfillment status.',
    icon: Building2,
  },
  bank: {
    title: 'Blood Bank Command',
    subtitle: 'Manage live stock levels, verify donations, and dispatch units.',
    icon: Activity,
  },
};

export default function Dashboard({ role }) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const meta = ROLE_META[role] || ROLE_META.user;
  const RoleIcon = meta.icon;

  const [stats, setStats] = useState({
    centers: 0,
    donations: 0,
    requests: 0,
    totalUnits: 0,
  });
  const [inventory, setInventory] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!supabase || !user) return;

    async function loadDashboardData() {
      const [{ count: centerCount }, { count: donationCount }, { count: requestCount }, { data: invRows }] =
        await Promise.all([
          supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true })
            .in('role', ['bank', 'hospital']),
          supabase
            .from('donations')
            .select('*', { count: 'exact', head: true }),
          supabase
            .from('requests')
            .select('*', { count: 'exact', head: true }),
          supabase.from('inventory').select('blood_type, units'),
        ]);

      const totalsByType = BLOOD_TYPES.reduce((acc, type) => {
        acc[type] = 0;
        return acc;
      }, {});
      let grandTotal = 0;
      (invRows || []).forEach((row) => {
        if (totalsByType[row.blood_type] !== undefined) {
          totalsByType[row.blood_type] += row.units;
          grandTotal += row.units;
        }
      });

      setStats({
        centers: centerCount ?? 0,
        donations: donationCount ?? 0,
        requests: requestCount ?? 0,
        totalUnits: grandTotal,
      });
      setInventory(
        BLOOD_TYPES.map((type) => ({ blood_type: type, units: totalsByType[type] }))
      );
    }

    loadDashboardData();
  }, [user]);

  async function handleLogout() {
    await signOut();
    navigate('/login', { replace: true });
  }

  const displayName = profile?.name || user?.email?.split('@')[0] || 'User';

  return (
    <div className="app-shell">
      <header className="dash-topbar">
        <div className="dash-brand">
          <div className="brand-icon-wrap">
            <Droplets size={18} />
          </div>
          <div>
            <strong>BloodSync</strong>
            <span className="dash-brand-sub">{meta.title}</span>
          </div>
        </div>

        <nav className="dash-nav">
          <button
            className={`nav-tab ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={`nav-tab ${activeTab === 'inventory' ? 'active' : ''}`}
            onClick={() => setActiveTab('inventory')}
          >
            Blood Stock
          </button>
          <button
            className={`nav-tab ${activeTab === 'activity' ? 'active' : ''}`}
            onClick={() => setActiveTab('activity')}
          >
            Activity
          </button>
        </nav>

        <div className="dash-actions">
          <span className="user-pill">
            <UserCheck size={14} />
            <span>{displayName}</span>
          </span>
          <button onClick={handleLogout} className="btn secondary btn-sm">
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="dash-main">
        <section className="dash-hero">
          <div>
            <div className="badge" style={{ marginBottom: 10 }}>
              <RoleIcon size={14} />
              <span>{meta.title}</span>
            </div>
            <h2>Welcome back, {displayName}</h2>
            <p className="muted-sm">{meta.subtitle}</p>
          </div>
          <div className="dash-hero-badges">
            <span className="live-dot">
              <i /> Supabase Connected (Free Tier)
            </span>
          </div>
        </section>

        <section className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-head">
              <span>Total Blood Units</span>
              <Droplets size={18} className="kpi-icon red" />
            </div>
            <div className="kpi-value">{stats.totalUnits}</div>
            <div className="kpi-note">Across all blood groups</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-head">
              <span>Active Centers</span>
              <MapPin size={18} className="kpi-icon blue" />
            </div>
            <div className="kpi-value">{stats.centers}</div>
            <div className="kpi-note">Blood banks &amp; hospitals</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-head">
              <span>Donations</span>
              <HeartHandshake size={18} className="kpi-icon green" />
            </div>
            <div className="kpi-value">{stats.donations}</div>
            <div className="kpi-note">Recorded pledges</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-head">
              <span>Requests</span>
              <Clock size={18} className="kpi-icon amber" />
            </div>
            <div className="kpi-value">{stats.requests}</div>
            <div className="kpi-note">Standard &amp; urgent</div>
          </div>
        </section>

        {activeTab === 'overview' && (
          <section className="dash-split">
            <div className="card">
              <div className="card-head">
                <h3>Blood Availability Snapshot</h3>
                <span className="muted-xs">Live from Supabase</span>
              </div>
              <div className="blood-grid">
                {inventory.map((item) => (
                  <div
                    key={item.blood_type}
                    className={`blood-tile ${item.units < 5 ? 'low' : ''}`}
                  >
                    <span className="bt-label">{item.blood_type}</span>
                    <span className="bt-units">{item.units} units</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <h3>Quick Actions</h3>
                <span className="muted-xs">Role: {role}</span>
              </div>
              <div className="action-list">
                <div className="action-item">
                  <PlusCircle size={18} className="icon-inline" />
                  <div>
                    <strong>{role === 'bank' ? 'Update Inventory' : 'Request Blood'}</strong>
                    <p className="muted-xs">Next module: connect form to Supabase RPC</p>
                  </div>
                </div>
                <div className="action-item">
                  <HeartHandshake size={18} className="icon-inline" />
                  <div>
                    <strong>{role === 'bank' ? 'Verify Donations' : 'Pledge Donation'}</strong>
                    <p className="muted-xs">Two-stage verification &amp; certificate</p>
                  </div>
                </div>
                <div className="action-item">
                  <Bell size={18} className="icon-inline" />
                  <div>
                    <strong>Realtime Alerts</strong>
                    <p className="muted-xs">Instant sync via Supabase Realtime</p>
                  </div>
                </div>
                <div className="action-item">
                  <ShieldCheck size={18} className="icon-inline" />
                  <div>
                    <strong>100% Free Stack</strong>
                    <p className="muted-xs">React + Vite + Supabase Free + GitHub Pages</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'inventory' && (
          <section className="card">
            <div className="card-head">
              <h3>All Blood Groups Stock</h3>
              <span className="muted-xs">Aggregated across registered centers</span>
            </div>
            <div className="blood-grid blood-grid-lg">
              {inventory.map((item) => (
                <div
                  key={item.blood_type}
                  className={`blood-tile ${item.units < 5 ? 'low' : ''}`}
                >
                  <span className="bt-label">{item.blood_type}</span>
                  <span className="bt-units">{item.units} units</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'activity' && (
          <section className="card">
            <div className="card-head">
              <h3>Recent Activity</h3>
              <span className="muted-xs">Signed in as {user?.email}</span>
            </div>
            <p className="muted-sm" style={{ marginTop: 12 }}>
              No donations or requests yet. Once we add the Donate &amp; Request forms,
              your live feed will appear here automatically.
            </p>
          </section>
        )}
      </main>

      <footer className="dash-footer">
        <span>Made with &#10084;&#65039; by <strong>Vansh</strong></span>
        <span>&middot;</span>
        <span>100% Free &amp; Open Source</span>
      </footer>
    </div>
  );
}
