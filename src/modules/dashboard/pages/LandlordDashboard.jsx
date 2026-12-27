import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import ActivityChart from '@/modules/dashboard/components/ActivityChart'
import UpcomingVisits from '@/modules/visits/components/UpcomingVisits'
import Avatar from '@/shared/components/Avatar'
import { errorMessage, smallImage } from '@/api/axios'
import { deleteProperty, getMyProperties } from '@/services/propertyService'
import { getLandlordBookings, setBookingStatus } from '@/services/bookingService'
import { getLandlordVisits } from '@/services/visitService'
import { getLandlordAnalytics } from '@/services/analyticsService'
import { BOOKING_STATUSES, bookingStatus } from '@/shared/utils/bookingStatus'
import { getListingStatusLabel, getListingStatusStyle } from '@/shared/utils/listingStatus'
import { formatDay, greeting } from '@/shared/utils/dates'
import { rupees } from '@/shared/utils/format'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useConfirm } from '@/shared/components/ConfirmProvider'
import './dashboard.css'

const SERIES = [['requests', 'Requests', '#d9902f'], ['approved', 'Approved', 'var(--primary)']]

export default function LandlordDashboard() {
  const confirm = useConfirm()
  const { user }   = useAuth()
  const navigate   = useNavigate()
  const [properties, setProperties] = useState([])
  const [requests, setRequests]     = useState([])
  const [visits, setVisits]         = useState([])
  const [analytics, setAnalytics]   = useState(null)
  const [loading, setLoading]       = useState(true)

  const [requestFilter, setRequestFilter] = useState('ALL')

  const loadAnalytics = useCallback(() => getLandlordAnalytics().then(setAnalytics).catch(() => {}), [])
  const loadProperties = useCallback(() => getMyProperties().then(setProperties), [])
  const loadRequests = useCallback(() => getLandlordBookings().then(setRequests), [])

  useEffect(() => {
    Promise.all([loadAnalytics(), loadProperties(), loadRequests(), getLandlordVisits().then(setVisits)])
      .catch(err => notifyError(errorMessage(err, 'Some of your dashboard could not be loaded')))
      .finally(() => setLoading(false))
  }, [loadAnalytics, loadProperties, loadRequests])

  const handleDelete = async (e, id) => {
    e.preventDefault(); e.stopPropagation()
    if (!await confirm({ title: 'Delete this property?', message: 'This cannot be undone.', confirmLabel: 'Delete', variant: 'danger' })) return
    try {
      await deleteProperty(id)
      setProperties(prev => prev.filter(p => p.id !== id))
      notifySuccess('Property deleted')
      loadAnalytics()
    } catch (err) { notifyError(errorMessage(err, 'Failed to delete property')) }
  }

  const handleBookingAction = async (bookingId, action) => {
    const approving = action === 'APPROVED'
    if (!await confirm(approving
      ? { title: 'Approve this booking?', message: 'Other pending requests for the same room will be rejected.', confirmLabel: 'Approve booking' }
      : { title: 'Reject this booking?', message: 'The student will be told.', confirmLabel: 'Reject booking', variant: 'danger' })) return
    try {
      await setBookingStatus(bookingId, action)
      notifySuccess(`Booking ${approving ? 'approved' : 'rejected'}`)
    } catch (err) {
      notifyError(errorMessage(err, 'Could not update this booking'))
    }
    // One approval can change other requests and the listing itself
    await Promise.allSettled([loadRequests(), loadProperties(), loadAnalytics()])
  }

  const pendingCount = requests.filter(r => r.status === 'PENDING').length
  const shownRequests = requests.filter(r => requestFilter === 'ALL' || r.status === requestFilter)

  const chartData = useMemo(() => {
    const now = new Date()
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
      return { key: `${d.getFullYear()}-${d.getMonth()}`, name: d.toLocaleDateString('en-US', { month: 'short' }), requests: 0, approved: 0 }
    })
    requests.forEach(r => {
      const d = new Date(r.createdAt)
      const month = months.find(m => m.key === `${d.getFullYear()}-${d.getMonth()}`)
      if (!month) return
      month.requests += 1
      if (r.status === 'CONFIRMED' || r.status === 'COMPLETED') month.approved += 1
    })
    return months
  }, [requests])

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  return (
    <div className="container page">
      <header className="page-head">
        <div>
          <h1>{greeting()}, {user?.fullName?.split(' ')[0] || 'Landlord'}</h1>
          <p>{pendingCount > 0 ? `${pendingCount} booking request${pendingCount === 1 ? ' needs' : 's need'} your answer.` : 'No requests are waiting for you right now.'}</p>
        </div>
        <Link to="/landlord/properties/new" className="btn-rh btn-rh-primary" id="dash-add-property"><i className="bi bi-plus-lg" />Add Listing</Link>
      </header>

      <UpcomingVisits visits={visits} landlord />

      <div className="stats">
        {[['Active listings', `${analytics?.activeListings ?? 0} of ${analytics?.totalProperties ?? properties.length}`, 'kpi-props'],
          ['Listing views', Number(analytics?.totalViews ?? 0).toLocaleString(), 'kpi-views'],
          ['Requests to answer', pendingCount, 'kpi-pend'],
          ['Monthly rent', rupees(analytics?.monthlyRent), 'kpi-rent'],
          ['Received so far', rupees(analytics?.receivedPayments), 'kpi-paid']].map(([label, value, id]) => (
          <div key={id} id={id}><strong>{value}</strong><span>{label}</span></div>
        ))}
      </div>

      <section className="dash-section" id="dash-booking-requests">
        <div className="sec-head"><h2>Booking Requests</h2>{requests.length > 0 && <Link className="link" to="/landlord/bookings">Manage all</Link>}</div>
        {requests.length === 0 ? (
          <div className="panel empty">
            <i className="bi bi-inbox" />
            <h3>No requests yet</h3>
            <p>Students who ask to rent one of your homes will appear here.</p>
          </div>
        ) : (
          <>
            <div className="tabs" role="group" aria-label="Filter requests by status">
              {['ALL', ...BOOKING_STATUSES].map(status => (
                <button type="button" key={status} aria-pressed={requestFilter === status} onClick={() => setRequestFilter(status)}>
                  {status === 'ALL' ? 'All' : bookingStatus(status).label} ({status === 'ALL' ? requests.length : requests.filter(r => r.status === status).length})
                </button>
              ))}
            </div>
            {shownRequests.length === 0 ? <p className="muted">No {bookingStatus(requestFilter).label.toLowerCase()} requests.</p> : (
              <div className="rows">
                {shownRequests.slice(0, 6).map(r => {
                  const s = bookingStatus(r.status)
                  return (
                    <div key={r.id} className="row-item flex-wrap" id={`req-${r.id}`}>
                      <Avatar name={r.studentName || 'Student'} image={r.studentImage} size={46} />
                      <div className="grow" style={{ flexBasis: 220 }}>
                        <div className="t">{r.studentName || 'Student'}</div>
                        <div className="s">{r.propertyTitle}{r.roomLabel ? `, ${r.roomLabel}` : ''}{r.moveInDate && `, from ${formatDay(r.moveInDate)}`}</div>
                        {r.message && <div style={{ color: 'var(--text-sub)' }}>“{r.message}”</div>}
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        {r.status === 'PENDING' ? (
                          <>
                            <button type="button" className="btn-rh btn-rh-primary px-3 py-2" onClick={() => handleBookingAction(r.id, 'APPROVED')} id={`approve-${r.id}`}>Accept</button>
                            <button type="button" className="btn-rh btn-rh-outline px-3 py-2" onClick={() => handleBookingAction(r.id, 'REJECTED')} id={`reject-${r.id}`}>Reject</button>
                          </>
                        ) : <span className="badge-rh" style={{ background: s.bg, color: s.color }}>{s.label}</span>}
                        <button type="button" className="icon-btn" id={`msg-${r.id}`} aria-label={`Message ${r.studentName}`}
                          onClick={() => navigate('/messages', { state: { chat: { otherUserId: r.studentId, otherName: r.studentName, otherImage: r.studentImage, propertyId: r.propertyId, propertyTitle: r.propertyTitle } } })}><i className="bi bi-chat-dots" /></button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </section>

      <section className="dash-section" id="dash-properties">
        <div className="sec-head"><h2>My Properties</h2>{properties.length > 0 && <Link className="link" to="/landlord/properties/new" id="add-prop-btn">Add new</Link>}</div>
        {properties.length === 0 ? (
          <div className="panel empty">
            <i className="bi bi-house-add" />
            <h3>No homes listed yet</h3>
            <p>Add photos, the rent and a few details, and students can find you on the map.</p>
            <Link to="/landlord/properties/new" className="btn-rh btn-rh-primary" id="add-prop-empty">Add Property</Link>
          </div>
        ) : (
          <div className="row g-4">
            {properties.map(p => {
              const rejected = p.adminRejected
              return (
                <div className="col-md-6 col-lg-4" key={p.id}>
                  <article className="property-card" id={`prop-card-${p.id}`}>
                    <Link to={`/properties/${p.id}`} className="property-card-img-wrapper">
                      <img {...smallImage((p.images?.find(i => i.cover) || p.images?.[0])?.imageUrl)} loading="lazy" alt="" className="property-card-img" />
                    </Link>
                    {rejected && <div className="reject-note"><strong>Rejected by RentHub.</strong> {p.adminRejectionNote || 'Contact support to appeal.'}</div>}
                    <div className="property-card-body">
                      <Link to={`/properties/${p.id}`} className="property-card-title text-reset">{p.title}</Link>
                      <div className="property-card-place">{p.city}{!rejected && <>, <span className="status-text" style={{ color: getListingStatusStyle(p.status).color }}>{getListingStatusLabel(p.status)}</span></>}</div>
                      <div className="property-card-foot align-items-center">
                        <span className="property-card-price">{rupees(p.pricePerMonth)} <small>a month</small></span>
                        <span className="d-flex gap-2">
                          <Link className="icon-btn" to={`/landlord/properties/${p.id}/edit`} id={`prop-edit-${p.id}`} aria-label={`Edit ${p.title}`}><i className="bi bi-pencil" /></Link>
                          <button type="button" className="icon-btn" onClick={e => handleDelete(e, p.id)} id={`prop-del-${p.id}`} aria-label={`Delete ${p.title}`}><i className="bi bi-trash" /></button>
                        </span>
                      </div>
                    </div>
                  </article>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {requests.length > 0 && (
        <section className="chart-container" id="dash-revenue-chart">
          <div className="sec-head"><h2>Requests in the last 6 months</h2></div>
          <ActivityChart data={chartData} series={SERIES} />
        </section>
      )}
    </div>
  )
}
