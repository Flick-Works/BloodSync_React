import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { formatCertId } from './VerifyCertificate';

const STORAGE_KEY_DONATIONS = 'bloodsync_demo_donations';

export default function Certificate() {
  const { id } = useParams();
  const [donation, setDonation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const demo = JSON.parse(localStorage.getItem(STORAGE_KEY_DONATIONS) || '[]');
      const localMatch = demo.find((d) => String(d.id) === String(id));
      if (localMatch) {
        setDonation(localMatch);
        setLoading(false);
        return;
      }
      if (supabase && /^\d+$/.test(String(id))) {
        const { data } = await supabase
          .from('donations')
          .select('*')
          .eq('id', Number(id))
          .maybeSingle();
        setDonation(data || null);
      }
      setLoading(false);
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>Loading certificate...</div>
    );
  }

  if (!donation) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <h2>Certificate not found</h2>
        <Link to="/verify" className="nav-btn nav-btn-primary" style={{ marginTop: 16 }}>
          ← Back to Verification
        </Link>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '28px 16px' }}>
      <div
        className="no-print"
        style={{
          maxWidth: 880,
          margin: '0 auto 18px',
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <Link to="/user" className="nav-btn nav-btn-ghost">
          ← Back to Dashboard
        </Link>
        <button
          type="button"
          className="nav-btn nav-btn-primary"
          onClick={() => window.print()}
        >
          🖨 Print / Save as PDF
        </button>
      </div>

      <article
        className="certificate-sheet"
        style={{
          maxWidth: 880,
          margin: '0 auto',
          background: '#fffefa',
          border: '10px double #9c3444',
          borderRadius: 16,
          padding: '54px 48px',
          textAlign: 'center',
          boxShadow: '0 24px 60px rgba(43, 35, 29, 0.12)',
          position: 'relative',
        }}
      >
        <div style={{ fontSize: '2.4rem', marginBottom: 6 }}>🩸</div>
        <div
          style={{
            letterSpacing: '0.22em',
            fontSize: '0.78rem',
            fontWeight: 800,
            color: '#9c3444',
            textTransform: 'uppercase',
          }}
        >
          BloodSync · Official Recognition
        </div>
        <h1
          style={{
            fontSize: 'clamp(1.9rem, 4vw, 2.8rem)',
            margin: '14px 0 8px',
            color: '#202b29',
          }}
        >
          Certificate of Appreciation
        </h1>
        <p style={{ color: '#52615d', fontSize: '1.05rem', marginBottom: 24 }}>
          This certificate is proudly presented to
        </p>

        <div
          style={{
            fontSize: 'clamp(1.6rem, 3.5vw, 2.4rem)',
            fontWeight: 800,
            color: '#9c3444',
            borderBottom: '2px solid #b88d53',
            display: 'inline-block',
            padding: '0 32px 6px',
            marginBottom: 22,
          }}
        >
          {donation.name || 'Voluntary Blood Donor'}
        </div>

        <p
          style={{
            maxWidth: 620,
            margin: '0 auto 30px',
            fontSize: '1.02rem',
            lineHeight: 1.7,
            color: '#202b29',
          }}
        >
          in grateful recognition of their voluntary donation of{' '}
          <strong>
            {donation.units || 1} unit(s) of {donation.blood_type}
          </strong>{' '}
          blood at{' '}
          <strong>
            {donation.center_name || 'BloodSync Partner Blood Centre'}
          </strong>
          . Your generosity helps save lives.
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-around',
            gap: 16,
            flexWrap: 'wrap',
            marginTop: 40,
            paddingTop: 22,
            borderTop: '1px solid #e8e3db',
            fontSize: '0.88rem',
            color: '#52615d',
          }}
        >
          <div>
            <strong style={{ display: 'block', color: '#202b29' }}>
              {formatCertId(donation.id)}
            </strong>
            Certificate ID
          </div>
          <div>
            <strong style={{ display: 'block', color: '#202b29' }}>
              {donation.created_at
                ? new Date(donation.created_at).toLocaleDateString()
                : new Date().toLocaleDateString()}
            </strong>
            Date Issued
          </div>
          <div>
            <strong style={{ display: 'block', color: '#28735b' }}>
              {String(donation.status || 'verified').toUpperCase()}
            </strong>
            Status
          </div>
        </div>
      </article>
    </div>
  );
}
