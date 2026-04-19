import React from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useState, useEffect } from 'react'
import api from '@/api/axios'

export default function Navbar() {
  const { user, logout, isLandlord, isStudent } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [showNavbar, setShowNavbar] = useState(true)
  const [lastScrollY, setLastScrollY] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      if (currentScrollY > 80 && currentScrollY > lastScrollY) {
        setShowNavbar(false)
      } else {
        setShowNavbar(true)
      }
      setLastScrollY(currentScrollY)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [lastScrollY])

  const handleLogout = () => { logout(); navigate('/') }
  
  const getLinkClass = (path) => {
    return location.pathname === path 
      ? 'rh-nav-link active' 
      : 'rh-nav-link'
  }

  const [unreadCount, setUnreadCount] = useState(0)

useEffect(() => {
  if (!user) return
  const fetchCount = () => {
    api.get('/notifications/unread-count')
      .then(res => setUnreadCount(res.data.data))
      .catch(() => {})
  }
  fetchCount()
  const interval = setInterval(fetchCount, 30000) 
  return () => clearInterval(interval)
}, [user])

  return (
    <nav className={`rh-navbar navbar navbar-expand-lg ${showNavbar ? '' : 'navbar-hidden'}`}>
      <div className="container">
        <Link className="rh-brand" to="/">
          <i className="bi bi-houses-fill me-2" style={{ color: 'var(--primary)' }} />
          RentHub
        </Link>

        <button
          className="navbar-toggler border-0" type="button" data-bs-toggle="collapse"
          data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation"
        >
          <i className="bi bi-grid-3x3-gap-fill fs-3" style={{ color: 'var(--secondary)' }} />
        </button>

        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav me-auto ms-lg-4 gap-2">
            <li className="nav-item">
              <Link className={getLinkClass('/')} to="/">
                <i className="bi bi-house-door me-1 d-lg-none"/> Home
              </Link>
            </li>
            <li className="nav-item">
              <Link className={getLinkClass('/search')} to="/search">
                <i className="bi bi-map-fill me-1" style={{ color: location.pathname === '/search' ? 'var(--primary)' : 'inherit' }}/> Map Search
              </Link>
            </li>
          </ul>

          <ul className="navbar-nav align-items-lg-center gap-2 mt-3 mt-lg-0">
            {!user ? (
              <>
                <li className="nav-item">
                  <Link className="btn-rh btn-rh-ghost w-100 px-4" to="/login">Sign In</Link>
                </li>
                <li className="nav-item">
                  <Link className="btn-rh btn-rh-primary w-100 px-4" style={{ borderRadius: 'var(--radius-pill)' }} to="/register">Join Now</Link>
                </li>
              </>
            ) : (
              <>
                {isStudent() && (
                  <>
                    <li className="nav-item">
                      <Link className={getLinkClass('/student/dashboard')} to="/student/dashboard">Dashboard</Link>
                    </li>
                    <li className="nav-item">
                      <Link className={getLinkClass('/student/bookings')} to="/student/bookings">Bookings</Link>
                    </li>
                    <li className="nav-item">
                      <Link className={getLinkClass('/messages')} to="/messages">Messages</Link>
                    </li>
                    <li className="nav-item">
                      <Link className={getLinkClass('/student/favorites')} to="/student/favorites">Saved</Link>
                    </li>
                  </>
                )}
                {isLandlord() && (
                  <>
                    <li className="nav-item">
                      <Link className={getLinkClass('/landlord/dashboard')} to="/landlord/dashboard">Dashboard</Link>
                    </li>
                    <li className="nav-item">
                      <Link className={getLinkClass('/landlord/bookings')} to="/landlord/bookings">Requests</Link>
                    </li>
                    <li className="nav-item">
                      <Link className={getLinkClass('/messages')} to="/messages">Messages</Link>
                    </li>
                  </>
                )}
                {user && (
                  <li className="nav-item">
                    <Link to="/notifications" className="btn position-relative p-2" style={{ color: 'var(--secondary)' }}>
                      <i className="bi bi-bell-fill fs-5" />
                      {unreadCount > 0 && (
                        <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.65rem' }}>
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </Link>
                  </li>
                )}
                <li className="nav-item dropdown ms-lg-3 mt-2 mt-lg-0">
                  <button
                    className="btn d-flex align-items-center gap-2 border rounded-pill px-3 py-2 w-100 shadow-none outline-none"
                    style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--secondary)', background: 'var(--bg-main)', borderColor: 'var(--border-light)' }}
                    data-bs-toggle="dropdown" aria-expanded="false"
                  >
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded-circle text-white shadow-sm"
                      style={{ width: 32, height: 32, background: 'linear-gradient(135deg, var(--primary), var(--accent))', fontSize: '0.85rem', fontWeight: 700 }}
                    >
                      {user.fullName?.charAt(0).toUpperCase()}
                    </span>
                    {user.fullName?.split(' ')[0]}
                    <i className="bi bi-chevron-down ms-1 text-muted" style={{ fontSize: '0.7rem' }} />
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0 mt-3 animate-fade-up" style={{ borderRadius: 'var(--radius-xl)', minWidth: 260, padding: '1rem', background: 'var(--bg-surface)' }}>
                    <li className="px-3 py-2 mb-2">
                      <div className="fw-bolder text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.2rem' }}>
                        {user.fullName}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.9rem' }}>{user.email}</div>
                      <div className="mt-2">
                        <span className="badge" style={{ background: 'var(--primary-light)', color: 'var(--primary)', fontSize: '0.75rem', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-pill)', letterSpacing: '0.5px' }}>
                          {user.role} ACCOUNT
                        </span>
                      </div>
                    </li>
                    <li><hr className="dropdown-divider my-2 border-light" /></li>
                    <li>
                      <Link className="dropdown-item d-flex align-items-center gap-3 px-3 py-3 rounded-3 profile-link" to="/profile">
                        <i className="bi bi-person-circle fs-5" style={{ color: 'var(--primary)' }}/>
                        <span className="fw-bold" style={{ color: 'var(--text-main)' }}>Profile & Settings</span>
                      </Link>
                    </li>
                    <li>
                      <button className="dropdown-item d-flex align-items-center gap-3 px-3 py-3 rounded-3 text-danger" onClick={handleLogout}>
                        <i className="bi bi-box-arrow-right fs-5" />
                        <span className="fw-bold">Sign Out</span>
                      </button>
                    </li>
                  </ul>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  )
}
