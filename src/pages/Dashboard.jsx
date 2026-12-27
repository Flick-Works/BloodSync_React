import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Droplet,
  Home,
  MapPin,
  Download,
  LogOut,
  Heart,
  AlertCircle,
  List,
  Bell,
  Volume2,
  Check,
  FileText,
  MessageSquare,
  Clock,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { checkRateLimit, sanitizeText } from '../lib/security';
import { SEED_CENTERS } from '../data/seedData';
import {
  BLOOD_TYPES,
  exportReportCsv,
  getCompatibleDonorTypes,
} from '../lib/bloodLogic';
import Footer from '../components/Footer';

const ROLE_TITLES = {
  user: 'Donor portal',
  hospital: 'Hospital portal',
  bank: 'Blood bank portal',
};

const ROLE_SUBTITLES = {
  user: 'Schedule a blood donation or request units from a nearby center.',
  hospital: 'Submit blood requests and track fulfillment status.',
  bank: 'Manage stock, verify donations, and dispatch blood requests.',
};

const STORAGE_KEY_DONATIONS = 'bloodsync_demo_donations';
const STORAGE_KEY_REQUESTS = 'bloodsync_demo_requests';
const STORAGE_KEY_NOTIFS = 'bloodsync_demo_notifications';
const STORAGE_KEY_BANK_STOCK = 'bloodsync_demo_bank_stock';

function playUrgentSiren() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    gain.gain.value = 0.06;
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
    // Autoplay blocked
  }
}

export default function Dashboard({ role }) {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    city: '',
    address: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: profile?.name || '',
      phone: profile?.phone || '',
      city: profile?.city || '',
      address: profile?.address || '',
    });
  }, [profile]);

  const defaultTab = role === 'bank' ? 'overview' : 'request';
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setActiveTab(role === 'bank' ? 'overview' : 'request');
  }, [role]);

  const [liveDonations, setLiveDonations] = useState([]);
  const [liveRequests, setLiveRequests] = useState([]);
  const [dbCenters, setDbCenters] = useState(SEED_CENTERS);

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
  const [stockDraft, setStockDraft] = useState(null);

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

  // Live cross-tab sync for demo data (no manual refresh needed, like OG AJAX polling)
  useEffect(() => {
    function syncFromStorage() {
      try {
        setDemoDonations(JSON.parse(localStorage.getItem(STORAGE_KEY_DONATIONS) || '[]'));
        setDemoRequests(JSON.parse(localStorage.getItem(STORAGE_KEY_REQUESTS) || '[]'));
        setNotifications(JSON.parse(localStorage.getItem(STORAGE_KEY_NOTIFS) || '[]'));
        const savedStock = JSON.parse(localStorage.getItem(STORAGE_KEY_BANK_STOCK) || 'null');
        if (savedStock) setBankStock(savedStock);
      } catch {
        // ignore parse errors
      }
    }

    window.addEventListener('storage', syncFromStorage);
    const interval = setInterval(syncFromStorage, 3000);
    return () => {
      window.removeEventListener('storage', syncFromStorage);
      clearInterval(interval);
    };
  }, []);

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
    dbCenters.forEach((c) => {
      BLOOD_TYPES.forEach((bt) => {
        totals[bt] += Number(c.stock?.[bt] || 0);
      });
    });
    return BLOOD_TYPES.map((t) => ({ blood_type: t, units: totals[t] }));
  }, [dbCenters]);

  const allDonations = [...liveDonations, ...demoDonations];
  const allRequests = [...liveRequests, ...demoRequests].sort(
    (a, b) => Number(Boolean(b.is_urgent)) - Number(Boolean(a.is_urgent))
  );
  const urgentPendingCount = allRequests.filter(
    (r) => r.is_urgent && r.status === 'pending'
  ).length;

  // Play repeating siren ONLY in the Blood Bank portal while urgent pending requests exist
  useEffect(() => {
    if (role !== 'bank' || urgentPendingCount === 0) return;
    playUrgentSiren();
    const sirenTimer = setInterval(() => {
      playUrgentSiren();
    }, 3000);
    return () => clearInterval(sirenTimer);
  }, [role, urgentPendingCount]);

  function pushNotification(subject, message, type = 'in_app') {
    setNotifications((prev) => [
      { id: Date.now() + Math.random(), subject, message, type, created_at: new Date().toISOString() },
      ...prev,
    ]);
  }

  function flash(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  }

  function submitDonation(e) {
    e.preventDefault();
    const rl = checkRateLimit('submit_donation', { maxAttempts: 2, windowMs: 3600_000 });
    if (!rl.allowed) {
      flash(`Rate limit reached: max 2 donations per hour. Try again in ${Math.ceil(rl.retryAfterSec / 60)} min.`);
      return;
    }
    const center = dbCenters.find((c) => String(c.id) === String(donateForm.centerId));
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
      'Donation scheduled',
      `${entry.name} submitted ${entry.units} unit of ${entry.blood_type} at ${entry.center_name}.`
    );
    flash(`Donation submitted for ${entry.blood_type}.`);
    setActiveTab('activity');
  }

  function submitRequest(e) {
    e.preventDefault();
    const rl = checkRateLimit('submit_request', { maxAttempts: 2, windowMs: 3600_000 });
    if (!rl.allowed) {
      flash(`Rate limit reached: max 2 requests per hour. Try again in ${Math.ceil(rl.retryAfterSec / 60)} min.`);
      return;
    }
    const center = dbCenters.find((c) => String(c.id) === String(reqForm.centerId));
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
      entry.is_urgent ? 'Urgent blood request' : 'New blood request',
      `${entry.requester_name} requested ${entry.units} unit(s) of ${entry.blood_type} (${entry.location_address}).`,
      entry.is_urgent ? 'emergency' : 'in_app'
    );
    flash(`Request submitted for ${entry.units} unit(s) of ${entry.blood_type}.`);
    setActiveTab('activity');
  }

  async function verifyDonation(donation) {
    const isLiveDbRow = liveDonations.some((d) => d.id === donation.id);
    if (supabase && isLiveDbRow) {
      const { data, error } = await supabase.rpc('verify_donation', {
        p_donation_id: donation.id,
      });
      if (error || !data?.ok) {
        flash(error?.message || data?.error || 'Could not verify donation.');
        return;
      }
      setLiveDonations((prev) =>
        prev.map((d) => (d.id === donation.id ? { ...d, status: 'completed' } : d))
      );
      if (typeof data.new_units === 'number') {
        setBankStock((prev) => ({
          ...prev,
          [donation.blood_type]: data.new_units,
        }));
      }
      pushNotification(
        'Donation verified',
        `${donation.name}'s donation of ${donation.units} unit(s) ${donation.blood_type} is completed.`
      );
      flash(`Donation verified. Stock updated for ${donation.blood_type}.`);
      return;
    }

    setDemoDonations((prev) =>
      prev.map((d) => (d.id === donation.id ? { ...d, status: 'completed' } : d))
    );
    setBankStock((prev) => ({
      ...prev,
      [donation.blood_type]: Number(prev[donation.blood_type] || 0) + Number(donation.units || 1),
    }));
    pushNotification(
      'Donation verified',
      `${donation.name}'s donation of ${donation.units} unit(s) ${donation.blood_type} is completed.`
    );
    flash(`Donation verified. Stock updated for ${donation.blood_type}.`);
  }

  async function fulfillRequest(req) {
    const isLiveDbRow = liveRequests.some((r) => r.id === req.id);
    if (supabase && isLiveDbRow) {
      const { data, error } = await supabase.rpc('fulfill_blood_request', {
        p_request_id: req.id,
      });
      if (error || !data?.ok) {
        flash(error?.message || data?.error || 'Could not fulfill request.');
        return;
      }
      setLiveRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'completed' } : r))
      );
      if (typeof data.new_units === 'number') {
        setBankStock((prev) => ({
          ...prev,
          [req.blood_type]: data.new_units,
        }));
      }
      pushNotification(
        'Request approved',
        `${req.units} unit(s) of ${req.blood_type} dispatched to ${req.requester_name}.`
      );
      flash(`Approved and deducted ${req.units} unit(s) of ${req.blood_type}.`);
      return;
    }

    const available = Number(bankStock[req.blood_type] || 0);
    if (available < Number(req.units || 1)) {
      flash(`Insufficient ${req.blood_type} stock. Available: ${available}.`);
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
      'Request approved',
      `${req.units} unit(s) of ${req.blood_type} dispatched to ${req.requester_name}.`
    );
    flash(`Approved and deducted ${req.units} unit(s) of ${req.blood_type}.`);
  }

  async function markReceived(req) {
    const isLiveDbRow = liveRequests.some((r) => r.id === req.id);
    if (supabase && isLiveDbRow) {
      const { data, error } = await supabase.rpc('mark_request_received', {
        p_request_id: req.id,
      });
      if (error || !data?.ok) {
        flash(error?.message || data?.error || 'Could not mark request as received.');
        return;
      }
      setLiveRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'received' } : r))
      );
    } else {
      setDemoRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'received' } : r))
      );
    }
    pushNotification(
      'Delivery confirmed',
      `${req.requester_name} confirmed receipt of ${req.units} unit(s) of ${req.blood_type}.`
    );
    flash('Request marked as received.');
  }

  function adjustStock(bt, delta) {
    setStockDraft((prev) => {
      const base = prev ? { ...prev } : { ...bankStock };
      base[bt] = Math.max(0, Number(base[bt] || 0) + delta);
      return base;
    });
  }

  async function saveStockDraft() {
    if (!stockDraft) return;
    const changedTypes = BLOOD_TYPES.filter(
      (bt) => Number(stockDraft[bt] || 0) !== Number(bankStock[bt] || 0)
    );
    if (changedTypes.length === 0) {
      setStockDraft(null);
      return;
    }

    // For approved Supabase centers, persist via hardened update_center_inventory RPC
    if (supabase && user && profile?.verification_status === 'approved' && ['bank', 'hospital'].includes(profile?.role)) {
      for (const bt of changedTypes) {
        const { data, error } = await supabase.rpc('update_center_inventory', {
          p_blood_type: bt,
          p_new_units: Number(stockDraft[bt] || 0),
        });
        if (error || !data?.ok) {
          flash(error?.message || data?.error || `Failed to update ${bt} stock.`);
          return;
        }
      }
    }

    const changes = changedTypes.map((bt) => `${bt}: ${bankStock[bt] || 0} → ${stockDraft[bt] || 0}`);
    setBankStock(stockDraft);
    setStockDraft(null);
    pushNotification('Inventory updated', changes.join(', '));
    flash(`Stock saved (${changes.length} blood group${changes.length > 1 ? 's' : ''} updated).`);
  }

  function discardStockDraft() {
    setStockDraft(null);
  }

  const displayedStock = stockDraft || bankStock;
  const hasStockChanges =
    stockDraft !== null &&
    BLOOD_TYPES.some((bt) => Number(stockDraft[bt] || 0) !== Number(bankStock[bt] || 0));

  async function saveProfile(e) {
    e.preventDefault();
    if (!supabase || !user) {
      flash('Supabase is not connected.');
      return;
    }
    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          name: sanitizeText(profileForm.name, 100),
          phone: sanitizeText(profileForm.phone, 24),
          city: sanitizeText(profileForm.city, 80),
          address: sanitizeText(profileForm.address, 200),
        })
        .eq('id', user.id);
      if (error) {
        flash(error.message || 'Could not update profile.');
        return;
      }
      if (refreshProfile) await refreshProfile();
      flash('Profile updated successfully.');
    } finally {
      setSavingProfile(false);
    }
  }

  function handleExportCsv() {
    exportReportCsv({
      centerName: profile?.name || 'BloodSync',
      inventory: inventorySummary,
      donations: allDonations,
    });
    flash('CSV report downloaded.');
  }

  async function handleLogout() {
    navigate('/', { replace: true });
    await signOut();
  }

  const tabs =
    role === 'bank'
      ? [
          { id: 'overview', label: 'Stock', icon: Droplet },
          { id: 'activity', label: `Queue (${allRequests.length + allDonations.length})`, icon: List },
          { id: 'notifications', label: `Alerts (${notifications.length})`, icon: Bell },
        ]
      : role === 'hospital'
      ? [
          { id: 'request', label: 'Request blood', icon: AlertCircle },
          { id: 'activity', label: `Requests (${allRequests.length})`, icon: List },
          { id: 'notifications', label: `Alerts (${notifications.length})`, icon: Bell },
        ]
      : [
          { id: 'request', label: 'Request', icon: AlertCircle },
          { id: 'donate', label: 'Donate', icon: Heart },
          { id: 'activity', label: `Activity (${allRequests.length + allDonations.length})`, icon: List },
          { id: 'notifications', label: `Alerts (${notifications.length})`, icon: Bell },
        ];

  return (
    <div className="us-shell">
      <aside className="us-sidebar">
        <div className="us-sidebar-top">
          <Link to="/" className="us-brand">
            <span className="us-brand-mark">
              <Droplet size={16} strokeWidth={1.75} />
            </span>
            <span>BloodSync</span>
          </Link>

          <div className="us-side-section">
            <span className="us-side-label">Workspace</span>
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`us-side-item ${activeTab === t.id ? 'is-active' : ''}`}
                >
                  <Icon size={16} strokeWidth={1.5} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="us-side-section">
            <span className="us-side-label">Directory</span>
            <Link to="/centers" className="us-side-item">
              <MapPin size={16} strokeWidth={1.5} />
              <span>Centers</span>
            </Link>
            <Link to="/verify" className="us-side-item">
              <FileText size={16} strokeWidth={1.5} />
              <span>Verify certificate</span>
            </Link>
            <button type="button" onClick={handleExportCsv} className="us-side-item">
              <Download size={16} strokeWidth={1.5} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="us-side-footer">
          <button
            type="button"
            className="us-user-chip"
            onClick={() => setActiveTab('profile')}
            title="Edit profile"
            style={{
              width: '100%',
              textAlign: 'left',
              cursor: 'pointer',
              borderColor: activeTab === 'profile' ? '#bfdbfe' : '#e5e7eb',
              background: activeTab === 'profile' ? '#eff6ff' : '#f9fafb',
            }}
          >
            <strong>{profile?.name || user?.email?.split('@')[0] || 'User'}</strong>
            <span>{role} account</span>
          </button>
          <button type="button" onClick={handleLogout} className="us-side-item">
            <LogOut size={16} strokeWidth={1.5} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="us-content-col">
      <main className="us-main">
        <div className="us-page-head">
          <div>
            <h1>{ROLE_TITLES[role] || 'Dashboard'}</h1>
            <p>{ROLE_SUBTITLES[role]}</p>
          </div>
          {urgentPendingCount > 0 && role === 'bank' && (
            <span className="us-badge-urgent">
              {urgentPendingCount} urgent pending
            </span>
          )}
        </div>

        {notice && <div className="us-notice">{notice}</div>}

        {profile?.verification_status === 'pending' && (
          <div className="us-notice" style={{ background: '#fffbeb', borderColor: '#fde68a', color: '#92400e' }}>
            Your {profile.requested_role || 'center'} application is pending administrator approval. You currently have standard donor access.
          </div>
        )}
        {profile?.verification_status === 'rejected' && (
          <div className="us-notice" style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
            Your center application was not approved. Please contact the administrator.
          </div>
        )}

        {activeTab === 'overview' && role === 'bank' && (
          <section className="us-panel">
            <div className="us-panel-head">
              <div>
                <h2>Blood inventory</h2>
                <span className="us-meta">Adjust counts, then click Save changes to apply</span>
              </div>
              {hasStockChanges && (
                <div className="us-draft-actions">
                  <button type="button" className="us-btn-outline" onClick={discardStockDraft}>
                    Discard
                  </button>
                  <button type="button" className="us-btn-primary us-btn-sm" onClick={saveStockDraft}>
                    <Check size={15} strokeWidth={1.75} /> Save changes
                  </button>
                </div>
              )}
            </div>
            <div className="us-stock-grid-4">
              {BLOOD_TYPES.map((bt) => {
                const qty = Number(displayedStock[bt] || 0);
                const orig = Number(bankStock[bt] || 0);
                const diff = qty - orig;
                const level = qty < 5 ? 'is-low' : qty < 10 ? 'is-mid' : 'is-ok';
                const pct = Math.min(100, Math.round((qty / 25) * 100));
                return (
                  <div
                    key={bt}
                    className={`us-stock-cell-v2 ${level} ${diff !== 0 ? 'is-dirty' : ''}`}
                  >
                    <div className="us-stock-top">
                      <span className="us-bt-v2">{bt}</span>
                      {diff !== 0 ? (
                        <span className="us-diff-tag">
                          {diff > 0 ? `+${diff}` : diff}
                        </span>
                      ) : (
                        <span className="us-level-text">
                          {qty < 5 ? 'Low' : qty < 10 ? 'Moderate' : 'Healthy'}
                        </span>
                      )}
                    </div>
                    <div className="us-qty-row">
                      <strong className="us-qty">{qty}</strong>
                      <span className="us-unit-label">units</span>
                    </div>
                    <div className="us-bar">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                    <div className="us-steppers-v2">
                      <button
                        type="button"
                        onClick={() => adjustStock(bt, -1)}
                        aria-label={`Decrease ${bt}`}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustStock(bt, 1)}
                        aria-label={`Increase ${bt}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === 'donate' && role === 'user' && (
          <div className="us-split">
            <section className="us-panel">
              <div className="us-panel-head">
                <h2>Donate blood</h2>
                <span className="us-meta">Whole blood</span>
              </div>
              <form onSubmit={submitDonation} className="us-form">
                <label className="us-field">
                  <span>Blood center</span>
                  <select
                    value={donateForm.centerId}
                    onChange={(e) => setDonateForm({ ...donateForm, centerId: e.target.value })}
                  >
                    {dbCenters.filter((c) => c.role === 'bank').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.city})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="us-row-2">
                  <label className="us-field">
                    <span>Blood type</span>
                    <select
                      value={donateForm.bloodType}
                      onChange={(e) => setDonateForm({ ...donateForm, bloodType: e.target.value })}
                    >
                      {BLOOD_TYPES.map((bt) => (
                        <option key={bt}>{bt}</option>
                      ))}
                    </select>
                  </label>
                  <label className="us-field">
                    <span>Age</span>
                    <input
                      type="number"
                      min={18}
                      max={75}
                      value={donateForm.age}
                      onChange={(e) => setDonateForm({ ...donateForm, age: e.target.value })}
                      required
                    />
                  </label>
                </div>

                <label className="us-field">
                  <span>Phone number</span>
                  <input
                    type="tel"
                    value={donateForm.phone}
                    onChange={(e) => setDonateForm({ ...donateForm, phone: e.target.value })}
                    required
                  />
                </label>

                <button type="submit" className="us-btn-primary">
                  Schedule donation
                </button>
              </form>
            </section>

            <aside>
              <div className="us-signature-card">
                <div className="us-sig-top">
                  <span>Donor pass</span>
                  <Droplet size={15} strokeWidth={1.75} />
                </div>
                <div className="us-sig-type">{donateForm.bloodType}</div>
                <div className="us-sig-sub">Whole blood · 1 unit donation</div>
                <div className="us-sig-divider" />
                <div className="us-sig-meta">
                  <span>{profile?.name || user?.email?.split('@')[0] || 'Donor'}</span>
                  <span>Age {donateForm.age}</span>
                </div>
              </div>
              <div className="us-panel">
                <div className="us-panel-head">
                  <h2>Eligibility notes</h2>
                  <span className="us-meta">Before you visit</span>
                </div>
                <ul className="us-notes">
                  <li>
                    <ShieldCheck size={16} strokeWidth={1.5} />
                    <span>Age between 18 and 75 years and weight above 50 kg.</span>
                  </li>
                  <li>
                    <Clock size={16} strokeWidth={1.5} />
                    <span>Wait at least 90 days between whole-blood donations.</span>
                  </li>
                  <li>
                    <FileText size={16} strokeWidth={1.5} />
                    <span>Printable certificate is unlocked after center verification.</span>
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'request' && (
          <div className="us-split">
            <section className="us-panel">
              <div className="us-panel-head">
                <h2>Request blood</h2>
                <span className="us-meta">Direct dispatch</span>
              </div>
              <form onSubmit={submitRequest} className="us-form">
                <label className="us-field">
                  <span>Destination center</span>
                  <select
                    value={reqForm.centerId}
                    onChange={(e) => setReqForm({ ...reqForm, centerId: e.target.value })}
                  >
                    {dbCenters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.city})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="us-row-2">
                  <label className="us-field">
                    <span>Blood type</span>
                    <select
                      value={reqForm.bloodType}
                      onChange={(e) => setReqForm({ ...reqForm, bloodType: e.target.value })}
                    >
                      {BLOOD_TYPES.map((bt) => (
                        <option key={bt}>{bt}</option>
                      ))}
                    </select>
                  </label>
                  <label className="us-field">
                    <span>Units needed</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={reqForm.units}
                      onChange={(e) => setReqForm({ ...reqForm, units: e.target.value })}
                      required
                    />
                  </label>
                </div>

                <label className="us-field">
                  <span>Hospital or delivery address</span>
                  <input
                    type="text"
                    value={reqForm.locationAddress}
                    onChange={(e) => setReqForm({ ...reqForm, locationAddress: e.target.value })}
                    required
                  />
                </label>

                <label className="us-check">
                  <input
                    type="checkbox"
                    checked={reqForm.isUrgent}
                    onChange={(e) => setReqForm({ ...reqForm, isUrgent: e.target.checked })}
                  />
                  <span>Mark as urgent request</span>
                </label>

                <button type="submit" className="us-btn-primary">
                  Submit request
                </button>
              </form>
            </section>

            <aside className="us-panel">
              <div className="us-panel-head">
                <h2>Compatible types</h2>
                <span className="us-meta">For {reqForm.bloodType}</span>
              </div>
              <div className="us-type-list">
                {getCompatibleDonorTypes(reqForm.bloodType).map((bt) => (
                  <span
                    key={bt}
                    className={`us-type-chip ${bt === reqForm.bloodType ? 'is-exact' : ''}`}
                  >
                    {bt}
                  </span>
                ))}
              </div>
              <p className="us-helper">
                If exact stock is low, these compatible donor groups can be used under medical supervision.
              </p>
              <Link to="/centers" className="us-inline-link">
                Browse nearby centers
              </Link>
            </aside>
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="us-stack">
            <section className="us-panel">
              <div className="us-panel-head">
                <h2>Requests</h2>
                <span className="us-meta">{allRequests.length} total</span>
              </div>
              {allRequests.length === 0 ? (
                <p className="us-empty">No blood requests yet.</p>
              ) : (
                <div className="us-list">
                  {allRequests.map((r) => (
                    <div key={r.id} className="us-list-row">
                      <div>
                        <div className="us-row-title">
                          <span>{r.blood_type}</span>
                          <span className="us-meta">· {r.units} unit(s)</span>
                          {r.is_urgent && r.status === 'pending' && (
                            <span className="us-badge-urgent">Urgent</span>
                          )}
                        </div>
                        <div className="us-row-sub">
                          {r.center_name || 'Center'} · {r.location_address || ''}
                        </div>
                      </div>
                      <div className="us-row-actions">
                        <Link to={`/request/${r.id}`} className="us-btn-outline">
                          <MapPin size={14} strokeWidth={1.5} /> Map
                        </Link>
                        {r.phone && (
                          <a
                            href={`https://wa.me/${String(r.phone).replace(/\D/g, '')}?text=${encodeURIComponent(`BloodSync: ${r.units} unit(s) of ${r.blood_type} is ${r.status}.`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="us-btn-outline"
                          >
                            <MessageSquare size={14} strokeWidth={1.5} /> Message
                          </a>
                        )}
                        {r.status === 'pending' && role === 'bank' && (
                          <button type="button" className="us-btn-primary us-btn-sm" onClick={() => fulfillRequest(r)}>
                            <Check size={14} strokeWidth={1.5} /> Approve
                          </button>
                        )}
                        {r.status === 'completed' && role === 'hospital' && (
                          <button type="button" className="us-btn-outline" onClick={() => markReceived(r)}>
                            Mark received
                          </button>
                        )}
                        <span className="us-status-text">{r.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {role !== 'hospital' && (
              <section className="us-panel">
                <div className="us-panel-head">
                  <h2>Donations</h2>
                  <span className="us-meta">{allDonations.length} total</span>
                </div>
                {allDonations.length === 0 ? (
                  <p className="us-empty">No donations yet.</p>
                ) : (
                  <div className="us-list">
                    {allDonations.map((d) => (
                      <div key={d.id} className="us-list-row">
                        <div>
                          <div className="us-row-title">
                            <span>{d.blood_type}</span>
                            <span className="us-meta">· {d.units} unit(s) · {d.name}</span>
                          </div>
                          <div className="us-row-sub">
                            {d.center_name || 'Center'} · {d.phone}
                          </div>
                        </div>
                        <div className="us-row-actions">
                          {d.status === 'pending' && role === 'bank' && (
                            <button type="button" className="us-btn-primary us-btn-sm" onClick={() => verifyDonation(d)}>
                              <Check size={14} strokeWidth={1.5} /> Verify
                            </button>
                          )}
                          {d.status === 'completed' && (
                            <Link to={`/certificate/${d.id}`} className="us-btn-outline">
                              <FileText size={14} strokeWidth={1.5} /> Certificate
                            </Link>
                          )}
                          <span className="us-status-text">{d.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {activeTab === 'notifications' && (
          <section className="us-panel">
            <div className="us-panel-head">
              <h2>Alerts</h2>
              <span className="us-meta">{notifications.length} items</span>
            </div>
            {notifications.length === 0 ? (
              <p className="us-empty">No alerts yet.</p>
            ) : (
              <div className="us-list">
                {notifications.map((n) => (
                  <div key={n.id} className="us-list-row">
                    <div>
                      <div className="us-row-title">{n.subject}</div>
                      <div className="us-row-sub">{n.message}</div>
                    </div>
                    <span className="us-meta">{new Date(n.created_at).toLocaleTimeString()}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'profile' && (
          <section className="us-panel" style={{ maxWidth: 640 }}>
            <div className="us-panel-head">
              <h2>Edit profile</h2>
              <span className="us-meta">{profile?.email || user?.email}</span>
            </div>
            <form onSubmit={saveProfile} className="us-form">
              <label className="us-field">
                <span>Full name / Center name</span>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  required
                />
              </label>

              <div className="us-row-2">
                <label className="us-field">
                  <span>Phone number</span>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    placeholder="+91 9876543210"
                  />
                </label>
                <label className="us-field">
                  <span>City</span>
                  <input
                    type="text"
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                    placeholder="e.g. Ahmedabad"
                  />
                </label>
              </div>

              <label className="us-field">
                <span>Address</span>
                <input
                  type="text"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  placeholder="Street, area, landmark"
                />
              </label>

              <button type="submit" className="us-btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save profile'}
              </button>
            </form>
          </section>
        )}
      </main>

      <Footer />
      </div>
    </div>
  );
}
