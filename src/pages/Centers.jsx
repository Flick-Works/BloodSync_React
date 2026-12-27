import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { SEED_CENTERS, SEED_CITIES } from '../data/seedData';
import {
  BLOOD_TYPES,
  findAvailableCenters,
  getCompatibleDonorTypes,
} from '../lib/bloodLogic';
import LeafletMap from '../components/LeafletMap';
import { escapeHtml } from '../lib/security';
import { SkeletonGrid } from '../components/Skeleton';
import Footer from '../components/Footer';

export default function Centers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [city, setCity] = useState(searchParams.get('city') || 'All');
  const [bloodType, setBloodType] = useState(searchParams.get('blood_type') || '');
  const [units, setUnits] = useState(Number(searchParams.get('units') || 1));
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [coords, setCoords] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [loading, setLoading] = useState(true);
  const [allCenters, setAllCenters] = useState(SEED_CENTERS);

  useEffect(() => {
    async function loadLiveCenters() {
      if (!supabase) {
        setLoading(false);
        return;
      }
      setLoading(true);

      const [
        { data: dbCenters },
        { data: dbCenterInv },
        { data: liveProfiles },
        { data: liveInv },
      ] = await Promise.all([
        supabase.from('centers').select('*').order('city').order('name'),
        supabase.from('center_inventory').select('center_id, blood_type, units'),
        supabase
          .from('profiles')
          .select('id, name, role, city, address, phone, latitude, longitude')
          .in('role', ['bank', 'hospital']),
        supabase.from('inventory').select('center_id, blood_type, units'),
      ]);

      const dbInvMap = {};
      (dbCenterInv || []).forEach((r) => {
        if (!dbInvMap[r.center_id]) dbInvMap[r.center_id] = {};
        dbInvMap[r.center_id][r.blood_type] = r.units;
      });

      const baseCenters =
        dbCenters && dbCenters.length > 0
          ? dbCenters.map((c) => ({ ...c, stock: dbInvMap[c.id] || {} }))
          : SEED_CENTERS;

      const liveInvMap = {};
      (liveInv || []).forEach((r) => {
        if (!liveInvMap[r.center_id]) liveInvMap[r.center_id] = {};
        liveInvMap[r.center_id][r.blood_type] = r.units;
      });

      const mergedLive = (liveProfiles || []).map((p) => ({
        ...p,
        isLive: true,
        stock: liveInvMap[p.id] || {},
      }));

      setAllCenters([...mergedLive, ...baseCenters]);
      setLoading(false);
    }
    loadLiveCenters();
  }, []);

  function locateMe() {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation not supported in this browser.');
      return;
    }
    setGpsStatus('Detecting GPS location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus('Sorted by nearest distance (Haversine GPS).');
      },
      () => {
        setGpsStatus('Could not access GPS permission.');
      }
    );
  }

  const results = useMemo(() => {
    let filtered = findAvailableCenters({
      centers: allCenters,
      city,
      bloodType,
      units: Math.max(1, units || 1),
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    });

    if (roleFilter !== 'all') {
      filtered = filtered.filter((c) => c.role === roleFilter);
    }
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.city?.toLowerCase().includes(q) ||
          c.address?.toLowerCase().includes(q)
      );
    }
    return filtered;
  }, [allCenters, city, bloodType, units, coords, roleFilter, searchText]);

  function applyFilter(e) {
    e.preventDefault();
    setSearchParams({
      city,
      blood_type: bloodType,
      units: String(Math.max(1, units || 1)),
    });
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
            <span className="dashboard-eyebrow">
              PUBLIC DIRECTORY · ABO/RH COMPATIBILITY &amp; GPS
            </span>
            <h1>Find Blood Centers</h1>
            <p>
              Browse {allCenters.length} registered hospitals and blood banks across
              Gujarat with live compatibility matching.
            </p>
          </div>
          <div className="dashboard-status">
            <span></span> {results.length} Centers Matched
          </div>
        </div>

        <form
          className="home-center-search"
          style={{ marginBottom: 20, maxWidth: '100%' }}
          onSubmit={applyFilter}
        >
          <div className="centers-search-grid">
            <input
              type="text"
              placeholder="Search name or area..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              aria-label="Search centers"
            />
            <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="City">
              <option value="All">All cities</option>
              {SEED_CITIES.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
            <select
              value={bloodType}
              onChange={(e) => setBloodType(e.target.value)}
              aria-label="Blood type"
            >
              <option value="">Any type</option>
              {BLOOD_TYPES.map((bt) => (
                <option key={bt} value={bt}>
                  {bt}
                </option>
              ))}
            </select>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Center role"
            >
              <option value="all">All centers</option>
              <option value="bank">Blood Banks</option>
              <option value="hospital">Hospitals</option>
            </select>
            <button type="submit">Search ↗</button>
          </div>
        </form>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="nav-btn nav-btn-highlight" onClick={locateMe}>
              📍 Sort by Nearest GPS
            </button>
            <button
              type="button"
              className={`nav-btn ${viewMode === 'list' ? 'nav-btn-primary' : 'nav-btn-ghost'}`}
              style={{ border: viewMode === 'list' ? 'none' : '1px solid var(--border)' }}
              onClick={() => setViewMode('list')}
            >
              ☰ List
            </button>
            <button
              type="button"
              className={`nav-btn ${viewMode === 'map' ? 'nav-btn-primary' : 'nav-btn-ghost'}`}
              style={{ border: viewMode === 'map' ? 'none' : '1px solid var(--border)' }}
              onClick={() => setViewMode('map')}
            >
              🗺 Map View
            </button>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Units needed:
              <input
                type="number"
                min={1}
                max={20}
                value={units}
                onChange={(e) => setUnits(Number(e.target.value))}
                style={{ width: 64, padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)' }}
              />
            </label>
            {gpsStatus && (
              <span style={{ fontSize: '0.82rem', color: 'var(--success)', fontWeight: 600 }}>
                {gpsStatus}
              </span>
            )}
          </div>
          {bloodType && (
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              ABO/Rh Compatible with <strong>{bloodType}</strong>:{' '}
              {getCompatibleDonorTypes(bloodType).join(', ')}
            </span>
          )}
        </div>

        {loading ? (
          <SkeletonGrid count={6} lines={3} />
        ) : viewMode === 'map' ? (
          <div className="card" style={{ padding: 16 }}>
            <LeafletMap
              height={520}
              markers={results
                .filter((c) => c.latitude != null && c.longitude != null)
                .map((c) => ({
                  lat: c.latitude,
                  lng: c.longitude,
                  popupHtml: `<strong>${escapeHtml(c.name)}</strong><br/>${escapeHtml(c.city)} · ${escapeHtml(String(c.role || '').toUpperCase())}<br/>${
                    bloodType
                      ? `Matched ${escapeHtml(c.matchedType)}: <b>${Number(c.matchedUnits || 0)} units</b><br/>`
                      : ''
                  }${c.phone ? `📞 ${escapeHtml(c.phone)}<br/>` : ''}<a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.latitude)},${encodeURIComponent(c.longitude)}" target="_blank" rel="noopener noreferrer">Directions ↗</a>`,
                }))}
            />
          </div>
        ) : (
        <div className="portal-grid">
          {results.map((c) => (
            <div key={`${c.isLive ? 'live' : 'seed'}-${c.id}`} className="portal-card">
              <div className="portal-card-top">
                <span className="portal-icon">{c.role === 'bank' ? '⌂' : '✚'}</span>
                <span className="portal-card-number">
                  {c.role.toUpperCase()}
                  {c.distanceKm != null ? ` · ${c.distanceKm} km` : ''}
                </span>
              </div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 6 }}>{c.name}</h3>
              <p style={{ marginBottom: 12 }}>
                📍 {c.city}
                {c.address ? ` — ${c.address}` : ''}
                <br />
                {c.phone ? `📞 ${c.phone}` : ''}
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 6,
                  marginBottom: 12,
                }}
              >
                {BLOOD_TYPES.map((bt) => {
                  const qty = Number(c.stock?.[bt] || 0);
                  const isMatch = bloodType && c.matchedType === bt;
                  return (
                    <div
                      key={bt}
                      style={{
                        padding: '5px 4px',
                        borderRadius: 8,
                        textAlign: 'center',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        background: isMatch
                          ? 'var(--success-bg)'
                          : qty < 10
                          ? 'var(--danger-bg)'
                          : 'var(--surface-alt)',
                        border: `1px solid ${
                          isMatch
                            ? 'var(--success-border)'
                            : qty < 10
                            ? 'var(--danger-border)'
                            : 'var(--border)'
                        }`,
                        color: isMatch
                          ? 'var(--success)'
                          : qty < 10
                          ? 'var(--primary)'
                          : 'var(--text)',
                      }}
                    >
                      {bt}: {qty}
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                {c.phone ? (
                  <a href={`tel:${c.phone}`} className="portal-link">
                    Call Center ↗
                  </a>
                ) : (
                  <span />
                )}
                {c.latitude && c.longitude && (
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${c.latitude},${c.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="portal-link"
                  >
                    Directions ↗
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
        )}
      </main>

      <Footer />
    </>
  );
}
