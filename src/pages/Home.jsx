import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Footer from '../components/Footer';

export default function Home() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [city, setCity] = useState('All');
  const [bloodType, setBloodType] = useState('');

  const bannerSrc = `${import.meta.env.BASE_URL}banner.png`;

  function handleSearch(e) {
    e.preventDefault();
    navigate(
      `/centers?city=${encodeURIComponent(city)}&blood_type=${encodeURIComponent(bloodType)}`
    );
  }

  return (
    <>
      <nav className="navbar home-navbar" aria-label="Main navigation">
        <Link to="/" className="navbar-brand">
          <div className="logo">🩸</div>
          BloodSync
        </Link>
        <button
          className="mobile-nav-toggle"
          type="button"
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <span className="mobile-nav-toggle-icon" aria-hidden="true">
            {mobileOpen ? '✕' : '☰'}
          </span>
        </button>
        <div
          className={`navbar-actions ${mobileOpen ? 'is-open' : ''}`}
          id="homeNavActions"
        >
          <button
            type="button"
            className="nav-btn"
            style={{ cursor: 'pointer', background: 'transparent' }}
            onClick={() => {
              setMobileOpen(false);
              setModalOpen(true);
            }}
          >
            🩸 Check Eligibility
          </button>
          <Link to="/status" className="nav-btn nav-btn-ghost">
            📜 Verify Certificate
          </Link>
          <Link to="/centers" className="nav-btn nav-btn-highlight">
            📍 Find Centers
          </Link>
          {user ? (
            <Link
              to={`/${profile?.role || 'user'}`}
              className="nav-btn nav-btn-primary"
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="nav-btn nav-btn-ghost">
                Sign In
              </Link>
              <Link to="/register" className="nav-btn nav-btn-primary">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </nav>

      <main className="landing-page">
        <section className="landing-hero">
          <div className="landing-copy animate-in">
            <div className="landing-eyebrow">
              <span className="eyebrow-line"></span> A better way to give, find, and save
            </div>
            <h1>
              When it matters most,
              <br />
              <span>we bring people together.</span>
            </h1>
            <p className="landing-lede">
              One thoughtful connection can change everything. BloodSync brings donors,
              hospitals, and blood banks together around the care someone needs right now.
            </p>
            <form className="home-center-search" onSubmit={handleSearch}>
              <label className="home-center-search-label" htmlFor="homeCity">
                Find centers by city and blood type
              </label>
              <div className="home-center-search-fields">
                <select
                  id="homeCity"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  aria-label="Choose a city"
                >
                  <option value="All">All cities</option>
                  <option value="Ahmedabad">Ahmedabad</option>
                  <option value="Surat">Surat</option>
                  <option value="Vadodara">Vadodara</option>
                  <option value="Rajkot">Rajkot</option>
                  <option value="Mumbai">Mumbai</option>
                </select>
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
                <button type="submit">
                  Search centers <span aria-hidden="true">↗</span>
                </button>
              </div>
            </form>
            <div className="landing-actions">
              <Link to="/register?role=user" className="landing-primary-action">
                Become a donor <span aria-hidden="true">↗</span>
              </Link>
              <Link to="/centers" className="landing-secondary-action">
                <span aria-hidden="true">⌖</span> Find a blood center
              </Link>
            </div>
            <div className="landing-reassurance">
              <span className="reassurance-mark" aria-hidden="true">
                ✳
              </span>
              <span>
                <strong>Care, made more connected.</strong>
                <br />
                For donors, patients, and the teams behind every donation.
              </span>
            </div>
          </div>

          <div
            className="landing-visual animate-in"
            aria-label="BloodSync connects donors and care teams"
          >
            <div className="visual-orbit orbit-one"></div>
            <div className="visual-orbit orbit-two"></div>
            <div className="visual-topline">
              <span className="live-indicator"></span> A community that shows up
            </div>
            <div className="visual-art">
              <img
                src={bannerSrc}
                alt="Blood donation connecting donors with patients"
              />
            </div>
            <div className="visual-caption">
              <span className="caption-icon" aria-hidden="true">
                ♥
              </span>
              <span>
                <strong>Every donation means more</strong>
                <small>A little of your time. A lasting difference.</small>
              </span>
              <span className="caption-arrow" aria-hidden="true">
                ↗
              </span>
            </div>
            <div className="visual-stamp" aria-hidden="true">
              <span>GIVE</span>
              <strong>HOPE</strong>
              <i>•</i>
              <span>TOGETHER</span>
            </div>
          </div>
          <div className="hero-index" aria-hidden="true">
            <span>01</span> / A LIFE-SAVING CONNECTION
          </div>
        </section>

        <section
          className="landing-impact"
          aria-label="BloodSync brings the blood donation community together"
        >
          <div className="impact-label">
            <span>MORE THAN A MATCH</span>
            <strong>
              Care moves
              <br />
              when we do.
            </strong>
          </div>
          <div className="impact-item">
            <span className="impact-number">01</span>
            <span className="impact-icon" aria-hidden="true">
              ♡
            </span>
            <div>
              <strong>People first</strong>
              <p>Make it easier to take the next step when someone needs support.</p>
            </div>
          </div>
          <div className="impact-item">
            <span className="impact-number">02</span>
            <span className="impact-icon" aria-hidden="true">
              ⌁
            </span>
            <div>
              <strong>Connected care</strong>
              <p>Bring donors and the care teams coordinating supply closer together.</p>
            </div>
          </div>
          <div className="impact-item">
            <span className="impact-number">03</span>
            <span className="impact-icon" aria-hidden="true">
              ✳
            </span>
            <div>
              <strong>Everyday impact</strong>
              <p>Turn a generous act into meaningful support for your community.</p>
            </div>
          </div>
        </section>

        <section className="landing-portals" aria-labelledby="portalHeading">
          <div className="portal-section-heading">
            <div>
              <span className="section-kicker">YOUR PLACE IN THE LIFELINE</span>
              <h2 id="portalHeading">
                One community.
                <br />
                <span>Three ways to make a difference.</span>
              </h2>
            </div>
            <p>Choose your space and get straight to what matters.</p>
          </div>
          <div className="portal-grid">
            <Link to="/login?role=user" className="portal-card portal-card-donor">
              <div className="portal-card-top">
                <span className="portal-icon portal-icon-user">♡</span>
                <span className="portal-card-number">01 / DONOR</span>
              </div>
              <h3>
                Give a little.
                <br />
                Mean a lot.
              </h3>
              <p>Make a donation or find support for yourself and the people you care about.</p>
              <span className="portal-link">
                Enter donor space <span aria-hidden="true">↗</span>
              </span>
            </Link>
            <Link to="/login?role=hospital" className="portal-card portal-card-hospital">
              <div className="portal-card-top">
                <span className="portal-icon portal-icon-hospital">✚</span>
                <span className="portal-card-number">02 / HOSPITAL</span>
              </div>
              <h3>
                Care can&apos;t
                <br />
                wait.
              </h3>
              <p>Request blood for your patients and keep track of every request in one place.</p>
              <span className="portal-link">
                Enter hospital space <span aria-hidden="true">↗</span>
              </span>
            </Link>
            <Link to="/login?role=bank" className="portal-card portal-card-bank">
              <div className="portal-card-top">
                <span className="portal-icon portal-icon-bank">⌂</span>
                <span className="portal-card-number">03 / BLOOD BANK</span>
              </div>
              <h3>
                Keep care
                <br />
                in motion.
              </h3>
              <p>Coordinate inventory, review requests, and connect your center with donors.</p>
              <span className="portal-link">
                Enter blood bank space <span aria-hidden="true">↗</span>
              </span>
            </Link>
          </div>
        </section>

        <section className="landing-closing">
          <div>
            <span className="section-kicker">WHEN YOU&apos;RE READY</span>
            <h2>
              Someone out there
              <br />
              could use <em>your help.</em>
            </h2>
          </div>
          <div className="closing-actions">
            <p>
              Start with one small step. Find a center near you or check blood type
              compatibility.
            </p>
            <Link to="/centers">
              Explore blood centers <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <span className="closing-flower" aria-hidden="true">
            ✳
          </span>
        </section>
      </main>

      {modalOpen && (
        <div
          id="eligibilityModal"
          style={{
            display: 'flex',
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'rgba(0,0,0,0.55)',
            zIndex: 1001,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div
            style={{
              width: 500,
              maxWidth: '92%',
              maxHeight: '85vh',
              background: 'var(--bg)',
              margin: 'auto',
              borderRadius: 'var(--radius-lg)',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 24px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: '1.15rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span>🩸</span> Blood Compatibility
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '1.5rem',
                  color: 'var(--text-muted)',
                }}
              >
                &times;
              </button>
            </div>
            <div
              style={{
                padding: '20px 24px',
                maxHeight: 'calc(85vh - 120px)',
                overflowY: 'auto',
                background: 'var(--surface)',
              }}
            >
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 14,
                }}
              >
                <thead>
                  <tr style={{ background: 'var(--surface-alt)', textAlign: 'left' }}>
                    <th style={{ padding: 10, borderBottom: '2px solid var(--border)' }}>
                      Blood Type
                    </th>
                    <th style={{ padding: 10, borderBottom: '2px solid var(--border)' }}>
                      Can Donate To
                    </th>
                    <th style={{ padding: 10, borderBottom: '2px solid var(--border)' }}>
                      Can Receive From
                    </th>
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
                      <td
                        style={{
                          padding: 10,
                          borderBottom: '1px solid var(--border)',
                          fontWeight: 'bold',
                          color: '#dc2626',
                        }}
                      >
                        {bt}
                      </td>
                      <td style={{ padding: 10, borderBottom: '1px solid var(--border)' }}>
                        {donateTo}
                      </td>
                      <td style={{ padding: 10, borderBottom: '1px solid var(--border)' }}>
                        {recvFrom}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div
              style={{
                padding: '16px 24px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                textAlign: 'right',
              }}
            >
              <button
                type="button"
                className="nav-btn"
                style={{
                  minHeight: 44,
                  padding: '8px 24px',
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: 'var(--text)',
                }}
                onClick={() => setModalOpen(false)}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}
