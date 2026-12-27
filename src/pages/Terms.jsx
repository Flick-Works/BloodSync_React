import { Link } from 'react-router-dom';
import { Droplet } from 'lucide-react';
import Footer from '../components/Footer';

export default function Terms() {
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
            <Link to="/centers" className="lp-nav-link">
              Find centers
            </Link>
            <Link to="/login" className="lp-btn-primary">
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main className="lp-main" style={{ maxWidth: 820 }}>
        <article className="us-panel" style={{ padding: '32px 28px' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>
            Terms and Conditions
          </h1>
          <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: 24 }}>
            Last updated: December 2026
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, color: '#334155', lineHeight: 1.7, fontSize: '0.94rem' }}>
            <section>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>
                1. Purpose of the Platform
              </h2>
              <p>
                BloodSync is an open-source coordination tool designed to connect voluntary blood donors,
                hospitals, and blood banks. It does not provide medical advice, diagnosis, or clinical testing.
                Always verify blood compatibility and eligibility with qualified medical professionals.
              </p>
            </section>

            <section>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>
                2. Accuracy of Information
              </h2>
              <p>
                Users, hospitals, and blood banks are responsible for keeping their contact details, blood
                group information, and stock counts accurate. Demo entries shown in testing environments
                are for demonstration purposes only.
              </p>
            </section>

            <section>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>
                3. Account Security &amp; Acceptable Use
              </h2>
              <p>
                You agree not to submit false emergency requests, abuse the platform, attempt unauthorized
                access, or scrape private user data. Keep your account credentials secure and do not share
                them with others.
              </p>
            </section>

            <section>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>
                4. Privacy &amp; Data Protection
              </h2>
              <p>
                Authentication and data storage are powered by Supabase with Row Level Security (RLS)
                enabled so private donations, requests, and contact records remain restricted to authorized
                accounts.
              </p>
            </section>

            <section>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>
                5. Limitation of Liability
              </h2>
              <p>
                BloodSync is provided &ldquo;as is&rdquo; under the MIT License without warranties of any
                kind. The project author is not liable for delays, stock discrepancies, or medical outcomes
                arising from use of the platform.
              </p>
            </section>

            <section
              style={{
                marginTop: 8,
                padding: 16,
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
            >
              <h2 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>
                6. Contact
              </h2>
              <p>
                For questions, feedback, or issues regarding BloodSync, contact Vansh on Instagram:{' '}
                <a
                  href="https://instagram.com/vansh._.patel31"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}
                >
                  @vansh._.patel31
                </a>
              </p>
            </section>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
