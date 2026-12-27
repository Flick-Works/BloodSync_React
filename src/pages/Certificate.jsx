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
  const donorName = donation.name || 'Voluntary Blood Donor';
  const certId = formatCertId(donation.id);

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

      <article className="cert-v2-outer">
        <div className="cert-v2-inner">
          <div className="cert-corner tl" />
          <div className="cert-corner tr" />
          <div className="cert-corner bl" />
          <div className="cert-corner br" />

          <header className="cert-v2-head">
            <div className="cert-v2-brand">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="#9c3444" aria-hidden="true">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              </svg>
              <span>BloodSync</span>
            </div>
            <div className="cert-v2-subtitle">National Blood Coordination Network</div>
          </header>

          <div className="cert-v2-body">
            <h1 className="cert-v2-title">Certificate of Appreciation</h1>
            <p className="cert-v2-sub">Voluntary Blood Donation</p>

            <p className="cert-v2-presented">This certificate is proudly presented to</p>
            <div className="cert-v2-name">{donorName}</div>

            <p className="cert-v2-desc">
              in sincere recognition of donating{' '}
              <strong>
                {donation.units || 1} unit{Number(donation.units || 1) > 1 ? 's' : ''} of{' '}
                <span className="cert-v2-bt">{donation.blood_type}</span>
              </strong>{' '}
              blood on <strong>{issueDate}</strong> at{' '}
              <strong>{centerName}</strong>.
            </p>
            <p className="cert-v2-quote">
              Your generosity helps save lives and strengthens community healthcare.
            </p>
          </div>

          <footer className="cert-v2-foot">
            <div className="cert-v2-sign">
              <div className="cert-v2-sign-line" />
              <strong>Authorized Medical Officer</strong>
              <span>{centerName}</span>
            </div>

            <div className="cert-v2-seal" aria-label="Verified seal">
              <svg width="84" height="84" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="44" fill="none" stroke="#b88d53" strokeWidth="2.5" />
                <circle cx="50" cy="50" r="37" fill="none" stroke="#b88d53" strokeWidth="1" strokeDasharray="3 2" />
                <path d="M50 28l6 12 13 2-9.5 9 2.3 13L50 58l-11.8 6 2.3-13-9.5-9 13-2z" fill="#b88d53" opacity="0.22" />
                <text x="50" y="48" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1e3a8a" fontFamily="Inter, sans-serif">VERIFIED</text>
                <text x="50" y="60" textAnchor="middle" fontSize="8" fontWeight="600" fill="#9c3444" fontFamily="Inter, sans-serif">DONOR</text>
              </svg>
            </div>

            <div className="cert-v2-sign">
              <div className="cert-v2-sign-line" />
              <strong>Certificate ID</strong>
              <span className="cert-v2-id">{certId}</span>
            </div>
          </footer>
        </div>
      </article>
    </div>
  );
}
