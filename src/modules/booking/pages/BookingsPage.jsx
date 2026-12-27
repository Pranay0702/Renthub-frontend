import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { errorMessage, getFullImageUrl, showFallbackImage, smallImage } from '@/api/axios'
import { cancelBooking, getLandlordBookings, getMyBookings, setBookingStatus } from '@/services/bookingService'
import { BOOKING_STATUSES, bookingStatus, wasAccepted } from '@/shared/utils/bookingStatus'
import { rupees } from '@/shared/utils/format'
import { daysFromToday, formatDay } from '@/shared/utils/dates'
import QuickViewPanel from '../components/QuickViewPanel'
import BookingActions from '../components/BookingActions'
import TenancyNoticeModal from '@/shared/components/TenancyNoticeModal'

// ── helpers ─────────────────────────────────────────────────────
const startOfWeek = () => {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d
}
const startOfMonth = () => {
  const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d
}
const statusBadge = s => bookingStatus(s).badge
const rentLabel = (b) => {
  const paid = b.paidMonths ? `${b.paidMonths}${b.durationMonths ? ` of ${b.durationMonths}` : ''} months paid` : 'No rent paid yet'
  if (b.paymentStatus === 'PENDING') return `${paid}, month ${b.nextPaymentMonth} waiting for confirmation`
  if (b.nextPaymentDue && b.nextPaymentDue < daysFromToday(0)) return `${paid}, month ${b.nextPaymentMonth} overdue`
  return paid
}

export default function BookingsPage({ landlord }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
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
  const [showAdvanced, setShowAdvanced] = useState(false)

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
    if (!window.confirm(approving
      ? 'Approve this booking? Other pending requests for the same room will be rejected.'
      : 'Reject this booking request?')) return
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
    if (!window.confirm(booking.status === 'CONFIRMED'
      ? 'Cancel this approved booking? The room will be offered to other students.'
      : 'Cancel this booking request?')) return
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
    if (!window.confirm(`Approve ${selectedPending.length} bookings?`)) return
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

  const statuses = ['ALL', ...BOOKING_STATUSES]

  // Skeleton loader instead of spinner
  if (loading) return (
    <div className="container py-5">
      <div className="placeholder-glow mb-4"><div className="placeholder col-4 rounded" style={{ height: 32 }} /></div>
      <div className="d-flex flex-column gap-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="card border-0 shadow-sm overflow-hidden placeholder-glow" style={{ height: 180, borderRadius: 'var(--radius-xl)' }}>
            <div className="row g-0 h-100">
              <div className="col-2 bg-light placeholder h-100 d-none d-md-block" />
              <div className="col-md-10 p-4 d-flex flex-column justify-content-center">
                <div className="placeholder col-3 rounded mb-3" style={{ height: 20 }} />
                <div className="placeholder col-7 rounded mb-2" style={{ height: 16 }} />
                <div className="placeholder col-5 rounded mb-3" style={{ height: 14 }} />
                <div className="d-flex gap-3">
                  <div className="placeholder col-2 rounded" style={{ height: 14 }} />
                  <div className="placeholder col-2 rounded" style={{ height: 14 }} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div className="container py-5 animate-fade-up">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)', marginBottom: '0.2rem' }}>
            {landlord ? 'Booking Requests' : 'My Bookings'}
          </h2>
          <p className="text-muted mb-0">{landlord ? 'Review and respond to incoming student booking requests.' : 'Track all your rental booking requests in one place.'}</p>
        </div>
      </div>

      {/* ── Premium Filter Bar ─────────────────────────────────────────── */}
      <div className="card p-4 border-0 shadow-sm mb-5" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bolder mb-0 text-uppercase text-muted" style={{ letterSpacing: '0.5px', fontSize: '0.8rem' }}>Filter Records</h6>
          <div className="d-flex align-items-center gap-2">
            <span className="badge rounded-pill bg-primary-subtle text-primary px-3 py-1 fw-bold">
              {filtered.length} matches
            </span>
            <button className="btn btn-link text-muted p-0 text-decoration-none small fw-bold" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </div>

        <div className="row g-3 align-items-end">
          <div className="col-12">
            <div className="input-group">
              <span className="input-group-text bg-light border-0 rounded-start-pill ps-4"><i className="bi bi-search text-muted" /></span>
              <input type="text" className="form-control bg-light border-0 rounded-end-pill py-2 shadow-none"
                placeholder={landlord ? 'Search by Student Name...' : 'Search by Property Title...'} value={nameFilter} onChange={e => { setNameFilter(e.target.value); setCurrentPage(1) }} />
            </div>
          </div>
          <div className="col-12">
            <div className="d-flex gap-2 align-items-center flex-wrap">
              <div className="d-flex gap-2 overflow-auto custom-scrollbar pb-1 flex-grow-1">
                {statuses.map(s => (
                  <button key={s} onClick={() => { setStatusFilter(s); setCurrentPage(1) }}
                    className={`btn rounded-pill px-4 py-2 fw-bold flex-shrink-0 ${statusFilter === s ? 'btn-dark shadow-sm' : 'btn-light text-secondary border'}`}
                    style={{ fontSize: '0.85rem', transition: 'all 0.2s' }}>
                    {s === 'ALL' ? 'All Requests' : s.charAt(0) + s.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
              <button className={`btn rounded-pill px-3 py-2 fw-bold flex-shrink-0 ${showAdvanced ? 'btn-primary shadow-sm' : 'btn-light border text-secondary'}`}
                onClick={() => setShowAdvanced(p => !p)}>
                <i className="bi bi-sliders me-1" />Filters
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible advanced */}
        {showAdvanced && (
          <div className="row g-3 mt-2 pt-3 border-top animate-fade-up">
            <div className="col-12 col-md-4">
              <label className="form-label small fw-bold text-muted text-uppercase mb-2" style={{ letterSpacing: '0.5px', fontSize: '0.7rem' }}>Time Period</label>
              <div className="btn-group w-100 shadow-sm rounded-pill">
                {[['week', 'Week'], ['month', 'Month'], ['all', 'All']].map(([k, l]) => (
                  <button key={k} className={`btn btn-sm ${period === k ? 'btn-primary fw-bold' : 'btn-light text-secondary'} border-light`}
                    onClick={() => { setPeriod(k); setDateFrom(''); setDateTo('') }}>{l}</button>
                ))}
              </div>
            </div>
            <div className="col-6 col-md-4">
              <label className="form-label small fw-bold text-muted text-uppercase mb-2" style={{ letterSpacing: '0.5px', fontSize: '0.7rem' }}>From Date</label>
              <input type="date" className="form-control bg-light border-0 rounded-pill py-2 shadow-none" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPeriod('all') }} />
            </div>
            <div className="col-6 col-md-4">
              <label className="form-label small fw-bold text-muted text-uppercase mb-2" style={{ letterSpacing: '0.5px', fontSize: '0.7rem' }}>To Date</label>
              <input type="date" className="form-control bg-light border-0 rounded-pill py-2 shadow-none" value={dateTo} onChange={e => { setDateTo(e.target.value); setPeriod('all') }} />
            </div>
          </div>
        )}
      </div>

      {/* ── Results ─────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="text-center py-5">
          <div className="mx-auto mb-4" style={{ width: 140, height: 140 }}>
            <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
              <circle cx="100" cy="100" r="95" fill="var(--primary-light)" opacity="0.5" />
              <circle cx="100" cy="100" r="65" fill="var(--primary-light)" />
              <rect x="70" y="60" width="60" height="80" rx="8" fill="white" stroke="var(--primary)" strokeWidth="3" />
              <line x1="82" y1="80" x2="118" y2="80" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
              <line x1="82" y1="95" x2="110" y2="95" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
              <line x1="82" y1="110" x2="105" y2="110" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
              <circle cx="145" cy="140" r="28" fill="var(--primary)" opacity="0.15" />
              <path d="M138 140l5 5 10-10" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          {bookings.length > 0 ? (
            <>
              <h4 className="fw-bolder mb-2" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>No bookings match your filters</h4>
              <button className="btn btn-primary rounded-pill px-5 py-2 fw-bold shadow-sm mt-3" onClick={clearFilters}>
                <i className="bi bi-arrow-counterclockwise me-2" />Clear filters
              </button>
            </>
          ) : (
            <>
              <h4 className="fw-bolder mb-2" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>No bookings yet</h4>
              <p className="text-muted mb-4">{landlord ? 'Requests from students will appear here.' : 'Find a place and send your first request.'}</p>
              {!landlord && <Link to="/search" className="btn btn-primary rounded-pill px-5 py-2 fw-bold shadow-sm">Browse properties</Link>}
            </>
          )}
        </div>
      ) : (
        <>
          {/* Bulk Action Bar (Top) */}
          {landlord && selectedPending.length > 0 && (
            <div className="d-flex align-items-center justify-content-between px-4 py-3 rounded-pill shadow-sm mb-4 animate-fade-up"
              style={{ background: 'var(--primary)', color: '#fff' }}>
              <span className="fw-bolder" style={{ fontFamily: 'Outfit' }}>{selectedPending.length} Selected Pending</span>
              <div className="d-flex gap-3">
                <button className="btn btn-link text-white-50 text-decoration-none small p-0" onClick={() => setSelected(new Set())}>Cancel</button>
                <button className="btn btn-success btn-sm rounded-pill fw-bold px-4 shadow-sm" onClick={handleBulkApprove}>
                  <i className="bi bi-check-all me-2" />Approve All
                </button>
              </div>
            </div>
          )}

          <div className="d-flex flex-column gap-4">
            {paginatedBookings.map(b => {
              const initials = (b.studentName || 'S').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
              const imageUrl = getFullImageUrl(b.propertyImage);

              return (
              <div key={b.id}
                className="card border-0 shadow-sm overflow-hidden hover-lift group"
                style={{ borderRadius: 'var(--radius-xl)', cursor: 'pointer', borderLeft: `6px solid ${bookingStatus(b.status).color}` }}
                onClick={() => setQuickViewBooking(b)}
              >
                <div className="row g-0">
                  {/* Left Side: Property Image Thumbnail */}
                  <div className="col-md-3 col-lg-2 d-none d-md-block position-relative bg-light">
                    <img src={imageUrl} alt="" onError={showFallbackImage} className="w-100 h-100 object-fit-cover" style={{ minHeight: '180px' }} />
                    <div className="position-absolute top-0 start-0 m-2">
                      <span className={`badge bg-${statusBadge(b.status)} shadow-sm rounded-pill px-3 py-2 fw-bolder`} style={{ letterSpacing: '0.5px', fontSize: '0.65rem' }}>{b.status}</span>
                    </div>

                  </div>

                  {/* Right Side: Data & Actions */}
                  <div className="col-md-9 col-lg-10 p-4 d-flex flex-column justify-content-center">
                    <div className="d-flex flex-column flex-lg-row justify-content-between gap-3">

                      {/* Info Block */}
                      <div className="flex-grow-1">
                        <div className="d-md-none mb-2">
                          <span className={`badge bg-${statusBadge(b.status)} rounded-pill px-3 py-1 fw-bold`} style={{ fontSize: '0.65rem' }}>{b.status}</span>
                        </div>
                        <div className="d-flex align-items-center gap-2 mb-1">
                          {landlord && b.status === 'PENDING' && (
                            <input type="checkbox" className="form-check-input m-0" style={{ width: '1.2rem', height: '1.2rem', cursor: 'pointer' }}
                              checked={selected.has(b.id)} onChange={e => toggleSelect(b.id, e)} onClick={e => e.stopPropagation()} />
                          )}
                          <h4 className="fw-bolder m-0 text-truncate" style={{ fontFamily: 'Outfit', color: 'var(--secondary)', maxWidth: '90%' }}>{b.propertyTitle}</h4>
                        </div>
                        <div className="text-muted d-flex align-items-center gap-2 mb-3 fw-medium" style={{ fontSize: '0.9rem' }}>
                          <i className="bi bi-geo-alt-fill text-primary" /> {b.propertyAddress}
                        </div>

                        <div className="d-flex flex-wrap gap-4 px-3 py-2 rounded-4 border border-light" style={{ background: '#f8fafc', display: 'inline-flex' }}>
                          {b.roomLabel && (
                            <>
                              <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.85rem' }}>
                                <i className="bi bi-door-open-fill text-primary opacity-75" />
                                <span>Room: <strong className="text-dark">{b.roomLabel}</strong></span>
                              </div>
                              <div className="vr border-light d-none d-md-block" />
                            </>
                          )}
                          <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.85rem' }}>
                            <i className="bi bi-calendar-check-fill text-primary opacity-75" />
                            <span>Move in: <strong className="text-dark">{formatDay(b.moveInDate)}</strong></span>
                          </div>
                          <div className="vr border-light d-none d-md-block" />
                          <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.85rem' }}>
                            <i className="bi bi-cash-coin text-primary opacity-75" />
                            <span>Rent: <strong className="text-dark">{rupees(b.bookingAmount)}/mo</strong></span>
                          </div>
                          {b.durationMonths && (
                            <>
                              <div className="vr border-light d-none d-md-block" />
                              <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.85rem' }}>
                                <i className="bi bi-hourglass-split text-primary opacity-75" />
                                <span>Lease: <strong className="text-dark">{b.durationMonths} mo</strong></span>
                              </div>
                            </>
                          )}
                          <div className="vr border-light d-none d-md-block" />
                          <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.85rem' }}>
                            <i className="bi bi-clock-fill text-primary opacity-75" />
                            <span>Requested: <strong className="text-dark">{new Date(b.createdAt).toLocaleDateString()}</strong></span>
                          </div>
                        </div>

                        {landlord && wasAccepted(b.status) && (
                          <div className="small mt-2" onClick={e => e.stopPropagation()}>
                            <span className="fw-semibold me-3">{rentLabel(b)}</span>
                            <Link to={`/leases/booking/${b.id}`} className="fw-semibold"><i className="bi bi-file-earmark-text-fill me-1" />Lease agreement</Link>
                          </div>
                        )}

                        {b.activeNotice && (
                          <div className="alert alert-warning py-2 px-3 mt-3 mb-0 small rounded-3">
                            <i className="bi bi-exclamation-triangle-fill me-2" />
                            Vacate notice: leave by <strong>{b.activeNotice.vacateDate}</strong> ({b.activeNotice.noticeDays} days)
                          </div>
                        )}

                        {/* Landlord view: Show who requested it */}
                        {landlord && (
                          <div className="d-flex align-items-center gap-3 mt-3">
                            <div className="rounded-circle text-white fw-bold d-flex align-items-center justify-content-center flex-shrink-0 border"
                              style={{ width: 32, height: 32, background: b.studentImage ? 'white' : 'linear-gradient(135deg,var(--primary),#6366f1)', fontSize: '0.75rem' }}>
                              {b.studentImage ? <img {...smallImage(b.studentImage)} className="w-100 h-100 rounded-circle object-fit-cover" alt="Student" /> : initials}
                            </div>
                            <div className="fw-bold" style={{ color: 'var(--secondary)', fontSize: '0.9rem' }}>
                              <Link to={`/users/${b.studentId}/profile`} onClick={e => e.stopPropagation()}>{b.studentName}</Link>
                              {b.studentVerified && <i className="bi bi-patch-check-fill text-success ms-1" title="Verified student" />}
                            </div>
                          </div>
                        )}

                        {!landlord && (
                          <BookingActions booking={b} onRefresh={reloadBookings} />
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="d-flex flex-row flex-lg-column align-items-start align-items-lg-end gap-2 justify-content-center mt-3 mt-lg-0" style={{ minWidth: '160px' }}>
                        {landlord && b.status === 'PENDING' && (
                          <>
                            <button className="btn btn-success rounded-pill fw-bold px-4 py-2 w-100 shadow-sm d-flex justify-content-center align-items-center" onClick={e => handleStatusUpdate(b.id, 'APPROVED', e)} disabled={updatingId === b.id}>
                              {updatingId === b.id ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-check-circle-fill me-2" />Approve</>}
                            </button>
                            <button className="btn btn-outline-danger rounded-pill fw-bold px-4 py-2 w-100 d-flex justify-content-center align-items-center" onClick={e => handleStatusUpdate(b.id, 'REJECTED', e)} disabled={updatingId === b.id}>
                              <i className="bi bi-x-circle-fill me-2" />Reject
                            </button>
                          </>
                        )}
                        {landlord && b.status === 'CONFIRMED' && !b.activeNotice && (
                          <button className="btn btn-outline-warning rounded-pill fw-bold px-4 py-2 w-100" onClick={e => { e.stopPropagation(); setNoticeBooking(b) }}>
                            <i className="bi bi-envelope-exclamation me-2" />Issue vacate notice
                          </button>
                        )}
                        {!landlord && (b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                          <button className="btn btn-outline-danger rounded-pill fw-bold px-4 py-2 w-100 shadow-sm" onClick={e => handleCancel(b, e)} disabled={updatingId === b.id}>
                            {updatingId === b.id ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-trash-fill me-2" />{b.status === 'PENDING' ? 'Cancel request' : 'Cancel booking'}</>}
                          </button>
                        )}
                        <div className="text-primary mt-auto text-end fw-bold d-none d-lg-block" style={{ fontSize: '0.8rem', opacity: 0, transition: 'opacity 0.2s' }}>
                          View Details <i className="bi bi-arrow-right ms-1" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="d-flex justify-content-center align-items-center gap-3 mt-5">
              <button className="btn btn-outline-secondary rounded-circle" aria-label="Previous page" disabled={page === 1} onClick={() => setCurrentPage(page - 1)} style={{ width: 40, height: 40 }}>
                <i className="bi bi-chevron-left" />
              </button>
              <div className="fw-bold text-muted" style={{ fontSize: '0.9rem' }}>
                Page <span className="text-dark">{page}</span> of {totalPages}
              </div>
              <button className="btn btn-outline-secondary rounded-circle" aria-label="Next page" disabled={page === totalPages} onClick={() => setCurrentPage(page + 1)} style={{ width: 40, height: 40 }}>
                <i className="bi bi-chevron-right" />
              </button>
            </div>
          )}
        </>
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