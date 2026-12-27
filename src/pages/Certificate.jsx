import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Droplet, Printer, CheckCircle2 } from 'lucide-react';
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

  const centerName =
    donation.center_name || 'Ahmedabad Red Cross Blood Centre';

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

      <article className="cert-sheet">
        <div className="cert-frame">
          <header className="cert-head">
            <div className="cert-org">
              <span className="cert-logo-mark">
                <Droplet size={18} strokeWidth={1.75} />
              </span>
              <div>
                <strong>BloodSync</strong>
                <span>National Blood Coordination Network</span>
              </div>
            </div>
            <div className="cert-id-box">
              <span>Certificate ID</span>
              <strong>{formatCertId(donation.id)}</strong>
            </div>
          </header>

          <div className="cert-body">
            <p className="cert-kicker">Certificate of Voluntary Blood Donation</p>
            <p className="cert-lead">This certifies that</p>
            <h1 className="cert-donor-name">
              {donation.name || 'Voluntary Blood Donor'}
            </h1>
            <p className="cert-text">
              has voluntarily donated{' '}
              <strong>
                {donation.units || 1} unit{Number(donation.units || 1) > 1 ? 's' : ''} of{' '}
                <span className="cert-bt">{donation.blood_type}</span>
              </strong>{' '}
              whole blood on <strong>{issueDate}</strong> at
            </p>
            <div className="cert-center-name">{centerName}</div>
            <p className="cert-note">
              Your contribution directly supports emergency care and hospital transfusions.
            </p>
          </div>

          <footer className="cert-foot">
            <div className="cert-sign">
              <div className="cert-line" />
              <strong>Medical Officer</strong>
              <span>{centerName}</span>
            </div>

            <div className="cert-verified">
              <CheckCircle2 size={18} strokeWidth={1.75} />
              <span>Verified Record</span>
            </div>

            <div className="cert-sign">
              <div className="cert-line" />
              <strong>Date Issued</strong>
              <span>{issueDate}</span>
            </div>
          </footer>
        </div>
      </article>
    </div>
  );
}
