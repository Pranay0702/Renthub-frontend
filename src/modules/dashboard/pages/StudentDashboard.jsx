import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { smallImage } from '@/api/axios'
import ActivityChart from '@/modules/dashboard/components/ActivityChart'
import { getMyBookings } from '@/services/bookingService'
import { getUnreadMessageCount } from '@/services/messageService'
import { getFavorites } from '@/services/favoriteService'
import { getStudentAnalytics } from '@/services/analyticsService'
import { getRecommendations } from '@/services/propertyService'
import { getNotifications } from '@/services/notificationService'
import { notificationRoute, notificationStyle } from '@/shared/utils/notifications'
import { formatDay, greeting, timeAgo } from '@/shared/utils/dates'
import { useAuth } from '@/modules/auth/context/AuthContext'
import UpcomingVisits from '@/modules/visits/components/UpcomingVisits'
import { getMyVisits } from '@/services/visitService'
import { mapFavorite } from '@/shared/utils/favorites'
import { bookingStatus, isActiveBooking } from '@/shared/utils/bookingStatus'
import PropertyCard from '@/modules/property/components/PropertyCard'
import { rupees } from '@/shared/utils/format'
import './dashboard.css'

const SHORTCUTS = [
  ['/search', 'bi-map', 'Search on the map'],
  ['/student/favorites', 'bi-heart', 'Saved homes'],
  ['/student/roommates', 'bi-people', 'Find a roommate'],
  ['/student/payments', 'bi-receipt', 'Payments and receipts'],
  ['/profile', 'bi-person', 'Your profile'],
]
const SERIES = [['applications', 'Requests', 'var(--primary)'], ['saves', 'Saved homes', '#d9902f']]

export default function StudentDashboard() {
  const { user }   = useAuth()
  const navigate   = useNavigate()
  const [bookings, setBookings]         = useState([])
  const [favorites, setFavorites]       = useState([])
  const [recommended, setRecommended]   = useState([])
  const [analytics, setAnalytics]       = useState(null)
  const [visits, setVisits]             = useState([])
  const [unread, setUnread]             = useState(0)
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading]           = useState(true)

  useEffect(() => {
    // Each part loads on its own, so one failing request does not empty the dashboard
    Promise.allSettled([
      getMyBookings().then(setBookings),
      getMyVisits().then(setVisits),
      getUnreadMessageCount().then(setUnread),
      getFavorites().then(list => setFavorites(list.map(mapFavorite))),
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

  const message = (b) => navigate('/messages', { state: { chat: { otherUserId: b.landlordId, otherName: b.landlordName, propertyId: b.propertyId, propertyTitle: b.propertyTitle } } })

  if (loading) return (
    <div className="spinner-overlay">
      <div className="spinner-rh" />
    </div>
  )

  const home = bookings.find(b => b.status === 'CONFIRMED')
  const quiet = chartData.every(d => d.applications === 0 && d.saves === 0)
  const news = [
    pending > 0 && `${pending} request${pending === 1 ? '' : 's'} waiting for an answer`,
    unread > 0 && `${unread} unread message${unread === 1 ? '' : 's'}`,
  ].filter(Boolean)

  return (
    <div className="container page">
      <header className="page-head">
        <div>
          <h1>{greeting()}, {user?.fullName?.split(' ')[0] || 'Student'}</h1>
          <p>{news.length ? `You have ${news.join(' and ')}.` : 'Nothing is waiting for you right now.'}</p>
        </div>
        <Link to="/search" className="btn-rh btn-rh-primary" id="dash-browse-btn"><i className="bi bi-search" />Find a home</Link>
      </header>

      {home && (
        <section className="dash-home">
          <img {...smallImage(home.propertyImage)} alt="" />
          <div>
            <h2>{home.propertyTitle}</h2>
            <p>
              {home.roomLabel ? `${home.roomLabel}, moving` : 'Moving'} in on {formatDay(home.moveInDate)}, {rupees(home.bookingAmount)} a month.
              {home.paymentStatus === 'PENDING' ? ` Month ${home.nextPaymentMonth} is waiting for your landlord to confirm.`
                : home.nextPaymentDue ? ` Rent for month ${home.nextPaymentMonth} is due on ${formatDay(home.nextPaymentDue)}.` : ''}
            </p>
            <div className="d-flex flex-wrap gap-2">
              <Link className="btn-rh btn-rh-primary" to="/student/bookings">Manage booking</Link>
              <Link className="btn-rh btn-rh-outline" to={`/leases/booking/${home.id}`}>Lease</Link>
              <button type="button" className="btn-rh btn-rh-outline" onClick={() => message(home)}>Message landlord</button>
            </div>
          </div>
        </section>
      )}

      <UpcomingVisits visits={visits} />

      <div className="stats">
        {[['Requests sent', bookings.length, '/student/bookings', 'kpi-apps'], ['Waiting for an answer', pending, '/student/bookings', 'kpi-pending'],
          ['Confirmed', approved, '/student/bookings', 'kpi-confirmed'], ['Saved homes', savedCount, '/student/favorites', 'kpi-saved']].map(([label, value, to, id]) => (
          <Link to={to} key={id} id={id}><strong>{value}</strong><span>{label}</span></Link>
        ))}
      </div>

      <div className="dash-grid">
        <div>
          <section className="dash-section" id="dash-applications">
            <div className="sec-head"><h2>Recent Applications</h2>{bookings.length > 0 && <Link className="link" to="/student/bookings">See all</Link>}</div>
            {bookings.length === 0 ? (
              <div className="panel empty">
                <i className="bi bi-door-open" />
                <h3>No requests yet</h3>
                <p>When you ask to rent a home, you can follow the answer here.</p>
                <Link to="/search" className="btn-rh btn-rh-primary" id="dash-browse-btn-empty">Find a home</Link>
              </div>
            ) : (
              <div className="rows">
                {bookings.slice(0, 5).map(b => {
                  const s = bookingStatus(b.status)
                  return (
                    <div className="row-item" key={b.id}>
                      <img {...smallImage(b.propertyImage)} alt="" />
                      <div className="grow">
                        <Link className="t d-block text-reset" to={`/properties/${b.propertyId}`}>{b.propertyTitle}</Link>
                        <div className="s">Move in {formatDay(b.moveInDate)}, {rupees(b.bookingAmount)} a month</div>
                      </div>
                      <span className="badge-rh" style={{ background: s.bg, color: s.color }}>{s.label}</span>
                      <button type="button" className="icon-btn d-none d-sm-inline-grid" aria-label={`Message ${b.landlordName}`} onClick={() => message(b)}><i className="bi bi-chat-dots" /></button>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {recommended.length > 0 && (
            <section className="dash-section" id="dash-recommended">
              <div className="sec-head"><h2>Recommended for You</h2><Link className="link" to="/search">See all</Link></div>
              <div className="row g-4">
                {recommended.slice(0, 2).map(p => <div className="col-sm-6" key={p.id}><PropertyCard property={p} /></div>)}
              </div>
            </section>
          )}
        </div>

        <aside>
          <section className="dash-section" id="dash-notifications">
            <div className="sec-head"><h2>What is new</h2><Link className="link" to="/notifications">See all</Link></div>
            <div className="rows">
              {notifications.length === 0 && <p className="muted text-center py-4 mb-0">You have no notifications.</p>}
              {notifications.slice(0, 4).map(n => {
                const style = notificationStyle(n.type)
                return (
                  <Link key={n.id} to={notificationRoute(n.type, 'STUDENT') || '/notifications'} className={`row-item${n.read ? '' : ' unread'}`}>
                    <span className="notif-icon" style={{ background: style.bg, color: style.color }}><i className={`bi ${style.icon}`} /></span>
                    <div className="grow"><div className="t">{n.title}</div><div className="s">{timeAgo(n.createdAt)}</div></div>
                  </Link>
                )
              })}
            </div>
          </section>
          <section className="dash-section" id="dash-quick-actions">
            <div className="rows">
              {SHORTCUTS.map(([to, icon, label]) => (
                <Link key={to} to={to} className="row-item"><i className={`bi ${icon}`} /><span className="grow">{label}</span><i className="bi bi-chevron-right" style={{ fontSize: '0.85rem', color: 'var(--text-faint)' }} /></Link>
              ))}
            </div>
          </section>
          {!quiet && (
            <section className="dash-section" id="dash-activity-chart">
              <div className="sec-head"><h2>Your last 7 days</h2></div>
              <ActivityChart data={chartData} series={SERIES} height={200} />
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
