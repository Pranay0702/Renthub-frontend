import React from 'react'
import { Link } from 'react-router-dom'
import { smallImage } from '@/api/axios'
import UnreadBadge from './UnreadBadge'
import { drawerLinks } from './links'

export default function MobileDrawer({ user, isActive, unreadMessages, onClose, onLogout }) {
  return (
    <>
      <div
        className="position-fixed top-0 start-0 w-100 h-100"
        style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)', zIndex: 1029 }}
        onClick={onClose}
      />
      <div
        className="position-fixed top-0 end-0 h-100 animate-fade-right"
        id="nav-mobile-drawer"
        style={{ width: 280, background: 'var(--bg-surface)', borderLeft: '1px solid var(--border-light)', zIndex: 1031, overflowY: 'auto', paddingTop: 65 }}
      >
        <div style={{ padding: '1.5rem' }}>
          {user ? (
            <>
              <div className="d-flex align-items-center gap-3 mb-4 p-3 rounded-xl" style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--r-lg)' }}>
                <span className="d-inline-flex align-items-center justify-content-center rounded-circle overflow-hidden"
                  style={{ width: 44, height: 44, background: 'var(--ink)', fontFamily: 'Outfit', fontWeight: 700, color: 'white', flexShrink: 0 }}>
                  {user.profileImage
                    ? <img {...smallImage(user.profileImage)} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : user.fullName?.charAt(0).toUpperCase()}
                </span>
                <div>
                  <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>{user.fullName}</div>
                  <span className="badge-rh badge-rh-primary" style={{ fontSize: '0.84rem' }}>{user.role}</span>
                </div>
              </div>

              <nav className="d-flex flex-column gap-1">
                {drawerLinks(user.role).map(link => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`d-flex align-items-center gap-3 px-3 py-2 rounded-3${isActive(link.to) ? ' text-primary fw-bold' : ''}`}
                    style={{ textDecoration: 'none', color: isActive(link.to) ? 'var(--primary)' : 'var(--text-sub)', background: isActive(link.to) ? 'var(--primary-light)' : 'transparent', borderRadius: 'var(--r-sm)', transition: 'var(--t-fast)', fontSize: '0.92rem', fontWeight: 500 }}
                  >
                    <i className={`bi ${link.icon}`} style={{ width: 18, textAlign: 'center', color: isActive(link.to) ? 'var(--primary)' : 'var(--text-muted)' }} />
                    {link.label}{link.to === '/messages' && <UnreadBadge count={unreadMessages} />}
                  </Link>
                ))}
              </nav>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                <button className="btn-rh btn-rh-danger-outline w-100 justify-content-center" onClick={onLogout}>
                  <i className="bi bi-box-arrow-right" />Sign Out
                </button>
              </div>
            </>
          ) : (
            <div className="d-flex flex-column gap-3">
              <Link to="/" className="rh-nav-link">Home</Link>
              <Link to="/search" className="rh-nav-link">Browse Properties</Link>
              <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
                <Link className="btn-rh btn-rh-outline w-100 justify-content-center mb-3" to="/login">Sign In</Link>
                <Link className="btn-rh btn-rh-primary w-100 justify-content-center" to="/register">Get Started Free</Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
