import React from 'react'
import { Link } from 'react-router-dom'
import { smallImage } from '@/api/axios'
import { menuLinks } from './links'

export default function UserMenu({ user, onLogout }) {
  return (
    <div className="dropdown">
      <button
        id="nav-user-dropdown"
        className="d-flex align-items-center gap-2 border rounded-pill px-3 py-2 dropdown-toggle"
        style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-light)', color: 'var(--text-main)', fontSize: '0.875rem', fontWeight: 600, fontFamily: 'Outfit', cursor: 'pointer' }}
        data-bs-toggle="dropdown" aria-expanded="false"
      >
        <span className="d-inline-flex align-items-center justify-content-center rounded-circle overflow-hidden"
          style={{ width: 28, height: 28, background: 'var(--ink)', fontSize: '0.8rem', fontWeight: 700, color: 'white', flexShrink: 0 }}>
          {user.profileImage
            ? <img {...smallImage(user.profileImage)} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : user.fullName?.charAt(0).toUpperCase()}
        </span>
        <span>{user.fullName?.split(' ')[0]}</span>
      </button>
      <ul className="dropdown-menu dropdown-menu-end mt-2" id="nav-user-menu">
        <li className="px-3 py-2 mb-1">
          <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>{user.fullName}</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{user.email}</div>
          <span className="badge-rh badge-rh-primary mt-1" style={{ fontSize: '0.84rem' }}>{user.role}</span>
        </li>
        <li><hr style={{ margin: '0.5rem 0', borderColor: 'var(--border-subtle)' }} /></li>
        <li><Link className="dropdown-item d-flex align-items-center gap-3" to="/profile" id="nav-profile"><i className="bi bi-person-circle" style={{ color: 'var(--primary)' }} />Profile & Settings</Link></li>
        {menuLinks(user.role).map(link => (
          <li key={link.to}><Link className="dropdown-item d-flex align-items-center gap-3" to={link.to}><i className={`bi ${link.icon}`} style={{ color: 'var(--primary)' }} />{link.label}</Link></li>
        ))}
        <li><hr style={{ margin: '0.5rem 0', borderColor: 'var(--border-subtle)' }} /></li>
        <li><button className="dropdown-item d-flex align-items-center gap-3 text-danger" onClick={onLogout} id="nav-logout"><i className="bi bi-box-arrow-right" />Sign Out</button></li>
      </ul>
    </div>
  )
}
