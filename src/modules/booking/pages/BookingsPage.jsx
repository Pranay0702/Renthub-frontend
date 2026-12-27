import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { errorMessage, smallImage } from '@/api/axios'
import { cancelBooking, getLandlordBookings, getMyBookings, setBookingStatus } from '@/services/bookingService'
import { getPaymentMethods } from '@/services/paymentService'
import { BOOKING_STATUSES, bookingStatus, wasAccepted } from '@/shared/utils/bookingStatus'
import { rupees } from '@/shared/utils/format'
import { daysFromToday, formatDay } from '@/shared/utils/dates'
import QuickViewPanel from '../components/QuickViewPanel'
import BookingActions from '../components/BookingActions'
import TenancyNoticeModal from '@/shared/components/TenancyNoticeModal'
import { useConfirm } from '@/shared/components/ConfirmProvider'
import './bookings.css'

// ── helpers ─────────────────────────────────────────────────────
const startOfWeek = () => {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d
}
const startOfMonth = () => {
  const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d
}
const rentLabel = (b) => {
  const paid = b.paidMonths ? `${b.paidMonths}${b.durationMonths ? ` of ${b.durationMonths}` : ''} months paid` : 'No rent paid yet'
  if (b.paymentStatus === 'PENDING') return `${paid}, month ${b.nextPaymentMonth} waiting for confirmation`
  if (b.nextPaymentDue && b.nextPaymentDue < daysFromToday(0)) return `${paid}, month ${b.nextPaymentMonth} overdue`
  return paid
}

export default function BookingsPage({ landlord }) {
  const confirm = useConfirm()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [paymentMethods, setPaymentMethods] = useState([])
  const [updatingId, setUpdatingId] = useState(null)

  // QuickView panel
  const [quickViewBooking, setQuickViewBooking] = useState(null)
  const [noticeBooking, setNoticeBooking] = useState(null)

  // Filters
  const [period, setPeriod] = useState('all')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [nameFilter, setNameFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Bulk selection
  const [selected, setSelected] = useState(new Set())

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 5

  const reloadBookings = useCallback(() => (landlord ? getLandlordBookings() : getMyBookings())
    .then(setBookings)
    .catch(err => notifyError(errorMessage(err, 'Failed to load bookings')))
    .finally(() => setLoading(false)), [landlord])

  useEffect(() => { reloadBookings() }, [reloadBookings])
  useEffect(() => {
    if (!landlord) getPaymentMethods().then(setPaymentMethods).catch(err => notifyError(errorMessage(err, 'Could not load the ways to pay')))
  }, [landlord])

  // ── Filtered ────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return bookings.filter(b => {
      const created = new Date(b.createdAt)
      if (period === 'week' && created < startOfWeek()) return false
      if (period === 'month' && created < startOfMonth()) return false
      if (dateFrom && created < new Date(`${dateFrom}T00:00:00`)) return false
      if (dateTo && created > new Date(`${dateTo}T23:59:59`)) return false
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false
      const target = landlord ? (b.studentName || '').toLowerCase() : (b.propertyTitle || '').toLowerCase()
      if (nameFilter && !target.includes(nameFilter.toLowerCase())) return false
      return true
    })
  }, [bookings, period, statusFilter, nameFilter, dateFrom, dateTo, landlord])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const page = Math.min(currentPage, totalPages)
  const paginatedBookings = filtered.slice((page - 1) * pageSize, page * pageSize)

  // ── Actions ─────────────────────────────────────────────────
  const handleStatusUpdate = async (id, status, e) => {
    if (e) e.stopPropagation()
    const approving = status === 'APPROVED'
    if (!await confirm(approving
      ? { title: 'Approve this booking?', message: 'Other pending requests for the same room will be rejected.', confirmLabel: 'Approve booking' }
      : { title: 'Reject this booking request?', message: 'The student will be told.', confirmLabel: 'Reject request', variant: 'danger' })) return
    setUpdatingId(id)
    try {
      await setBookingStatus(id, status)
      notifySuccess(approving ? 'Booking approved' : 'Booking rejected')
      setQuickViewBooking(null)
    } catch (err) {
      notifyError(errorMessage(err, 'Action failed'))
    } finally {
      await reloadBookings()
      setUpdatingId(null)
    }
  }

  const handleCancel = async (booking, e) => {
    e.stopPropagation()
    if (!await confirm({
      title: booking.status === 'CONFIRMED' ? 'Cancel this approved booking?' : 'Cancel this booking request?',
      message: booking.status === 'CONFIRMED' ? 'The room will be offered to other students.' : 'The landlord will be told.',
      confirmLabel: 'Yes, cancel it', variant: 'danger',
    })) return
    setUpdatingId(booking.id)
    try {
      await cancelBooking(booking.id)
      notifySuccess('Booking cancelled')
    } catch (err) {
      notifyError(errorMessage(err, 'Cancel failed'))
    } finally {
      await reloadBookings()
      setUpdatingId(null)
    }
  }

  // Bulk
  const toggleSelect = (id, e) => { e.stopPropagation(); setSelected(p => { const n = new Set(p); if (!n.delete(id)) n.add(id); return n }) }
  const pendingIds = filtered.filter(b => b.status === 'PENDING').map(b => b.id)
  const selectedPending = [...selected].filter(id => pendingIds.includes(id))

  const handleBulkApprove = async () => {
    if (!await confirm({ title: `Approve ${selectedPending.length} bookings?`, message: 'Other pending requests for the same rooms will be rejected.', confirmLabel: 'Approve bookings' })) return
    // One at a time: approving a request can reject another one for the same room.
    const failures = []
    for (const id of selectedPending) {
      try { await setBookingStatus(id, 'APPROVED') }
      catch (err) { failures.push(errorMessage(err)) }
    }
    setSelected(new Set())
    await reloadBookings()
    const approved = selectedPending.length - failures.length
    if (failures.length) notifyError(`${approved} approved, ${failures.length} not approved: ${failures[0]}`)
    else notifySuccess(`${approved} booking${approved === 1 ? '' : 's'} approved`)
  }

  const clearFilters = () => { setPeriod('all'); setStatusFilter('ALL'); setNameFilter(''); setDateFrom(''); setDateTo('') }

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  const change = (setter) => (e) => { setter(e.target.value); setCurrentPage(1) }

  return (
    <div className="container page">
      <header className="page-head">
        <div>
          <h1>{landlord ? 'Booking Requests' : 'My Bookings'}</h1>
          <p>{landlord ? 'Answer students, follow their rent and open the lease.' : 'Follow your requests, pay rent and sign the lease.'}</p>
        </div>
      </header>

      {bookings.length > 0 && (
        <>
          <div className="tabs mb-3" role="group" aria-label="Filter by status">
            {['ALL', ...BOOKING_STATUSES].map(status => (
              <button key={status} type="button" aria-pressed={statusFilter === status} onClick={() => { setStatusFilter(status); setCurrentPage(1) }}>
                {status === 'ALL' ? 'All' : bookingStatus(status).label} ({status === 'ALL' ? bookings.length : bookings.filter(b => b.status === status).length})
              </button>
            ))}
          </div>
          <div className="filters">
            <input type="search" className="form-control" aria-label={landlord ? 'Search by student' : 'Search by home'} placeholder={landlord ? 'Search by student' : 'Search by home'} value={nameFilter} onChange={change(setNameFilter)} />
            <select className="form-select" aria-label="Requested when" value={period} onChange={e => { change(setPeriod)(e); setDateFrom(''); setDateTo('') }}>
              <option value="all">Any time</option><option value="week">This week</option><option value="month">This month</option>
            </select>
            <label><span className="form-hint d-block mb-1">Requested from</span><input type="date" className="form-control" value={dateFrom} onChange={e => { change(setDateFrom)(e); setPeriod('all') }} /></label>
            <label><span className="form-hint d-block mb-1">Until</span><input type="date" className="form-control" value={dateTo} onChange={e => { change(setDateTo)(e); setPeriod('all') }} /></label>
            {filtered.length !== bookings.length && <button type="button" className="btn-rh btn-rh-ghost" onClick={clearFilters}>Clear</button>}
          </div>
        </>
      )}

      {landlord && selectedPending.length > 0 && (
        <div className="next-steps d-flex flex-wrap align-items-center justify-content-between gap-2">
          <strong>{selectedPending.length} selected</strong>
          <span className="d-flex gap-2">
            <button type="button" className="btn-rh btn-rh-ghost" onClick={() => setSelected(new Set())}>Cancel</button>
            <button type="button" className="btn-rh btn-rh-primary" onClick={handleBulkApprove}>Approve all</button>
          </span>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="panel empty">
          <i className={`bi ${bookings.length ? 'bi-funnel' : 'bi-door-open'}`} />
          <h3>{bookings.length ? 'No bookings match your filters' : 'No bookings yet'}</h3>
          <p>{bookings.length ? 'Try another name, status or date.' : landlord ? 'Requests from students will appear here.' : 'Find a place and send your first request.'}</p>
          {bookings.length > 0 ? <button type="button" className="btn-rh btn-rh-primary" onClick={clearFilters}>Clear filters</button>
            : !landlord && <Link to="/search" className="btn-rh btn-rh-primary">Browse homes</Link>}
        </div>
      )}

      {paginatedBookings.map(b => {
        const s = bookingStatus(b.status)
        const busy = updatingId === b.id
        return (
          <article key={b.id} className="booking">
            <img {...smallImage(b.propertyImage)} alt="" />
            <div className="booking-body">
              <div className="booking-top">
                <div>
                  <h2><Link to={`/properties/${b.propertyId}`}>{b.propertyTitle}</Link></h2>
                  <span className="muted">{b.propertyAddress}</span>
                </div>
                <span className="badge-rh" style={{ background: s.bg, color: s.color }}>{s.label}</span>
              </div>
              <dl className="booking-facts">
                {landlord && <div><dt>Student</dt><dd><Link to={`/users/${b.studentId}/profile`}>{b.studentName}</Link>{b.studentVerified && <i className="bi bi-patch-check-fill text-success ms-1" title="Verified student" />}</dd></div>}
                {b.roomLabel && <div><dt>Room</dt><dd>{b.roomLabel}</dd></div>}
                <div><dt>Move in</dt><dd>{formatDay(b.moveInDate)}</dd></div>
                {b.durationMonths && <div><dt>Stay</dt><dd>{b.durationMonths} month{b.durationMonths === 1 ? '' : 's'}</dd></div>}
                <div><dt>Rent a month</dt><dd>{rupees(b.bookingAmount)}</dd></div>
                <div><dt>Requested</dt><dd>{formatDay(b.createdAt.slice(0, 10))}</dd></div>
                {landlord && wasAccepted(b.status) && <div><dt>Rent</dt><dd>{rentLabel(b)}</dd></div>}
              </dl>

              {b.activeNotice && <p className="notice">Vacate notice: leave by <strong>{formatDay(b.activeNotice.vacateDate)}</strong> ({b.activeNotice.noticeDays} days).</p>}
              {!landlord && <BookingActions booking={b} methods={paymentMethods} onRefresh={reloadBookings} />}

              <div className="booking-foot">
                {landlord && b.status === 'PENDING' && (
                  <>
                    <button type="button" className="btn-rh btn-rh-primary" onClick={e => handleStatusUpdate(b.id, 'APPROVED', e)} disabled={busy}>{busy ? 'Saving...' : 'Approve'}</button>
                    <button type="button" className="btn-rh btn-rh-danger-outline" onClick={e => handleStatusUpdate(b.id, 'REJECTED', e)} disabled={busy}>Reject</button>
                  </>
                )}
                {landlord && wasAccepted(b.status) && <Link to={`/leases/booking/${b.id}`} className="btn-rh btn-rh-outline">Lease agreement</Link>}
                <button type="button" className="btn-rh btn-rh-outline" onClick={() => setQuickViewBooking(b)}>Details and chat</button>
                {landlord && b.status === 'CONFIRMED' && !b.activeNotice && <button type="button" className="btn-rh btn-rh-ghost" onClick={() => setNoticeBooking(b)}>Issue vacate notice</button>}
                {!landlord && (b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                  <button type="button" className="btn-rh btn-rh-ghost text-danger" onClick={e => handleCancel(b, e)} disabled={busy}>{b.status === 'PENDING' ? 'Cancel request' : 'Cancel booking'}</button>
                )}
                {landlord && b.status === 'PENDING' && (
                  <label className="ms-auto d-flex align-items-center gap-2 muted">
                    <input type="checkbox" className="form-check-input m-0" checked={selected.has(b.id)} onChange={e => toggleSelect(b.id, e)} />Select
                  </label>
                )}
              </div>
            </div>
          </article>
        )
      })}

      {totalPages > 1 && (
        <div className="pager">
          <button type="button" className="icon-btn" aria-label="Previous page" disabled={page === 1} onClick={() => setCurrentPage(page - 1)}><i className="bi bi-chevron-left" /></button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" className="icon-btn" aria-label="Next page" disabled={page === totalPages} onClick={() => setCurrentPage(page + 1)}><i className="bi bi-chevron-right" /></button>
        </div>
      )}

      {/* QuickView Slide-out Panel */}
      <QuickViewPanel
        key={quickViewBooking?.id || 'closed'}
        booking={quickViewBooking}
        landlord={landlord}
        onClose={() => setQuickViewBooking(null)}
        onApprove={(id) => handleStatusUpdate(id, 'APPROVED')}
        onReject={(id) => handleStatusUpdate(id, 'REJECTED')}
        onVacateNotice={b => { setQuickViewBooking(null); setNoticeBooking(b) }}
        updatingId={updatingId}
      />

      {noticeBooking && (
        <TenancyNoticeModal
          booking={noticeBooking}
          onClose={() => setNoticeBooking(null)}
          onSuccess={reloadBookings}
        />
      )}
    </div>
  )
}