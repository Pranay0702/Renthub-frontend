import Logo from '@/shared/components/Logo'
import React from 'react'
import { Link } from 'react-router-dom'

const FOOTER_LINKS = {
  'Discover': [
    { label: 'Browse Properties', to: '/search' },
    { label: 'Map Search', to: '/search' },
    { label: 'Featured Listings', to: '/search' },
  ],
  'For Students': [
    { label: 'Find a Room', to: '/search?type=ROOM' },
    { label: 'Find a Flat', to: '/search?type=FLAT' },
    { label: 'Hostel Search', to: '/search?type=HOSTEL' },
    { label: 'Roommate Finder', to: '/student/roommates' },
  ],
  'For Landlords': [
    { label: 'List Your Property', to: '/register' },
    { label: 'Landlord Dashboard', to: '/landlord/dashboard' },
    { label: 'Verification Process', to: '/profile' },
  ],
  'Account': [
    { label: 'Sign In', to: '/login' },
    { label: 'Create Account', to: '/register' },
    { label: 'My Profile', to: '/profile' },
  ],
}

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="rh-footer">
      <div className="container">
        <div className="row gx-4 gy-5 mb-5">
          {/* Brand col */}
          <div className="col-lg-4">
            <Link to="/" className="rh-footer-brand d-inline-flex align-items-center gap-2 mb-3" id="footer-brand">
              <span style={{ color: 'var(--primary)' }}><Logo height={34} /></span>
            </Link>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.7, maxWidth: 300, marginBottom: '1.5rem' }}>
              Student housing in Nepal. Search on the map, take a 360° tour, book online and pay your rent in one place.
            </p>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([heading, links]) => (
            <div className="col-6 col-md-4 col-lg-2" key={heading}>
              <h6 style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '1rem' }}>
                {heading}
              </h6>
              <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {links.map(l => (
                  <li key={l.label}>
                    <Link
                      to={l.to}
                      id={`footer-link-${l.label.toLowerCase().replace(/\s+/g, '-')}`}
                      style={{ color: 'var(--text-muted)', fontSize: '0.875rem', transition: 'color var(--t-fast)' }}
                      onMouseOver={e => e.target.style.color = 'var(--primary)'}
                      onMouseOut={e => e.target.style.color = 'var(--text-muted)'}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.75rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0 }}>
            © {year} RentHub. Final Year Project — CS6P05NI Development.
          </p>
          <div className="d-flex align-items-center gap-2" style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
            <span>Built with</span>
            <i className="bi bi-heart-fill" style={{ color: 'var(--danger)', fontSize: '0.75rem' }} />
            <span>in Nepal</span>
            <span style={{ margin: '0 0.5rem', color: 'var(--border-medium)' }}>·</span>
            <span>React + Spring Boot + PostgreSQL</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
