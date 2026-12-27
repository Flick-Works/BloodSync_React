import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Droplet,
  Search,
  MapPin,
  Phone,
  List,
  Map as MapIcon,
  Navigation,
  Building2,
  Activity,
} from 'lucide-react';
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
          .from('public_centers_view')
          .select('id, name, role, city, address, latitude, longitude')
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
        setGpsStatus('Sorted by nearest distance.');
      },
      () => {
        setGpsStatus('Location permission denied.');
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
    <div className="lp-shell">
      <header className="lp-header">
        <div className="lp-header-inner">
          <Link to="/" className="lp-brand">
            <span className="us-brand-mark">
              <Droplet size={16} strokeWidth={1.75} />
            </span>
            <span>BloodSync</span>
          </Link>
          <nav className="lp-nav">
            <Link to="/" className="lp-nav-link">
              Home
            </Link>
            <Link to="/verify" className="lp-nav-link">
              Verify certificate
            </Link>
            <Link to="/login" className="lp-btn-primary">
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main className="ct-main">
        <div className="ct-head">
          <div>
            <h1>Find blood centers</h1>
            <p>Search registered hospitals and blood banks with ABO/Rh compatibility matching.</p>
          </div>
          <span className="ct-count">{results.length} centers</span>
        </div>

        <form className="ct-search-panel" onSubmit={applyFilter}>
          <div className="ct-search-grid">
            <input
              type="text"
              placeholder="Search center name or area"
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
              <option value="bank">Blood banks</option>
              <option value="hospital">Hospitals</option>
            </select>
            <button type="submit" className="lp-btn-primary lp-btn-lg">
              <Search size={16} strokeWidth={1.75} />
              <span>Search</span>
            </button>
          </div>
        </form>

        <div className="ct-toolbar">
          <div className="ct-toolbar-left">
            <button type="button" className="ct-tool-btn" onClick={locateMe}>
              <Navigation size={15} strokeWidth={1.5} />
              <span>Sort by GPS</span>
            </button>
            <div className="ct-view-switch">
              <button
                type="button"
                className={`ct-switch-btn ${viewMode === 'list' ? 'is-active' : ''}`}
                onClick={() => setViewMode('list')}
              >
                <List size={15} strokeWidth={1.5} />
                <span>List</span>
              </button>
              <button
                type="button"
                className={`ct-switch-btn ${viewMode === 'map' ? 'is-active' : ''}`}
                onClick={() => setViewMode('map')}
              >
                <MapIcon size={15} strokeWidth={1.5} />
                <span>Map</span>
              </button>
            </div>
            <label className="ct-units-label">
              <span>Units</span>
              <input
                type="number"
                min={1}
                max={20}
                value={units}
                onChange={(e) => setUnits(Number(e.target.value))}
              />
            </label>
            {gpsStatus && <span className="ct-gps-note">{gpsStatus}</span>}
          </div>
          {bloodType && (
            <span className="ct-compat-note">
              Compatible with <strong>{bloodType}</strong>:{' '}
              {getCompatibleDonorTypes(bloodType).join(', ')}
            </span>
          )}
        </div>

        {loading ? (
          <SkeletonGrid count={6} lines={3} />
        ) : viewMode === 'map' ? (
          <div className="ct-map-card">
            <LeafletMap
              height={540}
              markers={results
                .filter((c) => c.latitude != null && c.longitude != null)
                .map((c) => ({
                  lat: c.latitude,
                  lng: c.longitude,
                  popupHtml: `<strong>${escapeHtml(c.name)}</strong><br/>${escapeHtml(c.city)} · ${escapeHtml(String(c.role || '').toUpperCase())}<br/>${
                    bloodType
                      ? `Matched ${escapeHtml(c.matchedType)}: <b>${Number(c.matchedUnits || 0)} units</b><br/>`
                      : ''
                  }${c.phone ? `${escapeHtml(c.phone)}<br/>` : ''}<a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.latitude)},${encodeURIComponent(c.longitude)}" target="_blank" rel="noopener noreferrer">Directions</a>`,
                }))}
            />
          </div>
        ) : (
          <div className="ct-grid">
            {results.map((c) => (
              <article key={`${c.isLive ? 'live' : 'seed'}-${c.id}`} className="ct-card">
                <div className="ct-card-top">
                  <span className="ct-role-tag">
                    {c.role === 'bank' ? (
                      <Activity size={13} strokeWidth={1.5} />
                    ) : (
                      <Building2 size={13} strokeWidth={1.5} />
                    )}
                    <span>{c.role === 'bank' ? 'Blood bank' : 'Hospital'}</span>
                  </span>
                  {c.distanceKm != null && (
                    <span className="ct-dist">{c.distanceKm} km</span>
                  )}
                </div>

                <h3 className="ct-card-title">{c.name}</h3>
                <div className="ct-card-meta">
                  <span>
                    <MapPin size={14} strokeWidth={1.5} />
                    {c.city}
                    {c.address ? ` — ${c.address}` : ''}
                  </span>
                  {c.phone && (
                    <span>
                      <Phone size={14} strokeWidth={1.5} />
                      {c.phone}
                    </span>
                  )}
                </div>

                <div className="ct-stock-grid">
                  {BLOOD_TYPES.map((bt) => {
                    const qty = Number(c.stock?.[bt] || 0);
                    const isMatch = bloodType && c.matchedType === bt;
                    return (
                      <div
                        key={bt}
                        className={`ct-stock-cell ${isMatch ? 'is-match' : qty < 10 ? 'is-low' : ''}`}
                      >
                        <span className="ct-bt">{bt}</span>
                        <span className="ct-qty">{qty}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="ct-card-actions">
                  {c.phone ? (
                    <a href={`tel:${c.phone}`} className="ct-action-btn">
                      <Phone size={14} strokeWidth={1.5} />
                      <span>Call</span>
                    </a>
                  ) : (
                    <span />
                  )}
                  {c.latitude && c.longitude && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${c.latitude},${c.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ct-action-btn ct-action-primary"
                    >
                      <Navigation size={14} strokeWidth={1.5} />
                      <span>Directions</span>
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
