import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Droplet,
  Menu,
  X,
  Search,
  MapPin,
  FileCheck,
  Heart,
  Activity,
  Building2,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { SEED_CITIES } from '../data/seedData';
import SearchableCitySelect from '../components/SearchableCitySelect';

export default function Home() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [city, setCity] = useState('All');
  const [bloodType, setBloodType] = useState('');
  const [scrollY, setScrollY] = useState(0);

  const heroBgSrc = `${import.meta.env.BASE_URL}hero-bg.jpg`;

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setScrollY(window.scrollY || 0));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    const els = document.querySelectorAll('.lp-reveal');
    if (!els.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    navigate(
      `/centers?city=${encodeURIComponent(city)}&blood_type=${encodeURIComponent(bloodType)}`
    );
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

          <button
            type="button"
            className="lp-menu-btn"
            aria-label="Toggle navigation"
            onClick={() => setMobileOpen((p) => !p)}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <nav className={`lp-nav ${mobileOpen ? 'is-open' : ''}`}>
            <button
              type="button"
              className="lp-nav-link"
              onClick={() => {
                setMobileOpen(false);
                setModalOpen(true);
              }}
            >
              Compatibility
            </button>
            <Link to="/verify" className="lp-nav-link">
              Verify certificate
            </Link>
            <Link to="/centers" className="lp-nav-link">
              Find centers
            </Link>
            {user ? (
              <Link
                to={`/${profile?.role || 'user'}`}
                className="lp-btn-primary"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="lp-nav-link">
                  Sign in
                </Link>
                <Link to="/register" className="lp-btn-primary">
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <section className="lp-hero-bg-wrap">
        <div
          className="lp-hero-bg-layer"
          style={{
            backgroundImage: `url(${heroBgSrc})`,
            transform: `translate3d(0, ${Math.min(scrollY * 0.25, 140)}px, 0) scale(${1 + Math.min(scrollY * 0.00025, 0.08)})`,
          }}
        />
        <div className="lp-hero-scrim" />
        <div className="lp-hero-inner">
          <div
            className="lp-hero-copy lp-reveal is-visible"
            style={{
              transform: `perspective(1100px) translate3d(0, ${Math.min(scrollY * -0.08, 0)}px, 0) rotateX(${Math.min(scrollY * 0.025, 8)}deg)`,
            }}
          >
            <span className="lp-kicker">Blood donation and dispatch network</span>
            <h1>Connect donors, hospitals, and blood banks in one place</h1>
            <p className="lp-lede">
              Find compatible blood units near you, submit urgent hospital requests,
              and track verified donations with printable certificates.
            </p>

            <form className="lp-search-card" onSubmit={handleSearch}>
              <div className="lp-search-row">
                <SearchableCitySelect
                  cities={SEED_CITIES}
                  value={city}
                  onChange={setCity}
                />
                <select
                  value={bloodType}
                  onChange={(e) => setBloodType(e.target.value)}
                  aria-label="Choose a blood type"
                >
                  <option value="">Any blood type</option>
                  <option>O+</option>
                  <option>O-</option>
                  <option>A+</option>
                  <option>A-</option>
                  <option>B+</option>
                  <option>B-</option>
                  <option>AB+</option>
                  <option>AB-</option>
                </select>
                <button type="submit" className="lp-btn-primary lp-btn-lg">
                  <Search size={16} strokeWidth={1.75} />
                  <span>Search</span>
                </button>
              </div>
            </form>

            <div className="lp-hero-actions">
              <Link to="/register?role=user" className="lp-btn-outline">
                Register as donor
              </Link>
              <Link to="/centers" className="lp-text-link">
                Browse all centers
                <ArrowUpRight size={15} strokeWidth={1.5} />
              </Link>
            </div>
          </div>
        </div>

        <a
          href="https://github.com/Vansh-Patel31"
          target="_blank"
          rel="noopener noreferrer"
          className="lp-hero-credit"
        >
          @Vansh-Patel31
        </a>
      </section>

      <main className="lp-main">
        <section className="lp-portals lp-reveal">
          <div className="lp-section-head">
            <h2>Choose your workspace</h2>
            <p>Dedicated tools for donors, hospital teams, and blood banks.</p>
          </div>

          <div className="lp-portal-grid">
            <Link to="/login?role=user" className="lp-portal-card lp-reveal" style={{ transitionDelay: '60ms' }}>
              <Heart size={18} strokeWidth={1.5} className="lp-icon" />
              <h3>Donor and recipient</h3>
              <p>Request blood, schedule donations, and print verified certificates.</p>
              <span className="lp-card-link">
                Open donor portal <ArrowUpRight size={14} strokeWidth={1.5} />
              </span>
            </Link>

            <Link to="/login?role=hospital" className="lp-portal-card lp-reveal" style={{ transitionDelay: '140ms' }}>
              <Building2 size={18} strokeWidth={1.5} className="lp-icon" />
              <h3>Hospital</h3>
              <p>Submit urgent blood requests and confirm delivery status in one queue.</p>
              <span className="lp-card-link">
                Open hospital portal <ArrowUpRight size={14} strokeWidth={1.5} />
              </span>
            </Link>

            <Link to="/login?role=bank" className="lp-portal-card lp-reveal" style={{ transitionDelay: '220ms' }}>
              <Activity size={18} strokeWidth={1.5} className="lp-icon" />
              <h3>Blood bank</h3>
              <p>Update unit inventory, verify donations, and approve dispatch requests.</p>
              <span className="lp-card-link">
                Open bank portal <ArrowUpRight size={14} strokeWidth={1.5} />
              </span>
            </Link>
          </div>
        </section>

        <section className="lp-features lp-reveal">
          <div className="lp-feature-item">
            <MapPin size={16} strokeWidth={1.5} />
            <div>
              <strong>GPS distance search</strong>
              <p>Sort nearby blood centers by distance with OpenStreetMap views.</p>
            </div>
          </div>
          <div className="lp-feature-item">
            <Droplet size={16} strokeWidth={1.5} />
            <div>
              <strong>ABO and Rh matching</strong>
              <p>Surface compatible donor groups automatically when exact stock is low.</p>
            </div>
          </div>
          <div className="lp-feature-item">
            <FileCheck size={16} strokeWidth={1.5} />
            <div>
              <strong>Verified certificates</strong>
              <p>Look up any completed donation certificate by ID in seconds.</p>
            </div>
          </div>
        </section>
      </main>

      {modalOpen && (
        <div
          className="lp-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="lp-modal">
            <div className="lp-modal-head">
              <h2>Blood type compatibility</h2>
              <button
                type="button"
                className="lp-menu-btn"
                style={{ display: 'inline-flex' }}
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="lp-modal-body">
              <table className="lp-table">
                <thead>
                  <tr>
                    <th>Blood type</th>
                    <th>Can donate to</th>
                    <th>Can receive from</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['O-', 'All', 'O-'],
                    ['O+', 'O+, A+, B+, AB+', 'O+, O-'],
                    ['A-', 'A-, A+, AB-, AB+', 'A-, O-'],
                    ['A+', 'A+, AB+', 'A+, A-, O+, O-'],
                    ['B-', 'B-, B+, AB-, AB+', 'B-, O-'],
                    ['B+', 'B+, AB+', 'B+, B-, O+, O-'],
                    ['AB-', 'AB-, AB+', 'AB-, A-, B-, O-'],
                    ['AB+', 'AB+', 'All'],
                  ].map(([bt, donateTo, recvFrom]) => (
                    <tr key={bt}>
                      <td className="lp-bt-cell">{bt}</td>
                      <td>{donateTo}</td>
                      <td>{recvFrom}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="lp-modal-foot">
              <button
                type="button"
                className="lp-btn-outline"
                onClick={() => setModalOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="bloodsync-footer">
        <div className="bloodsync-footer-pill">
          <span>
            Made with &#10084;&#65039; by <strong>Vansh</strong>
          </span>
          <span>&middot;</span>
          <a
            href="https://github.com/Vansh-Patel31"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub @Vansh-Patel31
          </a>
          <span>&middot;</span>
          <a
            href="https://instagram.com/vansh._.patel31"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram @vansh._.patel31
          </a>
          <span>&middot;</span>
          <Link to="/terms">Terms &amp; Conditions</Link>
        </div>
      </footer>
    </div>
  );
}
