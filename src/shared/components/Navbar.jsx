import React, { useRef, useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import api, { getFullImageUrl } from '@/api/axios'

export default function Navbar() {
  const { user, logout, isLandlord, isStudent, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [scrolled, setScrolled]           = useState(false)
  const [showNavbar, setShowNavbar]       = useState(true)
  const [lastScrollY, setLastScrollY]     = useState(0)
  const [showNotifPopup, setShowNotifPopup] = useState(false)
  const [notifList, setNotifList]         = useState([])
  const [unreadCount, setUnreadCount]     = useState(0)
  const [mobileOpen, setMobileOpen]       = useState(false)
  const notifRef = useRef(null)

  // Scroll hide / show + scrolled class
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 20)
      if (y > 80 && y > lastScrollY) setShowNavbar(false)
      else setShowNavbar(true)
      setLastScrollY(y)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [lastScrollY])

  // Close mobile on route change
  useEffect(() => { setMobileOpen(false) }, [location.pathname])

  // Notification count polling
  useEffect(() => {
    if (!user) return
    const fetch = () => api.get('/notifications/unread-count').then(r => setUnreadCount(r.data.data)).catch(() => {})
    fetch()
    const id = setInterval(fetch, 30000)
    return () => clearInterval(id)
  }, [user])

  // Load notif list when popup opens
  useEffect(() => {
    if (!showNotifPopup || !user) return
    api.get('/notifications').then(r => setNotifList(r.data.data || [])).catch(() => {})
  }, [showNotifPopup, user])

  // Close notif popup on outside click
  useEffect(() => {
    const h = e => { if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifPopup(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const handleLogout = () => { logout(); navigate('/') }

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/')

  const iconMap = {
    BOOKING_REQUEST:   { icon: 'bi-calendar-check', color: 'var(--primary)' },
    BOOKING_APPROVED:  { icon: 'bi-check-circle-fill', color: 'var(--success)' },
    BOOKING_REJECTED:  { icon: 'bi-x-circle-fill', color: 'var(--danger)' },
    BOOKING_CANCELLED: { icon: 'bi-dash-circle-fill', color: 'var(--amber)' },
    NEW_MESSAGE:       { icon: 'bi-chat-dots-fill', color: 'var(--accent)' },
    VERIFICATION_APPROVED: { icon: 'bi-patch-check-fill', color: 'var(--success)' },
    VERIFICATION_REJECTED: { icon: 'bi-x-octagon-fill', color: 'var(--danger)' },
    VERIFICATION_REQUEST:  { icon: 'bi-patch-check-fill', color: 'var(--primary)' },
    TENANCY_NOTICE:    { icon: 'bi-file-earmark-text-fill', color: 'var(--amber)' },
    TENANCY_ENDED:     { icon: 'bi-door-open-fill', color: 'var(--text-muted)' },
  }

  const getNotifRoute = (type) => {
    if (!type) return '/notifications'
    if (type.startsWith('BOOKING')) return user?.role === 'LANDLORD' ? '/landlord/bookings' : '/student/bookings'
    if (type === 'NEW_MESSAGE') return '/messages'
    if (type.startsWith('VERIFICATION')) return user?.role === 'ADMIN' ? '/admin/dashboard' : '/profile'
    if (type.startsWith('TENANCY')) return user?.role === 'LANDLORD' ? '/landlord/bookings' : '/student/bookings'
    return '/notifications'
  }

  const showBrowseNav = !user || isStudent()

  const navLinkClass = (path) =>
    `rh-nav-link${isActive(path) ? ' active' : ''}`

  return (
    <>
      <nav
        className={`rh-navbar${showNavbar ? '' : ' navbar-hidden'}${scrolled ? ' scrolled' : ''}`}
        style={{ height: 65 }}
      >
        <div className="container d-flex align-items-center justify-content-between" style={{ height: '100%' }}>

          {/* Brand */}
          <Link
            className="rh-brand"
            to={user?.role === 'LANDLORD' ? '/landlord/dashboard' : user?.role === 'ADMIN' ? '/admin/dashboard' : '/'}
            id="nav-brand"
          >
            <i className="bi bi-houses-fill" style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' }} />
            RentHub
          </Link>

          {/* Desktop nav links — Home/Browse for guests & students only */}
          {showBrowseNav && (
            <ul className="navbar-nav flex-row gap-1 d-none d-lg-flex align-items-center">
              <li className="nav-item">
                <Link className={navLinkClass('/')} to="/" id="nav-home" onClick={e => { if (location.pathname === '/') e.preventDefault() }}>
                  Home
                </Link>
              </li>
              <li className="nav-item">
                <Link className={navLinkClass('/search')} to="/search" id="nav-search">
                  <i className="bi bi-map me-1 opacity-75" />Browse
                </Link>
              </li>
            </ul>
          )}

          {/* Right side */}
          <div className="d-none d-lg-flex align-items-center gap-2">
            {!user ? (
              <>
                <Link className="btn-rh btn-rh-ghost px-4" to="/login" id="nav-signin">Sign In</Link>
                <Link className="btn-rh btn-rh-primary px-4" to="/register" id="nav-join">Get Started</Link>
              </>
            ) : (
              <>
                {/* Role links */}
                {isStudent() && (
                  <>
                    <Link className={navLinkClass('/student/dashboard')} to="/student/dashboard" id="nav-dashboard">Dashboard</Link>
                    <Link className={navLinkClass('/student/bookings')} to="/student/bookings" id="nav-bookings">Bookings</Link>
                    <Link className={navLinkClass('/messages')} to="/messages" id="nav-messages">Messages</Link>
                    <Link className={navLinkClass('/student/favorites')} to="/student/favorites" id="nav-saved">Saved</Link>
                  </>
                )}
                {isLandlord() && (
                  <>
                    <Link className={navLinkClass('/landlord/dashboard')} to="/landlord/dashboard" id="nav-dashboard">Dashboard</Link>
                    <Link className={navLinkClass('/landlord/bookings')} to="/landlord/bookings" id="nav-requests">Requests</Link>
                    <Link className={navLinkClass('/messages')} to="/messages" id="nav-messages">Messages</Link>
                  </>
                )}
                {isAdmin() && (
                  <Link className={navLinkClass('/admin/dashboard')} to="/admin/dashboard" id="nav-admin">Admin Panel</Link>
                )}

                {/* Notification bell */}
                <div className="position-relative" ref={notifRef}>
                  <button
                    id="nav-notifications"
                    className="position-relative d-flex align-items-center justify-content-center border-0 rounded-circle"
                    style={{ width: 40, height: 40, background: 'var(--bg-elevated)', color: 'var(--text-sub)', cursor: 'pointer', flexShrink: 0, transition: 'var(--t-fast)' }}
                    onClick={() => setShowNotifPopup(p => !p)}
                    aria-label="Notifications"
                    onMouseOver={e => e.currentTarget.style.color = 'var(--text-main)'}
                    onMouseOut={e => e.currentTarget.style.color = 'var(--text-sub)'}
                  >
                    <i className="bi bi-bell-fill" style={{ fontSize: '1rem' }} />
                    {unreadCount > 0 && (
                      <>
                        <span className="position-absolute" style={{ top: 8, right: 8, width: 8, height: 8, background: 'var(--danger)', borderRadius: '50%', border: '1.5px solid var(--bg-base)' }} />
                        <span className="position-absolute" style={{ top: 8, right: 8, width: 8, height: 8, background: 'var(--danger)', borderRadius: '50%', opacity: 0.6, animation: 'ping 1.2s infinite' }} />
                      </>
                    )}
                  </button>

                  {/* Notif popup */}
                  {showNotifPopup && (
                    <div className="position-absolute end-0 animate-fade-up" style={{ top: '52px', width: 360, background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: 'var(--r-xl)', boxShadow: 'var(--shadow-xl)', zIndex: 1050, overflow: 'hidden' }}>
                      <div className="d-flex justify-content-between align-items-center px-4 py-3" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <span style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                          Notifications
                          {unreadCount > 0 && <span className="badge-rh badge-rh-danger ms-2" style={{ padding: '2px 8px', fontSize: '0.7rem' }}>{unreadCount}</span>}
                        </span>
                        <button className="btn-rh btn-rh-ghost" style={{ padding: '0.2rem 0.6rem', fontSize: '0.78rem' }} onClick={() => { setShowNotifPopup(false); navigate('/notifications') }}>View all</button>
                      </div>
                      <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                        {notifList.length === 0 ? (
                          <div className="text-center py-5" style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                            <i className="bi bi-bell-slash d-block mb-2" style={{ fontSize: '2rem', opacity: 0.4 }} />
                            No notifications yet
                          </div>
                        ) : notifList.slice(0, 5).map(n => {
                          const ic = iconMap[n.type] || { icon: 'bi-bell-fill', color: 'var(--primary)' }
                          return (
                            <div
                              key={n.id}
                              className={`notif-item${n.read ? '' : ' unread'}`}
                              onClick={() => { setShowNotifPopup(false); navigate(getNotifRoute(n.type)) }}
                              style={{ padding: '0.85rem 1.25rem' }}
                            >
                              <div className="notif-icon" style={{ background: ic.color + '22', color: ic.color, width: 36, height: 36, fontSize: '0.9rem' }}>
                                <i className={`bi ${ic.icon}`} />
                              </div>
                              <div style={{ flex: 1, overflow: 'hidden' }}>
                                <div style={{ fontSize: '0.83rem', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.title}</div>
                                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.message}</div>
                              </div>
                              {!n.read && <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: 4 }} />}
                            </div>
                          )
                        })}
                      </div>
                      <div style={{ padding: '0.75rem 1.25rem', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                        <button className="btn-rh btn-rh-primary w-100" style={{ fontSize: '0.85rem', padding: '0.55rem' }} onClick={() => { setShowNotifPopup(false); navigate('/notifications') }}>
                          <i className="bi bi-bell me-2" />All Notifications
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* User dropdown */}
                <div className="dropdown">
                  <button
                    id="nav-user-dropdown"
                    className="d-flex align-items-center gap-2 border rounded-pill px-3 py-2 dropdown-toggle"
                    style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-light)', color: 'var(--text-main)', fontSize: '0.875rem', fontWeight: 600, fontFamily: 'Outfit', cursor: 'pointer' }}
                    data-bs-toggle="dropdown" aria-expanded="false"
                  >
                    <span className="d-inline-flex align-items-center justify-content-center rounded-circle overflow-hidden"
                      style={{ width: 28, height: 28, background: 'linear-gradient(135deg, var(--primary), var(--accent))', fontSize: '0.8rem', fontWeight: 700, color: 'white', flexShrink: 0 }}>
                      {user.profileImage
                        ? <img src={getFullImageUrl(user.profileImage)} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : user.fullName?.charAt(0).toUpperCase()}
                    </span>
                    <span>{user.fullName?.split(' ')[0]}</span>
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end mt-2" id="nav-user-menu">
                    <li className="px-3 py-2 mb-1">
                      <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>{user.fullName}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{user.email}</div>
                      <span className="badge-rh badge-rh-primary mt-1" style={{ fontSize: '0.68rem' }}>{user.role}</span>
                    </li>
                    <li><hr style={{ margin: '0.5rem 0', borderColor: 'var(--border-subtle)' }} /></li>
                    <li><Link className="dropdown-item d-flex align-items-center gap-3" to="/profile" id="nav-profile"><i className="bi bi-person-circle" style={{ color: 'var(--primary)' }} />Profile & Settings</Link></li>
                    {isStudent() && <li><Link className="dropdown-item d-flex align-items-center gap-3" to="/student/roommates" id="nav-roommates"><i className="bi bi-people-fill" style={{ color: 'var(--accent)' }} />Roommate Finder</Link></li>}
                    {isStudent() && <li><Link className="dropdown-item d-flex align-items-center gap-3" to="/student/payments" id="nav-payments"><i className="bi bi-credit-card-fill" style={{ color: 'var(--amber)' }} />Payments</Link></li>}
                    {isLandlord() && <li><Link className="dropdown-item d-flex align-items-center gap-3" to="/landlord/properties/new" id="nav-addproperty"><i className="bi bi-plus-circle-fill" style={{ color: 'var(--success)' }} />Add Property</Link></li>}
                    <li><hr style={{ margin: '0.5rem 0', borderColor: 'var(--border-subtle)' }} /></li>
                    <li><button className="dropdown-item d-flex align-items-center gap-3 text-danger" onClick={handleLogout} id="nav-logout"><i className="bi bi-box-arrow-right" />Sign Out</button></li>
                  </ul>
                </div>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            className="d-flex d-lg-none align-items-center justify-content-center border-0 rounded-circle"
            id="nav-mobile-toggle"
            style={{ width: 40, height: 40, background: 'var(--bg-elevated)', color: 'var(--text-main)', cursor: 'pointer' }}
            onClick={() => setMobileOpen(p => !p)}
            aria-label="Menu"
          >
            <i className={`bi bi-${mobileOpen ? 'x-lg' : 'list'}`} style={{ fontSize: '1.2rem' }} />
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <>
          <div
            className="position-fixed top-0 start-0 w-100 h-100"
            style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)', zIndex: 1029 }}
            onClick={() => setMobileOpen(false)}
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
                      style={{ width: 44, height: 44, background: 'linear-gradient(135deg, var(--primary), var(--accent))', fontFamily: 'Outfit', fontWeight: 700, color: 'white', flexShrink: 0 }}>
                      {user.profileImage
                        ? <img src={getFullImageUrl(user.profileImage)} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : user.fullName?.charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>{user.fullName}</div>
                      <span className="badge-rh badge-rh-primary" style={{ fontSize: '0.65rem' }}>{user.role}</span>
                    </div>
                  </div>

                  <nav className="d-flex flex-column gap-1">
                    {[
                      ...(showBrowseNav ? [
                        { to: '/', label: 'Home', icon: 'bi-house-fill' },
                        { to: '/search', label: 'Browse Properties', icon: 'bi-map-fill' },
                      ] : []),
                      ...(isStudent() ? [
                        { to: '/student/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
                        { to: '/student/bookings', label: 'My Bookings', icon: 'bi-calendar-check' },
                        { to: '/messages', label: 'Messages', icon: 'bi-chat-dots-fill' },
                        { to: '/student/favorites', label: 'Saved Places', icon: 'bi-heart-fill' },
                        { to: '/student/roommates', label: 'Roommate Finder', icon: 'bi-people-fill' },
                        { to: '/student/payments', label: 'Payments', icon: 'bi-credit-card' },
                      ] : []),
                      ...(isLandlord() ? [
                        { to: '/landlord/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
                        { to: '/landlord/bookings', label: 'Booking Requests', icon: 'bi-calendar-check' },
                        { to: '/messages', label: 'Messages', icon: 'bi-chat-dots-fill' },
                        { to: '/landlord/properties/new', label: 'Add Property', icon: 'bi-plus-circle-fill' },
                      ] : []),
                      ...(isAdmin() ? [
                        { to: '/admin/dashboard', label: 'Admin Panel', icon: 'bi-shield-fill' },
                      ] : []),
                      { to: '/profile', label: 'Profile & Settings', icon: 'bi-person-circle' },
                    ].map(link => (
                      <Link
                        key={link.to}
                        to={link.to}
                        className={`d-flex align-items-center gap-3 px-3 py-2 rounded-3${isActive(link.to) ? ' text-primary fw-bold' : ''}`}
                        style={{ textDecoration: 'none', color: isActive(link.to) ? 'var(--primary)' : 'var(--text-sub)', background: isActive(link.to) ? 'var(--primary-light)' : 'transparent', borderRadius: 'var(--r-sm)', transition: 'var(--t-fast)', fontSize: '0.92rem', fontWeight: 500 }}
                      >
                        <i className={`bi ${link.icon}`} style={{ width: 18, textAlign: 'center', color: isActive(link.to) ? 'var(--primary)' : 'var(--text-muted)' }} />
                        {link.label}
                      </Link>
                    ))}
                  </nav>

                  <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                    <button className="btn-rh btn-rh-danger-outline w-100 justify-content-center" onClick={handleLogout}>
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
      )}
    </>
  )
}
