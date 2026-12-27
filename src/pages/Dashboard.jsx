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
const STORAGE_KEY_NOTIFS = 'bloodsync_demo_notifications';
const STORAGE_KEY_BANK_STOCK = 'bloodsync_demo_bank_stock';

// Free Web Audio API emergency siren (exact port of OG bank.php siren)
function playUrgentSiren() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.linearRampToValueAtTime(980, now + 0.35);
    osc.frequency.linearRampToValueAtTime(660, now + 0.7);
    osc.frequency.linearRampToValueAtTime(980, now + 1.05);
    osc.start(now);
    osc.stop(now + 1.2);
  } catch {
    // Browser blocked autoplay before interaction
  }
}

export default function Dashboard({ role }) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const defaultTab = role === 'bank' ? 'overview' : role === 'hospital' ? 'request' : 'donate';
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setActiveTab(role === 'bank' ? 'overview' : role === 'hospital' ? 'request' : 'donate');
  }, [role]);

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
  const [notifications, setNotifications] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_NOTIFS) || '[]');
    } catch {
      return [];
    }
  });

  const [bankStock, setBankStock] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_BANK_STOCK) || 'null');
      if (saved) return saved;
    } catch {
      // ignore
    }
    const firstBank = SEED_CENTERS.find((c) => c.role === 'bank');
    return { ...(firstBank?.stock || {}) };
  });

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

  const [dbCenters, setDbCenters] = useState(SEED_CENTERS);

  useEffect(() => {
    if (!supabase || !user) return;
    async function load() {
      const [{ data: donRows }, { data: reqRows }, { data: cRows }, { data: ciRows }] = await Promise.all([
        supabase.from('donations').select('*').order('created_at', { ascending: false }).limit(25),
        supabase
          .from('requests')
          .select('*')
          .order('is_urgent', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(25),
        supabase.from('centers').select('*').order('city').order('name'),
        supabase.from('center_inventory').select('center_id, blood_type, units'),
      ]);
      if (donRows) setLiveDonations(donRows);
      if (reqRows) setLiveRequests(reqRows);
      if (cRows && cRows.length > 0) {
        const invMap = {};
        (ciRows || []).forEach((r) => {
          if (!invMap[r.center_id]) invMap[r.center_id] = {};
          invMap[r.center_id][r.blood_type] = r.units;
        });
        setDbCenters(cRows.map((c) => ({ ...c, stock: invMap[c.id] || {} })));
      }
    }
    load();

    // Realtime subscriptions for live updates across sessions
    const channel = supabase
      .channel('bloodsync-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'donations' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, load)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_DONATIONS, JSON.stringify(demoDonations));
  }, [demoDonations]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_REQUESTS, JSON.stringify(demoRequests));
  }, [demoRequests]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify(notifications));
  }, [notifications]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_BANK_STOCK, JSON.stringify(bankStock));
  }, [bankStock]);

  const inventorySummary = useMemo(() => {
    const totals = BLOOD_TYPES.reduce((acc, t) => ({ ...acc, [t]: 0 }), {});
    let grand = 0;
    dbCenters.forEach((c) => {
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
  }, [dbCenters]);

  const allDonations = [...liveDonations, ...demoDonations];
  const allRequests = [...liveRequests, ...demoRequests].sort(
    (a, b) => Number(Boolean(b.is_urgent)) - Number(Boolean(a.is_urgent))
  );
  const urgentPendingCount = allRequests.filter(
    (r) => r.is_urgent && r.status === 'pending'
  ).length;

  function pushNotification(subject, message, type = 'in_app') {
    setNotifications((prev) => [
      { id: Date.now() + Math.random(), subject, message, type, created_at: new Date().toISOString() },
      ...prev,
    ]);
  }

  function flash(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4500);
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
    pushNotification(
      'Donation Submitted',
      `${entry.name} submitted a donation of ${entry.units} unit(s) of ${entry.blood_type} at ${entry.center_name}.`
    );
    flash(`Donation submitted for ${entry.blood_type}!`);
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
      latitude: center?.latitude || 23.0225,
      longitude: center?.longitude || 72.5714,
      is_urgent: Boolean(reqForm.isUrgent),
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    setDemoRequests((prev) => [entry, ...prev]);
    pushNotification(
      entry.is_urgent ? '🚨 EMERGENCY Blood Request' : 'New Blood Request',
      `${entry.requester_name} requested ${entry.units} unit(s) of ${entry.blood_type} (${entry.location_address}).`,
      entry.is_urgent ? 'emergency' : 'in_app'
    );
    if (entry.is_urgent) playUrgentSiren();
    flash(
      `${entry.is_urgent ? '🚨 EMERGENCY ' : ''}Request submitted for ${entry.units} unit(s) of ${entry.blood_type}!`
    );
    setActiveTab('activity');
  }

  function verifyDonation(donation) {
    setDemoDonations((prev) =>
      prev.map((d) => (d.id === donation.id ? { ...d, status: 'completed' } : d))
    );
    setBankStock((prev) => ({
      ...prev,
      [donation.blood_type]: Number(prev[donation.blood_type] || 0) + Number(donation.units || 1),
    }));
    pushNotification(
      'Donation Verified & Certificate Unlocked',
      `${donation.name}'s donation of ${donation.units} unit(s) ${donation.blood_type} is completed. Stock incremented.`
    );
    flash(`Verified donation! +${donation.units} ${donation.blood_type} added to stock & certificate unlocked.`);
  }

  function fulfillRequest(req) {
    const available = Number(bankStock[req.blood_type] || 0);
    if (available < Number(req.units || 1)) {
      flash(`Insufficient ${req.blood_type} stock! Available: ${available}, needed: ${req.units}.`);
      return;
    }
    setBankStock((prev) => ({
      ...prev,
      [req.blood_type]: Math.max(0, available - Number(req.units || 1)),
    }));
    setDemoRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, status: 'completed' } : r))
    );
    pushNotification(
      'Request Approved & Dispatched',
      `${req.units} unit(s) of ${req.blood_type} deducted atomically and dispatched to ${req.requester_name}.`
    );
    flash(`Request fulfilled! ${req.units} unit(s) of ${req.blood_type} deducted.`);
  }

  function markReceived(req) {
    setDemoRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, status: 'received' } : r))
    );
    pushNotification(
      'Blood Delivery Acknowledged',
      `${req.requester_name} confirmed receipt of ${req.units} unit(s) of ${req.blood_type}.`
    );
    flash('Marked as received!');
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
            📍 Find Centers
          </Link>
          {role === 'bank' && (
            <button
              type="button"
              onClick={playUrgentSiren}
              className="nav-btn nav-btn-ghost"
              title="Test urgent audio siren"
            >
              🔊 Test Siren
            </button>
          )}
          <button type="button" onClick={handleExportCsv} className="nav-btn nav-btn-ghost">
            ⬇ CSV
          </button>
          <button type="button" onClick={handleLogout} className="nav-btn nav-btn-primary">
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
          {urgentPendingCount > 0 && role === 'bank' && (
            <div className="dashboard-status">
              <span></span> 🚨 {urgentPendingCount} Urgent Pending
            </div>
          )}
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

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
          {(role === 'bank'
            ? [
                ['overview', '📊 Overview & Stock'],
                ['activity', `📋 Queue (${allRequests.length + allDonations.length})`],
                ['notifications', `🔔 Alerts (${notifications.length})`],
              ]
            : role === 'hospital'
            ? [
                ['request', '🚨 Request Blood'],
                ['activity', `📋 My Requests (${allRequests.length})`],
                ['notifications', `🔔 Alerts (${notifications.length})`],
              ]
            : [
                ['donate', '💉 Donate Blood'],
                ['request', '🚨 Request Blood'],
                ['activity', `📋 My Activity (${allRequests.length + allDonations.length})`],
                ['notifications', `🔔 Alerts (${notifications.length})`],
              ]
          ).map(([id, label]) => (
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
                ? '🩸 Manage Your Center Inventory (Auto-Synced with Verify/Fulfill)'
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
          <div className="dashboard-split">
          <div className="card" style={{ padding: 28 }}>
            <h2 style={{ marginBottom: 16, fontSize: '1.2rem' }}>💉 Donate Blood</h2>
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
              <button type="submit" className="nav-btn nav-btn-primary" style={{ padding: '12px 24px', width: '100%' }}>
                Donate Blood ↗
              </button>
            </form>
          </div>

          <aside className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: '1rem', marginBottom: 6 }}>Donor Eligibility Guide</h3>
            <p style={{ fontSize: '0.84rem', color: '#64748b' }}>
              Quick clinical checklist before visiting the blood center.
            </p>
            <div className="info-list">
              <div className="info-item">✅ <span>Age between <strong>18 and 65–75</strong> years and weight above <strong>50 kg</strong>.</span></div>
              <div className="info-item">💧 <span>Stay well hydrated and have a light meal before donating.</span></div>
              <div className="info-item">🕒 <span>Standard gap of <strong>90 days</strong> between whole-blood donations.</span></div>
              <div className="info-item">📜 <span>Get a <strong>verified printable certificate</strong> after bank confirmation.</span></div>
            </div>
          </aside>
          </div>
        )}

        {activeTab === 'request' && (
          <div className="dashboard-split">
          <div className="card" style={{ padding: 28 }}>
            <h2 style={{ marginBottom: 8, fontSize: '1.2rem' }}>🚨 Submit Blood Request</h2>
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
                  <strong style={{ color: 'var(--primary)' }}>Mark as EMERGENCY Priority (triggers siren)</strong>
                </label>
              </div>
              <button type="submit" className="nav-btn nav-btn-primary" style={{ padding: '12px 24px', width: '100%' }}>
                Submit Blood Request ↗
              </button>
            </form>
          </div>

          <aside className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: '1rem', marginBottom: 6 }}>Compatible Blood Groups</h3>
            <p style={{ fontSize: '0.84rem', color: '#64748b' }}>
              For <strong>{reqForm.bloodType}</strong>, patients can safely receive from:
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              {getCompatibleDonorTypes(reqForm.bloodType).map((bt) => (
                <span
                  key={bt}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    background: bt === reqForm.bloodType ? '#fee2e2' : '#f1f5f9',
                    color: bt === reqForm.bloodType ? '#b91c1c' : '#334155',
                    border: `1px solid ${bt === reqForm.bloodType ? '#fecaca' : '#cbd5e1'}`,
                  }}
                >
                  {bt}
                </span>
              ))}
            </div>
            <div className="info-list" style={{ marginTop: 18 }}>
              <div className="info-item">🚨 <span>Toggle <strong>Emergency</strong> to alert the blood bank with priority siren.</span></div>
              <div className="info-item">📍 <span>Need a nearby bank? <Link to="/centers" style={{ color: '#dc2626', fontWeight: 600 }}>Open Centers Map ↗</Link></span></div>
            </div>
          </aside>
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
                        background: r.is_urgent && r.status === 'pending' ? 'var(--danger-bg)' : 'var(--surface-alt)',
                        border: `1px solid ${r.is_urgent && r.status === 'pending' ? 'var(--danger-border)' : 'var(--border)'}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong>
                          {r.is_urgent ? '🚨 URGENT · ' : ''}
                          {r.blood_type} ({r.units} units) — {r.requester_name}
                        </strong>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                          {r.center_name || 'Center'} · {r.location_address || ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Link to={`/request/${r.id}`} className="nav-btn nav-btn-ghost" style={{ border: '1px solid var(--border)' }}>
                          🗺 Map
                        </Link>
                        {r.phone && (
                          <a
                            href={`https://wa.me/${String(r.phone).replace(/\D/g, '')}?text=${encodeURIComponent(`BloodSync Alert: ${r.units} unit(s) of ${r.blood_type} request status is ${String(r.status).toUpperCase()}.`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="nav-btn nav-btn-ghost"
                            style={{ border: '1px solid var(--success-border)', color: 'var(--success)' }}
                          >
                            💬 WhatsApp
                          </a>
                        )}
                        {r.status === 'pending' && role === 'bank' && (
                          <button type="button" className="nav-btn nav-btn-primary" onClick={() => fulfillRequest(r)}>
                            ✓ Approve &amp; Deduct
                          </button>
                        )}
                        {r.status === 'completed' && role === 'hospital' && (
                          <button type="button" className="nav-btn nav-btn-success" onClick={() => markReceived(r)}>
                            Mark Received
                          </button>
                        )}
                        <span style={{ fontWeight: 700, fontSize: '0.78rem', color: r.status === 'pending' ? 'var(--primary)' : 'var(--success)', textTransform: 'uppercase' }}>
                          {r.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 24 }}>
              <h3 style={{ marginBottom: 12 }}>💉 Donations ({allDonations.length})</h3>
              {allDonations.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No donations submitted yet.</p>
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
                        alignItems: 'center',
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
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        {d.status === 'pending' && role === 'bank' && (
                          <button type="button" className="nav-btn nav-btn-success" onClick={() => verifyDonation(d)}>
                            ✓ Verify &amp; Add Stock
                          </button>
                        )}
                        {d.status === 'completed' && (
                          <Link to={`/certificate/${d.id}`} className="nav-btn nav-btn-highlight">
                            📜 Print Certificate
                          </Link>
                        )}
                        <span style={{ fontWeight: 700, fontSize: '0.78rem', color: d.status === 'completed' ? 'var(--success)' : 'var(--warning)', textTransform: 'uppercase' }}>
                          {d.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ marginBottom: 12 }}>🔔 Notifications &amp; Dispatch Log ({notifications.length})</h3>
            {notifications.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>
                No alerts yet. Submit a donation or blood request to see live notifications here.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: 14,
                      borderRadius: 'var(--radius)',
                      background: n.type === 'emergency' ? 'var(--danger-bg)' : 'var(--surface-alt)',
                      border: `1px solid ${n.type === 'emergency' ? 'var(--danger-border)' : 'var(--border)'}`,
                    }}
                  >
                    <strong>{n.subject}</strong>
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {n.message}
                    </p>
                    <small style={{ color: 'var(--text-muted)' }}>
                      {new Date(n.created_at).toLocaleString()}
                    </small>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
