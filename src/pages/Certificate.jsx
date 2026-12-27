import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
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
      <div className="cert-page">
        <p style={{ textAlign: 'center', color: '#64748b' }}>Loading certificate...</p>
      </div>
    );
  }

  if (!donation) {
    return (
      <div className="cert-page" style={{ textAlign: 'center' }}>
        <h2 style={{ marginBottom: 12 }}>Certificate not found</h2>
        <Link to="/verify" className="lp-btn-primary">
          Back to verification
        </Link>
      </div>
    );
  }

  const issueDate = donation.created_at
    ? new Date(donation.created_at).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });

  const centerName = donation.center_name || 'Ahmedabad Red Cross Blood Centre';
  const donorName = (donation.name || 'Voluntary Blood Donor').toUpperCase();
  const certId = formatCertId(donation.id);
  const verifyUrl = `${window.location.origin}${window.location.pathname}#/verify?id=${encodeURIComponent(certId)}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(verifyUrl)}`;

  return (
    <div className="cert-page">
      <div className="cert-toolbar no-print">
        <Link to="/user" className="lp-btn-outline" style={{ height: 40, gap: 6 }}>
          <ArrowLeft size={16} strokeWidth={1.5} />
          <span>Back</span>
        </Link>
        <button
          type="button"
          className="lp-btn-primary"
          onClick={() => window.print()}
        >
          <Printer size={16} strokeWidth={1.5} />
          <span>Print / Save PDF</span>
        </button>
      </div>

      <article className="cert3-sheet">
        {/* Corner crimson & gold diagonal ribbons */}
        <div className="cert3-corner cert3-tl" />
        <div className="cert3-corner cert3-tr" />
        <div className="cert3-corner cert3-bl" />
        <div className="cert3-corner cert3-br" />

        <div className="cert3-border-outer">
          <div className="cert3-border-inner">
            {/* Faint center watermark */}
            <svg className="cert3-watermark" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="38" fill="none" stroke="#8b1420" strokeWidth="5" opacity="0.06" />
              <path d="M50 22l18 22a22 22 0 1 1-36 0z" fill="#8b1420" opacity="0.06" />
            </svg>

            {/* Top Header */}
            <header className="cert3-head">
              <div className="cert3-brand">
                <svg width="46" height="46" viewBox="0 0 64 64" aria-hidden="true">
                  <circle cx="32" cy="32" r="24" fill="none" stroke="#8b1420" strokeWidth="3.5" strokeDasharray="110 22" />
                  <path d="M51 16l5 8-9 1z" fill="#8b1420" />
                  <path d="M13 48l-5-8 9-1z" fill="#8b1420" />
                  <path d="M32 16c6 8 11 14 11 20a11 11 0 1 1-22 0c0-6 5-12 11-20z" fill="#8b1420" />
                  <path d="M27 36a6 6 0 0 0 4 6" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.85" />
                </svg>
                <div>
                  <div className="cert3-wordmark">
                    <span className="red">Blood</span>
                    <span className="slate">Sync</span>
                  </div>
                  <div className="cert3-org-sub">
                    NATIONAL BLOOD<br />COORDINATION NETWORK
                  </div>
                </div>
              </div>

              <div className="cert3-id-group">
                <div className="cert3-id-pill">
                  <span>CERTIFICATE ID:</span>
                  <strong>{certId}</strong>
                </div>
                <div className="cert3-medallion" aria-hidden="true">
                  <svg width="72" height="72" viewBox="0 0 100 100">
                    <defs>
                      <linearGradient id="bsGold" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#f5e1a4" />
                        <stop offset="50%" stopColor="#d4af37" />
                        <stop offset="100%" stopColor="#9c7322" />
                      </linearGradient>
                    </defs>
                    <circle cx="50" cy="50" r="46" fill="url(#bsGold)" stroke="#7a5815" strokeWidth="2" />
                    <circle cx="50" cy="50" r="36" fill="none" stroke="#7a5815" strokeWidth="1" strokeDasharray="3 2" />
                    <path d="M50 28c7 9 12 15 12 22a12 12 0 1 1-24 0c0-7 5-13 12-22z" fill="#8a6216" opacity="0.55" />
                    <text x="50" y="21" textAnchor="middle" fontSize="8" fontWeight="700" fill="#4a3307">BLOODSYNC</text>
                    <text x="50" y="83" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#4a3307">VERIFIED</text>
                  </svg>
                </div>
              </div>
            </header>

            {/* Rosette & Flourish */}
            <div className="cert3-rosette">
              <span className="cert3-flourish" />
              <svg width="46" height="54" viewBox="0 0 46 54" aria-hidden="true">
                <path d="M16 32l-4 20 11-6 11 6-4-20z" fill="#c9a23b" />
                <circle cx="23" cy="21" r="16" fill="#e5c86b" stroke="#9c7322" strokeWidth="1.5" />
                <path d="M23 11c4 5 7 9 7 13a7 7 0 1 1-14 0c0-4 3-8 7-13z" fill="#9c7322" opacity="0.7" />
              </svg>
              <span className="cert3-flourish" />
            </div>

            {/* Center Content */}
            <div className="cert3-body">
              <h1 className="cert3-title-top">CERTIFICATE OF</h1>
              <h2 className="cert3-title-main">VOLUNTARY BLOOD DONATION</h2>

              <p className="cert3-presented">This certifies that</p>
              <div className="cert3-donor">{donorName}</div>
              <p className="cert3-role">Registered Voluntary Donor</p>

              <p className="cert3-desc">
                has voluntarily donated{' '}
                <strong>
                  {donation.units || 1} unit{Number(donation.units || 1) > 1 ? 's' : ''} of{' '}
                  {donation.blood_type}
                </strong>{' '}
                whole blood on <strong>{issueDate}</strong> at
              </p>

              <div className="cert3-center-ribbon">{centerName}</div>

              <p className="cert3-note">
                Your contribution directly supports emergency care and hospital transfusions.
                <br />
                Thank you for being a lifesaver.
              </p>
            </div>

            {/* Footer Official Stamp, Verified Seal, QR & Record Details */}
            <footer className="cert3-foot">
              <div className="cert3-stamp-wrap" aria-label="Official BloodSync Stamp">
                <svg width="116" height="116" viewBox="0 0 120 120">
                  <defs>
                    <path id="stampTop" d="M 18,60 A 42,42 0 1,1 102,60" />
                    <path id="stampBot" d="M 102,60 A 42,42 0 1,1 18,60" />
                  </defs>
                  <circle cx="60" cy="60" r="54" fill="none" stroke="#8b1420" strokeWidth="2.5" opacity="0.78" />
                  <circle cx="60" cy="60" r="48" fill="none" stroke="#8b1420" strokeWidth="1" strokeDasharray="3 2" opacity="0.78" />
                  <circle cx="60" cy="60" r="30" fill="none" stroke="#8b1420" strokeWidth="1.5" opacity="0.78" />
                  <text fontSize="8.5" fontWeight="700" fill="#8b1420" letterSpacing="1.6" opacity="0.82">
                    <textPath href="#stampTop" startOffset="50%" textAnchor="middle">
                      BLOODSYNC NETWORK
                    </textPath>
                  </text>
                  <text fontSize="8" fontWeight="700" fill="#8b1420" letterSpacing="1.4" opacity="0.82">
                    <textPath href="#stampBot" startOffset="50%" textAnchor="middle">
                      AUTHENTIC RECORD
                    </textPath>
                  </text>
                  <path d="M60 44c5 6 8 10 8 15a8 8 0 1 1-16 0c0-5 3-9 8-15z" fill="#8b1420" opacity="0.72" />
                  <text x="60" y="79" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#8b1420" letterSpacing="1" opacity="0.85">
                    VERIFIED
                  </text>
                </svg>
              </div>

              <div className="cert3-mid">
                <div className="cert3-verified-badge" aria-label="Verified Record">
                  <svg width="68" height="68" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="#4f7c3c" stroke="#d4af37" strokeWidth="4" />
                    <circle cx="50" cy="50" r="35" fill="none" stroke="#dce7c8" strokeWidth="1" strokeDasharray="3 2" />
                    <path d="M33 52l11 11 23-24" fill="none" stroke="#f5e1a4" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="cert3-qr-box">
                  <img src={qrSrc} alt={`Verify ${certId}`} width="64" height="64" />
                  <span>Scan to Verify<br />Authenticity</span>
                </div>
              </div>

              <div className="cert3-meta-box">
                <div><span>Issue Date</span><strong>{issueDate}</strong></div>
                <div><span>Certificate ID</span><strong>{certId}</strong></div>
                <div><span>Record Status</span><strong className="ok">VERIFIED</strong></div>
              </div>
            </footer>
          </div>
        </div>
      </article>
    </div>
  );
}
