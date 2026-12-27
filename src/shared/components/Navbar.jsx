import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { getUnreadMessageCount } from '@/services/messageService'
import { getUnreadNotificationCount } from '@/services/notificationService'
import Logo from '@/shared/components/Logo'
import MobileDrawer from './navbar/MobileDrawer'
import NotificationBell from './navbar/NotificationBell'
import UnreadBadge from './navbar/UnreadBadge'
import UserMenu from './navbar/UserMenu'
import { barLinks } from './navbar/links'

export default function Navbar() {
  const { user, logout, isStudent } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [scrolled, setScrolled]           = useState(false)
  const [showNavbar, setShowNavbar]       = useState(true)
  const [lastScrollY, setLastScrollY]     = useState(0)
  const [unreadCount, setUnreadCount]     = useState(0)
  const [unreadMessages, setUnreadMessages] = useState(0)
  // The drawer belongs to the page it was opened on, so moving to another page closes it
  const [mobileOpenAt, setMobileOpenAt]   = useState(null)
  const mobileOpen = mobileOpenAt === location.pathname
  const setMobileOpen = (open) => setMobileOpenAt(open ? location.pathname : null)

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

  // Notification count polling
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    const refresh = () => {
      getUnreadNotificationCount().then(setUnreadCount).catch(() => {})
      getUnreadMessageCount().then(setUnreadMessages).catch(() => {})
    }
    refresh()
    const id = setInterval(() => { if (!document.hidden) refresh() }, 30000)
    return () => clearInterval(id)
  }, [userId, location.pathname])

  const handleLogout = () => { logout(); navigate('/login') }

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/')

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
            <Logo height={30} />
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
                {barLinks(user.role).map(link => (
                  <Link key={link.to} className={navLinkClass(link.to)} to={link.to}>
                    {link.label}{link.to === '/messages' && <UnreadBadge count={unreadMessages} />}
                  </Link>
                ))}
                <NotificationBell role={user.role} unreadCount={unreadCount} onRead={() => setUnreadCount(c => Math.max(0, c - 1))} />
                <UserMenu user={user} onLogout={handleLogout} />
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            className="d-flex d-lg-none align-items-center justify-content-center border-0 rounded-circle"
            id="nav-mobile-toggle"
            style={{ width: 40, height: 40, background: 'var(--bg-elevated)', color: 'var(--text-main)', cursor: 'pointer' }}
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Menu"
          >
            <i className={`bi bi-${mobileOpen ? 'x-lg' : 'list'}`} style={{ fontSize: '1.2rem' }} />
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <MobileDrawer user={user} isActive={isActive} unreadMessages={unreadMessages}
          onClose={() => setMobileOpen(false)} onLogout={handleLogout} />
      )}
    </>
  )
}
