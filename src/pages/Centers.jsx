import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Footer from '../components/Footer';

export default function Centers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [city, setCity] = useState(searchParams.get('city') || 'All');
  const [bloodType, setBloodType] = useState(searchParams.get('blood_type') || '');
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCenters() {
      setLoading(true);
      if (!supabase) {
        setCenters([]);
        setLoading(false);
        return;
      }

      let query = supabase
        .from('profiles')
        .select('id, name, role, city, address, phone')
        .in('role', ['bank', 'hospital'])
        .order('city', { ascending: true })
        .order('name', { ascending: true });

      if (city && city !== 'All') {
        query = query.ilike('city', city);
      }

      const { data: centerRows } = await query;
      const { data: invRows } = await supabase
        .from('inventory')
        .select('center_id, blood_type, units');

      const invMap = {};
      (invRows || []).forEach((r) => {
        if (!invMap[r.center_id]) invMap[r.center_id] = {};
        invMap[r.center_id][r.blood_type] = r.units;
      });

      let enriched = (centerRows || []).map((c) => ({
        ...c,
        stock: invMap[c.id] || {},
      }));

      if (bloodType) {
        enriched = enriched.filter((c) => (c.stock[bloodType] || 0) > 0);
      }

      setCenters(enriched);
      setLoading(false);
    }

    loadCenters();
  }, [city, bloodType]);

  function applyFilter(e) {
    e.preventDefault();
    setSearchParams({ city, blood_type: bloodType });
  }

  return (
    <>
      <nav className="navbar" aria-label="Main navigation">
        <Link to="/" className="navbar-brand">
          <div className="logo">🩸</div>
          BloodSync
        </Link>
        <div className="navbar-actions">
          <Link to="/" className="nav-btn nav-btn-ghost">
            ← Home
          </Link>
          <Link to="/login" className="nav-btn nav-btn-primary">
            Sign In
          </Link>
        </div>
      </nav>

      <main className="page-wrapper user-dashboard">
        <div className="page-header">
          <div>
            <span className="dashboard-eyebrow">PUBLIC DIRECTORY</span>
            <h1>Find Blood Centers</h1>
            <p>Browse registered hospitals and blood banks across cities.</p>
          </div>
          <div className="dashboard-status">
            <span></span> {centers.length} Centers Found
          </div>
        </div>

        <form className="home-center-search" style={{ marginBottom: 28, maxWidth: '100%' }} onSubmit={applyFilter}>
          <div className="home-center-search-fields">
            <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Filter by city">
              <option value="All">All cities</option>
              <option value="Ahmedabad">Ahmedabad</option>
              <option value="Surat">Surat</option>
              <option value="Vadodara">Vadodara</option>
              <option value="Rajkot">Rajkot</option>
              <option value="Mumbai">Mumbai</option>
            </select>
            <select value={bloodType} onChange={(e) => setBloodType(e.target.value)} aria-label="Filter by blood type">
              <option value="">Any blood type</option>
              <option>O+</option><option>O-</option>
              <option>A+</option><option>A-</option>
              <option>B+</option><option>B-</option>
              <option>AB+</option><option>AB-</option>
            </select>
            <button type="submit">Apply Filter ↗</button>
          </div>
        </form>

        {loading ? (
          <div className="card" style={{ padding: 32, textAlign: 'center' }}>
            Loading blood centers...
          </div>
        ) : centers.length === 0 ? (
          <div className="card" style={{ padding: 32, textAlign: 'center' }}>
            <h3 style={{ marginBottom: 8 }}>No centers registered yet</h3>
            <p style={{ color: 'var(--text-secondary)' }}>
              Register a <strong>Hospital</strong> or <strong>Blood Bank</strong> account to see it listed here live!
            </p>
          </div>
        ) : (
          <div className="portal-grid">
            {centers.map((c) => (
              <div key={c.id} className="portal-card">
                <div className="portal-card-top">
                  <span className="portal-icon">{c.role === 'bank' ? '⌂' : '✚'}</span>
                  <span className="portal-card-number">{c.role.toUpperCase()}</span>
                </div>
                <h3 style={{ fontSize: '1.25rem' }}>{c.name}</h3>
                <p>
                  {c.city ? `📍 ${c.city}` : 'Location pending'}
                  {c.address ? ` — ${c.address}` : ''}
                  {c.phone ? ` · 📞 ${c.phone}` : ''}
                </p>
                {bloodType && (
                  <span className="portal-link">
                    {bloodType}: {c.stock[bloodType] || 0} units
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
