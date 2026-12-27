import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { getMyBookings } from '@/services/bookingService'
import { getUnreadMessageCount } from '@/services/messageService'
import { getFavorites } from '@/services/favoriteService'
import { getStudentAnalytics } from '@/services/analyticsService'
import { getRecommendations } from '@/services/propertyService'
import { getNotifications } from '@/services/notificationService'
import { notificationRoute, notificationStyle } from '@/shared/utils/notifications'
import { greeting, timeAgo } from '@/shared/utils/dates'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { mapFavorite } from '@/shared/utils/favorites'
import { bookingStatus, isActiveBooking } from '@/shared/utils/bookingStatus'
import PropertyCard from '@/modules/property/components/PropertyCard'
import PropertyCardSkeleton from '@/shared/components/PropertyCardSkeleton'

const QUICK_ACTIONS = [
  { to: '/search', icon: 'bi-map-fill', label: 'Browse Map', sub: 'Find your next home', color: 'var(--primary)', bg: 'var(--primary-light)', id: 'qa-map' },
  { to: '/student/favorites', icon: 'bi-heart-fill', label: 'Saved Places', sub: 'Your shortlist', color: 'var(--danger)', bg: 'var(--danger-light)', id: 'qa-fav' },
  { to: '/messages', icon: 'bi-chat-dots-fill', label: 'Messages', sub: 'Chat with landlords', color: 'var(--accent)', bg: 'var(--accent-light)', id: 'qa-msg' },
  { to: '/student/roommates', icon: 'bi-people-fill', label: 'Roommates', sub: 'Find co-tenants', color: 'var(--success)', bg: 'var(--success-light)', id: 'qa-room' },
  { to: '/student/payments', icon: 'bi-credit-card-fill', label: 'Payments', sub: 'History & receipts', color: 'var(--amber)', bg: 'var(--amber-light)', id: 'qa-pay' },
  { to: '/profile', icon: 'bi-person-circle', label: 'My Profile', sub: 'Settings & docs', color: 'var(--primary)', bg: 'var(--primary-light)', id: 'qa-prof' },
]

export default function StudentDashboard() {
  const { user }   = useAuth()
  const navigate   = useNavigate()
  const [bookings, setBookings]         = useState([])
  const [favorites, setFavorites]       = useState([])
  const [recommended, setRecommended]   = useState([])
  const [analytics, setAnalytics]       = useState(null)
  const [unread, setUnread]             = useState(0)
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading]           = useState(true)

  useEffect(() => {
    // Each part loads on its own, so one failing request does not empty the dashboard
    Promise.allSettled([
      getMyBookings().then(setBookings),
      getUnreadMessageCount().then(setUnread),
      getFavorites().then(list => setFavorites(list.map(mapFavorite).filter(Boolean))),
      getStudentAnalytics().then(setAnalytics),
      getRecommendations().then(setRecommended),
      getNotifications().then(setNotifications),
    ])
      .finally(() => setLoading(false))
  }, [])

  const pending   = analytics?.pendingBookings ?? bookings.filter(b => b.status === 'PENDING').length
  const approved  = analytics?.confirmedBookings ?? bookings.filter(b => isActiveBooking(b.status)).length
  const savedCount = analytics?.savedProperties ?? favorites.length

  const chartData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const today = new Date()
    const dataMap = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i)
      dataMap.push({ name: days[d.getDay()], applications: 0, saves: 0, rawDate: d.toDateString() })
    }
    favorites.forEach(f => {
      const fd = new Date(f.createdAt || today.getTime()).toDateString()
      const match = dataMap.find(d => d.rawDate === fd); if (match) match.saves += 1
    })
    bookings.forEach(b => {
      const bd = new Date(b.createdAt || today.getTime()).toDateString()
      const match = dataMap.find(d => d.rawDate === bd); if (match) match.applications += 1
    })
    return dataMap
  }, [favorites, bookings])

  if (loading) return (
    <div className="spinner-overlay">
      <div className="spinner-rh" />
    </div>
  )

  return (
    <div style={{ background: 'var(--bg-main)', minHeight: 'calc(100vh - 65px)', padding: '0 0 3rem' }}>
      {/* ── HEADER BAND ── */}
      <div style={{ background: 'linear-gradient(135deg, var(--primary-dark), #0d1b3e)', padding: '2.5rem 0', marginBottom: '2rem', borderBottom: '1px solid rgba(99,102,241,0.2)' }}>
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div style={{ fontFamily: 'Outfit', fontSize: '0.78rem', fontWeight: 700, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '0.5rem' }}>
                Student Dashboard
              </div>
              <h1 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', color: 'white', margin: 0, letterSpacing: '-0.5px' }}>
                {greeting()}, {user?.fullName?.split(' ')[0] || 'Student'}
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.55)', marginTop: '0.5rem', fontSize: '0.95rem', margin: '0.5rem 0 0' }}>
                {pending > 0 ? `${pending} pending application${pending !== 1 ? 's' : ''} awaiting response` : 'No pending applications right now'}
                {unread > 0 && ` · ${unread} unread message${unread !== 1 ? 's' : ''}`}
              </p>
            </div>
            <Link to="/search" className="btn-rh btn-rh-accent d-none d-sm-inline-flex" id="dash-browse-btn">
              <i className="bi bi-search me-2" />Browse Properties
            </Link>
          </div>
        </div>
      </div>

      <div className="container">
        {/* ── KPI CARDS ── */}
        <div className="row g-4 mb-5">
          {[
            { label: 'Total Applications', value: bookings.length, icon: 'bi-file-earmark-text-fill', variant: 'primary', id: 'kpi-apps' },
            { label: 'Pending Review',     value: pending,         icon: 'bi-hourglass-split',       variant: 'warning', id: 'kpi-pending' },
            { label: 'Confirmed Leases',   value: approved,        icon: 'bi-check-circle-fill',     variant: 'success', id: 'kpi-confirmed' },
            { label: 'Saved Properties',   value: savedCount,      icon: 'bi-heart-fill',            variant: 'accent',  id: 'kpi-saved' },
          ].map(s => (
            <div className="col-6 col-lg-3" key={s.label}>
              <div className={`stat-card stat-card-${s.variant}`} id={s.id}>
                <div className="stat-icon"><i className={`bi ${s.icon}`} /></div>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── CHART + QUICK ACTIONS ── */}
        <div className="row g-4 mb-5">
          <div className="col-12 col-xl-8">
            <div className="chart-container" id="dash-activity-chart">
              <div className="d-flex justify-content-between align-items-start mb-4">
                <div>
                  <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem' }}>Weekly Activity</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>Applications and saved properties in the last 7 days</p>
                </div>
                <div className="d-flex gap-4">
                  {[{ color: 'var(--primary)', label: 'Applications' }, { color: 'var(--danger)', label: 'Saves' }].map(l => (
                    <div key={l.label} className="d-flex align-items-center gap-2">
                      <span style={{ width: 10, height: 10, borderRadius: '50%', background: l.color, display: 'inline-block', flexShrink: 0 }} />
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{l.label}</span>
                    </div>
                  ))}
                </div>
              </div>
              {chartData.every(d => d.applications === 0 && d.saves === 0) ? (
                <div className="d-flex flex-column align-items-center justify-content-center py-5" style={{ color: 'var(--text-muted)' }}>
                  <i className="bi bi-graph-up d-block mb-3" style={{ fontSize: '2.5rem', opacity: 0.3 }} />
                  <p style={{ fontSize: '0.9rem', margin: 0 }}>No activity yet. Browse and save properties to see data here.</p>
                </div>
              ) : (
                <div style={{ height: 280 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="appGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="saveGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--danger)" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="var(--danger)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} dy={10} />
                      <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <Tooltip contentStyle={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 12, boxShadow: 'var(--shadow-lg)', fontFamily: 'Outfit', color: 'var(--text-main)' }} />
                      <Area type="monotone" dataKey="applications" stroke="var(--primary)" strokeWidth={2.5} fill="url(#appGrad)" />
                      <Area type="monotone" dataKey="saves" stroke="var(--danger)" strokeWidth={2.5} fill="url(#saveGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
          <div className="col-12 col-xl-4">
            <div className="panel" id="dash-quick-actions">
              <div className="panel-header">
                <h4>Quick Actions</h4>
              </div>
              <div className="panel-body" style={{ padding: '1rem' }}>
                <div className="d-flex flex-column gap-2">
                  {QUICK_ACTIONS.map(a => (
                    <Link key={a.id} to={a.to} id={a.id}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.75rem 1rem', borderRadius: 'var(--r-lg)', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', textDecoration: 'none', transition: 'var(--t-fast)' }}
                      onMouseOver={e => { e.currentTarget.style.borderColor = a.color + '55'; e.currentTarget.style.background = a.bg }}
                      onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border-subtle)'; e.currentTarget.style.background = 'var(--bg-elevated)' }}
                    >
                      <div style={{ width: 38, height: 38, borderRadius: 'var(--r-md)', background: a.bg, color: a.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <i className={`bi ${a.icon}`} style={{ fontSize: '1rem' }} />
                      </div>
                      <div style={{ flex: 1, overflow: 'hidden' }}>
                        <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.87rem', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>{a.label}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{a.sub}</div>
                      </div>
                      <i className="bi bi-chevron-right" style={{ color: 'var(--text-faint)', fontSize: '0.75rem' }} />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── NOTIFICATIONS ── */}
        <div className="panel mb-5" id="dash-notifications">
          <div className="panel-header d-flex justify-content-between align-items-center">
            <h4>Notifications{analytics?.unreadNotifications > 0 && <span className="badge rounded-pill bg-danger ms-2" style={{ fontSize: '0.7rem' }}>{analytics.unreadNotifications} new</span>}</h4>
            <Link to="/notifications" className="small fw-semibold">View all</Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-muted text-center py-4 mb-0">You have no notifications.</p>
          ) : notifications.slice(0, 4).map(n => {
            const style = notificationStyle(n.type)
            return (
              <Link key={n.id} to={notificationRoute(n.type, 'STUDENT') || '/notifications'} className={`notif-item${n.read ? '' : ' unread'}`} style={{ textDecoration: 'none' }}>
                <div className="notif-icon" style={{ background: style.bg, color: style.color }}><i className={`bi ${style.icon}`} /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="fw-semibold" style={{ color: 'var(--text-main)' }}>{n.title}</div>
                  <div className="small text-muted text-truncate">{n.message}</div>
                </div>
                <small className="text-muted text-nowrap">{timeAgo(n.createdAt)}</small>
              </Link>
            )
          })}
        </div>

        {/* ── RECOMMENDED ── */}
        {recommended.length > 0 && (
          <div className="mb-5" id="dash-recommended">
            <div className="d-flex justify-content-between align-items-end mb-4">
              <div>
                <span className="section-label">Personalised</span>
                <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Recommended for You</h3>
              </div>
              <Link to="/search" className="btn-rh btn-rh-ghost" style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.875rem' }}>View all →</Link>
            </div>
            <div className="row g-4">
              {recommended.slice(0, 3).map(p => (
                <div className="col-sm-6 col-lg-4" key={p.id}><PropertyCard property={p} /></div>
              ))}
            </div>
          </div>
        )}

        {/* ── RECENT APPLICATIONS ── */}
        <div id="dash-applications">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <div>
              <span className="section-label">Applications</span>
              <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Recent Applications</h3>
            </div>
            {bookings.length > 5 && (
              <Link to="/student/bookings" className="btn-rh btn-rh-ghost" style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.875rem' }}>View all →</Link>
            )}
          </div>

          {bookings.length === 0 ? (
            <div className="panel text-center py-5">
              <i className="bi bi-journal-text d-block mb-3" style={{ fontSize: '2.5rem', color: 'var(--border-medium)' }} />
              <h5 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)' }}>No applications yet</h5>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Browse properties and send lease requests to get started.</p>
              <Link to="/search" className="btn-rh btn-rh-primary" id="dash-browse-btn-empty">Browse Properties</Link>
            </div>
          ) : (
            <div className="panel" style={{ padding: 0 }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Property</th>
                      <th>Move-in Date</th>
                      <th>Submitted</th>
                      <th>Status</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.slice(0, 5).map(b => {
                      const s = bookingStatus(b.status)
                      return (
                        <tr key={b.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/properties/${b.propertyId}`)}>
                          <td>
                            <div style={{ fontFamily: 'Outfit', fontWeight: 600, color: 'var(--text-main)', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.propertyTitle}</div>
                          </td>
                          <td style={{ color: 'var(--text-sub)', fontSize: '0.875rem' }}>{b.moveInDate}</td>
                          <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{b.createdAt ? new Date(b.createdAt).toLocaleDateString() : '—'}</td>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', fontSize: '0.72rem', fontWeight: 700, padding: '0.3rem 0.75rem', borderRadius: 'var(--r-pill)', background: s.bg, color: s.color, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                              {s.label}
                            </span>
                          </td>
                          <td className="text-end">
                            <button className="btn-rh btn-rh-ghost" style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem', color: 'var(--primary)' }} onClick={e => { e.stopPropagation(); navigate('/messages', { state: { chat: { otherUserId: b.landlordId, otherName: b.landlordName, propertyId: b.propertyId, propertyTitle: b.propertyTitle } } }) }}>
                              Message
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
