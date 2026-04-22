import React, { useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useState, useEffect } from 'react'
import api, { getFullImageUrl } from '@/api/axios'

export default function Navbar() {
  const { user, logout, isLandlord, isStudent } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [showNavbar, setShowNavbar] = useState(true)
  const [lastScrollY, setLastScrollY] = useState(0)
  const [showNotifPopup, setShowNotifPopup] = useState(false)
  const [notifList, setNotifList] = useState([])
  const notifRef = useRef(null)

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

  // Fetch full list when popup opens
  useEffect(() => {
    if (!showNotifPopup || !user) return
    api.get('/notifications')
      .then(res => setNotifList(res.data.data || []))
      .catch(() => {})
  }, [showNotifPopup, user])

  // Close popup on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifPopup(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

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
                  <li className="nav-item position-relative" ref={notifRef}>
                    <button
                      className="btn position-relative p-2"
                      style={{ color: 'var(--secondary)' }}
                      onClick={() => setShowNotifPopup(p => !p)}
                      aria-label="Notifications"
                    >
                      <i className="bi bi-bell-fill fs-5" />
                      {unreadCount > 0 && (
                        <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.65rem' }}>
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </button>

                    {showNotifPopup && (
                      <div className="position-absolute end-0 mt-2 shadow-lg animate-fade-up" style={{ width: 360, background: 'var(--bg-surface)', borderRadius: 'var(--radius-xl)', border: '1px solid var(--border-light)', zIndex: 1050 }}>
                        {/* Header */}
                        <div className="d-flex justify-content-between align-items-center px-4 py-3 border-bottom" style={{ borderColor: 'var(--border-light)' }}>
                          <span className="fw-bolder" style={{ fontFamily: 'Outfit', fontSize: '1rem', color: 'var(--secondary)' }}>
                            Notifications {unreadCount > 0 && <span className="badge rounded-pill bg-danger ms-1" style={{ fontSize: '0.65rem' }}>{unreadCount}</span>}
                          </span>
                          <button className="btn btn-link p-0 text-muted" style={{ fontSize: '0.8rem', textDecoration: 'none' }} onClick={() => { setShowNotifPopup(false); navigate('/notifications') }}>
                            View all
                          </button>
                        </div>

                        {/* Notification list */}
                        <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                          {notifList.length === 0 ? (
                            <div className="text-center py-4 text-muted" style={{ fontSize: '0.9rem' }}>
                              <i className="bi bi-bell-slash d-block mb-2 fs-3 opacity-50" />
                              No notifications yet
                            </div>
                          ) : notifList.slice(0, 5).map(n => {
                            const getRoute = (type) => {
                              if (!type) return '/notifications'
                              if (type.startsWith('BOOKING')) return user?.role === 'LANDLORD' ? '/landlord/bookings' : '/student/bookings'
                              if (type === 'NEW_MESSAGE') return '/messages'
                              return '/notifications'
                            }
                            const iconMap = {
                              BOOKING_REQUEST: { icon: 'bi-calendar-check', color: '#4f46e5' },
                              BOOKING_APPROVED: { icon: 'bi-check-circle-fill', color: '#059669' },
                              BOOKING_REJECTED: { icon: 'bi-x-circle-fill', color: '#dc2626' },
                              BOOKING_CANCELLED: { icon: 'bi-dash-circle-fill', color: '#d97706' },
                              NEW_MESSAGE: { icon: 'bi-chat-dots-fill', color: 'var(--primary)' },
                            }
                            const ic = iconMap[n.type] || { icon: 'bi-bell-fill', color: 'var(--primary)' }
                            return (
                              <button
                                key={n.id}
                                className="w-100 text-start border-0 d-flex align-items-start gap-3 px-4 py-3 border-bottom"
                                style={{ background: n.read ? 'transparent' : 'var(--primary-light)', borderColor: 'var(--border-light)', cursor: 'pointer', transition: 'background 0.15s' }}
                                onClick={() => { setShowNotifPopup(false); navigate(getRoute(n.type)) }}
                                onMouseOver={e => !n.read || (e.currentTarget.style.background = '#f1f5f9')}
                                onMouseOut={e => e.currentTarget.style.background = n.read ? 'transparent' : 'var(--primary-light)'}
                              >
                                <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 36, height: 36, background: ic.color + '22', color: ic.color }}>
                                  <i className={`bi ${ic.icon}`} style={{ fontSize: '0.95rem' }} />
                                </div>
                                <div className="flex-grow-1" style={{ overflow: 'hidden' }}>
                                  <div className={`fw-bold text-truncate`} style={{ fontSize: '0.85rem', color: n.read ? 'var(--text-muted)' : 'var(--secondary)' }}>{n.title}</div>
                                  <div className="text-muted text-truncate" style={{ fontSize: '0.78rem' }}>{n.message}</div>
                                </div>
                                {!n.read && <span className="bg-primary rounded-circle flex-shrink-0 mt-1" style={{ width: 8, height: 8 }} />}
                              </button>
                            )
                          })}
                        </div>

                        {/* Footer */}
                        <div className="px-4 py-3 border-top text-center" style={{ borderColor: 'var(--border-light)' }}>
                          <button className="btn btn-sm btn-primary rounded-pill px-4 fw-bold" onClick={() => { setShowNotifPopup(false); navigate('/notifications') }}>
                            <i className="bi bi-bell me-2" />View All Notifications
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                )}
                <li className="nav-item dropdown ms-lg-3 mt-2 mt-lg-0">
                  <button
                    className="btn d-flex align-items-center gap-2 border rounded-pill px-3 py-2 w-100 shadow-none outline-none"
                    style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--secondary)', background: 'var(--bg-main)', borderColor: 'var(--border-light)' }}
                    data-bs-toggle="dropdown" aria-expanded="false"
                  >
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded-circle text-white shadow-sm overflow-hidden"
                      style={{ width: 32, height: 32, background: 'linear-gradient(135deg, var(--primary), var(--accent))', fontSize: '0.85rem', fontWeight: 700 }}
                    >
                      {user.profileImage ? (
                        <img src={getFullImageUrl(user.profileImage)} alt="Avatar" className="w-100 h-100 object-fit-cover" />
                      ) : (
                        user.fullName?.charAt(0).toUpperCase()
                      )}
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
