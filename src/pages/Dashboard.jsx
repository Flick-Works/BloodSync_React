import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { SEED_CENTERS } from '../data/seedData';
import {
  BLOOD_TYPES,
  exportReportCsv,
  getCompatibleDonorTypes,
} from '../lib/bloodLogic';
import Footer from '../components/Footer';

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

const STORAGE_KEY_DONATIONS = 'bloodsync_demo_donations';
const STORAGE_KEY_REQUESTS = 'bloodsync_demo_requests';

export default function Dashboard({ role }) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [notice, setNotice] = useState('');

  // Combined inventory: live Supabase + 37 Gujarat seed centers
  const [liveDonations, setLiveDonations] = useState([]);
  const [liveRequests, setLiveRequests] = useState([]);
  const [demoDonations, setDemoDonations] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_DONATIONS) || '[]');
    } catch {
      return [];
    }
  });
  const [demoRequests, setDemoRequests] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_REQUESTS) || '[]');
    } catch {
      return [];
    }
  });

  // Editable stock for Blood Bank role (persisted locally for demo)
  const [bankStock, setBankStock] = useState(() => {
    const firstBank = SEED_CENTERS.find((c) => c.role === 'bank');
    return { ...(firstBank?.stock || {}) };
  });

  // Forms
  const [donateForm, setDonateForm] = useState({
    centerId: String(SEED_CENTERS[0]?.id || 1),
    bloodType: 'O+',
    units: 1,
    phone: profile?.phone || '+91 ',
    age: 24,
  });
  const [reqForm, setReqForm] = useState({
    centerId: String(SEED_CENTERS[0]?.id || 1),
    bloodType: 'A+',
    units: 2,
    phone: profile?.phone || '+91 ',
    locationAddress: profile?.city || 'Ahmedabad',
    isUrgent: false,
  });

  useEffect(() => {
    if (!supabase || !user) return;
    async function load() {
      const [{ data: donRows }, { data: reqRows }] = await Promise.all([
        supabase.from('donations').select('*').order('created_at', { ascending: false }).limit(25),
        supabase.from('requests').select('*').order('is_urgent', { ascending: false }).order('created_at', { ascending: false }).limit(25),
      ]);
      if (donRows) setLiveDonations(donRows);
      if (reqRows) setLiveRequests(reqRows);
    }
    load();
  }, [user]);

  // Persist demo pledges/requests so users can refresh and still see them
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_DONATIONS, JSON.stringify(demoDonations));
  }, [demoDonations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_REQUESTS, JSON.stringify(demoRequests));
  }, [demoRequests]);

  const inventorySummary = useMemo(() => {
    const totals = BLOOD_TYPES.reduce((acc, t) => ({ ...acc, [t]: 0 }), {});
    let grand = 0;
    SEED_CENTERS.forEach((c) => {
      BLOOD_TYPES.forEach((bt) => {
        const qty = Number(c.stock?.[bt] || 0);
        totals[bt] += qty;
        grand += qty;
      });
    });
    return {
      grand,
      rows: BLOOD_TYPES.map((t) => ({ blood_type: t, units: totals[t] })),
    };
  }, []);

  const allDonations = [...liveDonations, ...demoDonations];
  const allRequests = [...liveRequests, ...demoRequests];

  function flash(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  }

  function submitDonation(e) {
    e.preventDefault();
    const center = SEED_CENTERS.find((c) => String(c.id) === String(donateForm.centerId));
    const entry = {
      id: Date.now(),
      name: profile?.name || user?.email?.split('@')[0] || 'Donor',
      center_name: center?.name || 'Ahmedabad Red Cross Blood Centre',
      blood_type: donateForm.bloodType,
      units: Number(donateForm.units),
      phone: donateForm.phone,
      age: Number(donateForm.age),
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    setDemoDonations((prev) => [entry, ...prev]);
    flash(`Donation pledge submitted for ${entry.blood_type} (${entry.units} unit) at ${entry.center_name}!`);
    setActiveTab('activity');
  }

  function submitRequest(e) {
    e.preventDefault();
    const center = SEED_CENTERS.find((c) => String(c.id) === String(reqForm.centerId));
    const entry = {
      id: Date.now(),
      requester_name: profile?.name || user?.email?.split('@')[0] || 'Requester',
      requester_type: role === 'hospital' ? 'hospital' : 'user',
      center_name: center?.name || 'Ahmedabad Red Cross Blood Centre',
      blood_type: reqForm.bloodType,
      units: Number(reqForm.units),
      phone: reqForm.phone,
      location_address: reqForm.locationAddress,
      is_urgent: Boolean(reqForm.isUrgent),
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    setDemoRequests((prev) => [entry, ...prev]);
    flash(
      `${entry.is_urgent ? '🚨 EMERGENCY ' : ''}Request submitted for ${entry.units} unit(s) of ${entry.blood_type}!`
    );
    setActiveTab('activity');
  }

  function adjustStock(bt, delta) {
    setBankStock((prev) => ({
      ...prev,
      [bt]: Math.max(0, Number(prev[bt] || 0) + delta),
    }));
  }

  function handleExportCsv() {
    exportReportCsv({
      centerName: profile?.name || 'BloodSync',
      inventory: inventorySummary.rows,
      donations: allDonations,
    });
    flash('Sanitized CSV report downloaded!');
  }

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
            📍 Find Centers (37)
          </Link>
          <button
            type="button"
            onClick={handleExportCsv}
            className="nav-btn nav-btn-ghost"
          >
            ⬇ Export CSV
          </button>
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
            <p>{ROLE_TITLES[role] || 'Connected to BloodSync.'}</p>
          </div>
          <div className="dashboard-status">
            <span></span> Live · {SEED_CENTERS.length} Gujarat Centers Loaded
          </div>
        </div>

        {notice && (
          <div
            className="error-msg"
            style={{
              background: 'var(--success-bg)',
              color: 'var(--success)',
              borderColor: 'var(--success-border)',
              marginBottom: 20,
            }}
          >
            {notice}
          </div>
        )}

        <div className="dashboard-stats">
          <div className="dashboard-stat">
            <div className="dashboard-stat-icon">🩸</div>
            <div>
              <span>Total Blood Units</span>
              <strong>{inventorySummary.grand}</strong>
            </div>
          </div>
          <div className="dashboard-stat">
            <div className="dashboard-stat-icon stat-icon-blue">🏥</div>
            <div>
              <span>Registered Centers</span>
              <strong>{SEED_CENTERS.length}</strong>
            </div>
          </div>
          <div className="dashboard-stat">
            <div className="dashboard-stat-icon stat-icon-green">❤️</div>
            <div>
              <span>Donations / Requests</span>
              <strong>
                {allDonations.length} / {allRequests.length}
              </strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
          {[
            ['overview', '📊 Overview & Stock'],
            ['donate', '💉 Pledge Donation'],
            ['request', '🚨 Request Blood'],
            ['activity', '📋 Activity Queue'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`nav-btn ${activeTab === id ? 'nav-btn-primary' : 'nav-btn-ghost'}`}
              style={{
                border: activeTab === id ? 'none' : '1px solid var(--border)',
                background: activeTab === id ? 'var(--primary)' : 'var(--surface)',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="card" style={{ padding: 28, marginBottom: 24 }}>
            <h2 style={{ marginBottom: 16, fontSize: '1.2rem' }}>
              {role === 'bank'
                ? '🩸 Manage Your Center Inventory'
                : '🩸 Gujarat Live Blood Stock Snapshot'}
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: 12,
              }}
            >
              {(role === 'bank'
                ? BLOOD_TYPES.map((bt) => ({ blood_type: bt, units: bankStock[bt] || 0 }))
                : inventorySummary.rows
              ).map((item) => (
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
                  <div style={{ fontWeight: 800, fontSize: '1.25rem', color: 'var(--primary)' }}>
                    {item.blood_type}
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {item.units} units
                  </div>
                  {role === 'bank' && (
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 8 }}>
                      <button
                        type="button"
                        onClick={() => adjustStock(item.blood_type, -1)}
                        style={{ padding: '2px 8px', borderRadius: 6, border: '1px solid var(--border)', cursor: 'pointer' }}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustStock(item.blood_type, 1)}
                        style={{ padding: '2px 8px', borderRadius: 6, border: '1px solid var(--border)', cursor: 'pointer' }}
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'donate' && (
          <div className="card" style={{ padding: 28, maxWidth: 680 }}>
            <h2 style={{ marginBottom: 16 }}>💉 Pledge a Blood Donation</h2>
            <form onSubmit={submitDonation}>
              <div className="form-group">
                <label className="form-label">Select Blood Center</label>
                <select
                  className="form-input"
                  value={donateForm.centerId}
                  onChange={(e) => setDonateForm({ ...donateForm, centerId: e.target.value })}
                >
                  {SEED_CENTERS.filter((c) => c.role === 'bank').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Blood Type</label>
                  <select
                    className="form-input"
                    value={donateForm.bloodType}
                    onChange={(e) => setDonateForm({ ...donateForm, bloodType: e.target.value })}
                  >
                    {BLOOD_TYPES.map((bt) => (
                      <option key={bt}>{bt}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Age (18–75)</label>
                  <input
                    type="number"
                    min={18}
                    max={75}
                    className="form-input"
                    value={donateForm.age}
                    onChange={(e) => setDonateForm({ ...donateForm, age: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  className="form-input"
                  value={donateForm.phone}
                  onChange={(e) => setDonateForm({ ...donateForm, phone: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="nav-btn nav-btn-primary" style={{ padding: '12px 24px' }}>
                Submit Donation Pledge ↗
              </button>
            </form>
          </div>
        )}

        {activeTab === 'request' && (
          <div className="card" style={{ padding: 28, maxWidth: 680 }}>
            <h2 style={{ marginBottom: 8 }}>🚨 Submit Blood Request</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 16 }}>
              ABO/Rh Compatible Donor Groups for <strong>{reqForm.bloodType}</strong>:{' '}
              {getCompatibleDonorTypes(reqForm.bloodType).join(', ')}
            </p>
            <form onSubmit={submitRequest}>
              <div className="form-group">
                <label className="form-label">Destination Blood Bank / Hospital</label>
                <select
                  className="form-input"
                  value={reqForm.centerId}
                  onChange={(e) => setReqForm({ ...reqForm, centerId: e.target.value })}
                >
                  {SEED_CENTERS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Required Blood Type</label>
                  <select
                    className="form-input"
                    value={reqForm.bloodType}
                    onChange={(e) => setReqForm({ ...reqForm, bloodType: e.target.value })}
                  >
                    {BLOOD_TYPES.map((bt) => (
                      <option key={bt}>{bt}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Units Needed</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    className="form-input"
                    value={reqForm.units}
                    onChange={(e) => setReqForm({ ...reqForm, units: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Location / Hospital Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={reqForm.locationAddress}
                  onChange={(e) => setReqForm({ ...reqForm, locationAddress: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={reqForm.isUrgent}
                    onChange={(e) => setReqForm({ ...reqForm, isUrgent: e.target.checked })}
                  />
                  <strong style={{ color: 'var(--primary)' }}>Mark as EMERGENCY Priority</strong>
                </label>
              </div>
              <button type="submit" className="nav-btn nav-btn-primary" style={{ padding: '12px 24px' }}>
                Submit Blood Request ↗
              </button>
            </form>
          </div>
        )}

        {activeTab === 'activity' && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div className="card" style={{ padding: 24 }}>
              <h3 style={{ marginBottom: 12 }}>🚨 Blood Requests ({allRequests.length})</h3>
              {allRequests.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No requests submitted yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {allRequests.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        padding: 14,
                        borderRadius: 'var(--radius)',
                        background: r.is_urgent ? 'var(--danger-bg)' : 'var(--surface-alt)',
                        border: `1px solid ${r.is_urgent ? 'var(--danger-border)' : 'var(--border)'}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong>
                          {r.is_urgent ? '🚨 URGENT · ' : ''}
                          {r.blood_type} ({r.units} units)
                        </strong>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                          {r.center_name || 'Center'} · {r.location_address || ''}
                        </div>
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--primary)', textTransform: 'uppercase' }}>
                        {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 24 }}>
              <h3 style={{ marginBottom: 12 }}>💉 Donation Pledges ({allDonations.length})</h3>
              {allDonations.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No donations pledged yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {allDonations.map((d) => (
                    <div
                      key={d.id}
                      style={{
                        padding: 14,
                        borderRadius: 'var(--radius)',
                        background: 'var(--surface-alt)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong>
                          {d.blood_type} ({d.units} unit) — {d.name}
                        </strong>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                          {d.center_name || 'Center'} · {d.phone}
                        </div>
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--success)', textTransform: 'uppercase' }}>
                        {d.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
