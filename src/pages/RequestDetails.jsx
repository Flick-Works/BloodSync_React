import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LeafletMap from '../components/LeafletMap';
import { escapeHtml } from '../lib/security';
import { SkeletonCard } from '../components/Skeleton';
import Footer from '../components/Footer';
import { supabase } from '../lib/supabase';

const STORAGE_KEY_REQUESTS = 'bloodsync_demo_requests';

export default function RequestDetails() {
  const { id } = useParams();
  const [req, setReq] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const demo = JSON.parse(localStorage.getItem(STORAGE_KEY_REQUESTS) || '[]');
      const localMatch = demo.find((r) => String(r.id) === String(id));
      if (localMatch) {
        setReq(localMatch);
        setLoading(false);
        return;
      }
      if (supabase && /^\d+$/.test(String(id))) {
        const { data } = await supabase
          .from('requests')
          .select('*')
          .eq('id', Number(id))
          .maybeSingle();
        setReq(data || null);
      }
      setLoading(false);
    }
    load();
  }, [id]);

  const lat = Number(req?.latitude || 23.0225);
  const lng = Number(req?.longitude || 72.5714);

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <div className="logo">🩸</div>
          BloodSync
        </Link>
        <div className="navbar-actions">
          <Link to="/user" className="nav-btn nav-btn-ghost">
            ← Dashboard
          </Link>
        </div>
      </nav>

      <main className="page-wrapper user-dashboard">
        {loading ? (
          <SkeletonCard lines={4} height={320} />
        ) : !req ? (
          <div className="card" style={{ padding: 32, textAlign: 'center' }}>
            <h2>Request not found</h2>
            <Link to="/user" className="nav-btn nav-btn-primary" style={{ marginTop: 14 }}>
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <>
            <div className="page-header">
              <div>
                <span className="dashboard-eyebrow">
                  {req.is_urgent ? '🚨 EMERGENCY DISPATCH' : 'REQUEST DETAILS'}
                </span>
                <h1>
                  {req.blood_type} · {req.units} Unit(s)
                </h1>
                <p>
                  {req.requester_name || 'Requester'} —{' '}
                  {req.location_address || 'Ahmedabad, Gujarat'}
                </p>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-btn nav-btn-primary"
              >
                🧭 Turn-by-Turn GPS ↗
              </a>
            </div>

            <div className="card" style={{ padding: 20 }}>
              <LeafletMap
                height={480}
                markers={[
                  {
                    lat,
                    lng,
                    popupHtml: `<strong>${req.is_urgent ? '🚨 URGENT: ' : ''}${escapeHtml(req.blood_type)} (${Number(req.units || 0)} units)</strong><br/>${escapeHtml(req.location_address || 'Delivery Location')}`,
                  },
                ]}
              />
            </div>
          </>
        )}
      </main>

      <Footer />
    </>
  );
}
