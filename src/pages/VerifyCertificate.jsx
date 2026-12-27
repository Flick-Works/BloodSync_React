import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Footer from '../components/Footer';

const STORAGE_KEY_DONATIONS = 'bloodsync_demo_donations';

export function formatCertId(id) {
  return `BS-${String(id).padStart(6, '0')}`;
}

export default function VerifyCertificate() {
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState(searchParams.get('id') || '');
  const [result, setResult] = useState(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleVerify(e) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase().replace(/^BS-/, '').replace(/^0+/, '') || code.trim();
    setLoading(true);
    setSearched(true);
    setResult(null);

    try {
      // 1. Check demo localStorage donations
      const demo = JSON.parse(localStorage.getItem(STORAGE_KEY_DONATIONS) || '[]');
      const localMatch = demo.find(
        (d) =>
          String(d.id) === cleaned ||
          formatCertId(d.id).toUpperCase() === code.trim().toUpperCase()
      );
      if (localMatch && localMatch.status === 'completed') {
        setResult(localMatch);
        return;
      }

      // 2. Check Supabase donations if numeric ID
      if (supabase && /^\d+$/.test(cleaned)) {
        const { data } = await supabase
          .from('donations')
          .select('id, name, blood_type, units, status, created_at')
          .eq('id', Number(cleaned))
          .eq('status', 'completed')
          .maybeSingle();
        if (data) {
          setResult(data);
          return;
        }
      }
    } finally {
      setLoading(false);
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
          <Link to="/centers" className="nav-btn nav-btn-highlight">
            📍 Find Centers
          </Link>
          <Link to="/login" className="nav-btn nav-btn-primary">
            Sign In
          </Link>
        </div>
      </nav>

      <main className="page-wrapper user-dashboard">
        <div className="page-header">
          <div>
            <span className="dashboard-eyebrow">AUTHENTICITY RESOLVER</span>
            <h1>Verify Donation Certificate</h1>
            <p>Enter a BloodSync certificate ID (e.g. BS-173528...) to verify authenticity.</p>
          </div>
          <div className="dashboard-status">
            <span></span> Public Verification
          </div>
        </div>

        <div className="card" style={{ maxWidth: 620, margin: '0 auto', padding: 28 }}>
          <form onSubmit={handleVerify}>
            <div className="form-group">
              <label className="form-label">Certificate ID</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. BS-000123 or numeric ID"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="nav-btn nav-btn-primary" style={{ width: '100%', padding: 12 }} disabled={loading}>
              {loading ? 'Verifying...' : '📜 Verify Certificate'}
            </button>
          </form>

          {searched && !loading && result && (
            <div
              style={{
                marginTop: 22,
                padding: 20,
                borderRadius: 'var(--radius)',
                background: 'var(--success-bg)',
                border: '1px solid var(--success-border)',
              }}
            >
              <h3 style={{ color: 'var(--success)', marginBottom: 8 }}>
                ✅ Verified BloodSync Certificate
              </h3>
              <p style={{ marginBottom: 4 }}>
                <strong>Certificate ID:</strong> {formatCertId(result.id)}
              </p>
              <p style={{ marginBottom: 4 }}>
                <strong>Donor Name:</strong> {result.name || 'Verified Donor'}
              </p>
              <p style={{ marginBottom: 4 }}>
                <strong>Blood Group:</strong> {result.blood_type} ({result.units} unit)
              </p>
              <p style={{ marginBottom: 12 }}>
                <strong>Date:</strong>{' '}
                {result.created_at ? new Date(result.created_at).toLocaleDateString() : 'Verified'}
              </p>
              <Link
                to={`/certificate/${result.id}`}
                className="nav-btn nav-btn-primary"
              >
                Open Printable Certificate ↗
              </Link>
            </div>
          )}

          {searched && !loading && !result && (
            <div
              className="error-msg"
              style={{ marginTop: 20, marginBottom: 0 }}
            >
              No completed donation found for ID <strong>{code}</strong>. Make sure the
              blood bank has verified and completed the donation first.
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
