import React, { useState, useEffect, useMemo } from 'react'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import { useNavigate } from 'react-router-dom'
import api, { getFullImageUrl } from '@/api/axios'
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
const statusBadge = s => ({ APPROVED: 'success', CONFIRMED: 'success', PENDING: 'warning', REJECTED: 'danger', CANCELLED: 'secondary' }[s] || 'secondary')
const statusBorder = s => ({ APPROVED: '#059669', CONFIRMED: '#059669', PENDING: '#d97706', REJECTED: '#dc2626', CANCELLED: '#94a3b8' }[s] || '#94a3b8')

export default function BookingsPage({ landlord }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const navigate = useNavigate()


  // QuickView panel
  const [quickViewBooking, setQuickViewBooking] = useState(null)
  const [noticeBooking, setNoticeBooking] = useState(null)

  // Filters
  const [period, setPeriod] = useState('week')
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

  const reloadBookings = () => {
    return api.get(landlord ? '/bookings/landlord' : '/bookings/my')
      .then(res => setBookings(res.data.data || []))
      .catch(() => notifyError('Failed to load bookings'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    setLoading(true)
    reloadBookings()
  }, [landlord])

  // ── Filtered ────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return bookings.filter(b => {
      const created = new Date(b.createdAt)
      if (period === 'week' && created < startOfWeek()) return false
      if (period === 'month' && created < startOfMonth()) return false
      if (dateFrom && created < new Date(dateFrom)) return false
      if (dateTo && created > new Date(new Date(dateTo).setHours(23, 59, 59))) return false
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false
      const target = landlord ? (b.studentName || '').toLowerCase() : (b.propertyTitle || '').toLowerCase()
      if (nameFilter && !target.includes(nameFilter.toLowerCase())) return false
      return true
    })
  }, [bookings, period, statusFilter, nameFilter, dateFrom, dateTo, landlord])

  const totalPages = Math.ceil(filtered.length / pageSize)
  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, currentPage, pageSize])

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [filtered.length])

  // ── Actions ─────────────────────────────────────────────────
  const handleStatusUpdate = async (id, status, e) => {
    if (e) e.stopPropagation()
    const label = status === 'APPROVED' ? 'approve' : 'reject'
    if (!window.confirm(`Are you sure you want to ${label} this booking?`)) return
    setUpdatingId(id)
    try {
      const res = await api.patch(`/bookings/${id}/status`, null, { params: { status } })
      setBookings(prev => prev.map(b => b.id === id ? res.data.data : b))
      notifySuccess(`Booking ${status.toLowerCase()}`)
    } catch (err) {
      notifyError(err.response?.data?.message || 'Action failed')
    } finally { setUpdatingId(null) }
  }

  const handleCancel = async (id, e) => {
    e.stopPropagation()
    if (!window.confirm('Cancel this booking request?')) return
    setUpdatingId(id)
    try {
      const res = await api.patch(`/bookings/${id}/cancel`)
      setBookings(prev => prev.map(b => b.id === id ? res.data.data : b))
      notifySuccess('Cancelled')
    } catch (err) {
      notifyError(err.response?.data?.message || 'Cancel failed')
    } finally { setUpdatingId(null) }
  }



  // Bulk
  const toggleSelect = (id, e) => { e.stopPropagation(); setSelected(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n }) }
  const pendingIds = filtered.filter(b => b.status === 'PENDING').map(b => b.id)
  const selectedPending = [...selected].filter(id => pendingIds.includes(id))

  const handleBulkApprove = async () => {
    if (!window.confirm(`Approve ${selectedPending.length} bookings?`)) return
    for (const id of selectedPending) {
      try {
        const res = await api.patch(`/bookings/${id}/status`, null, { params: { status: 'APPROVED' } })
        setBookings(prev => prev.map(b => b.id === id ? res.data.data : b))
      } catch { }
    }
    setSelected(new Set()); notifySuccess('Bulk approval complete')
  }

  const clearFilters = () => { setPeriod('week'); setStatusFilter('ALL'); setNameFilter(''); setDateFrom(''); setDateTo('') }

  const statuses = ['ALL', 'PENDING', 'CONFIRMED', 'APPROVED', 'REJECTED', 'CANCELLED']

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
                placeholder={landlord ? 'Search by Student Name...' : 'Search by Property Title...'} value={nameFilter} onChange={e => setNameFilter(e.target.value)} />
            </div>
          </div>
          <div className="col-12">
            <div className="d-flex gap-2 align-items-center flex-wrap">
              <div className="d-flex gap-2 overflow-auto custom-scrollbar pb-1 flex-grow-1">
                {statuses.map(s => (
                  <button key={s} onClick={() => setStatusFilter(s)}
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
          <h4 className="fw-bolder mb-2" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>No bookings found</h4>
          <p className="text-muted mb-4 mx-auto" style={{ maxWidth: 380 }}>We couldn't find any bookings matching your current filters. Try adjusting your search or clear all filters.</p>
          <button className="btn btn-primary rounded-pill px-5 py-2 fw-bold shadow-sm" onClick={clearFilters}>
            <i className="bi bi-arrow-counterclockwise me-2" />Clear All Filters
          </button>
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
                style={{ borderRadius: 'var(--radius-xl)', cursor: 'pointer', borderLeft: `6px solid ${statusBorder(b.status)}` }}
                onClick={() => setQuickViewBooking(b)}
              >
                <div className="row g-0">
                  {/* Left Side: Property Image Thumbnail */}
                  <div className="col-md-3 col-lg-2 d-none d-md-block position-relative bg-light">
                    <img src={imageUrl} alt="Property" className="w-100 h-100 object-fit-cover" style={{ minHeight: '180px' }} />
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
                              <div className="vr border-light" />
                            </>
                          )}
                          <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.85rem' }}>
                            <i className="bi bi-calendar-check-fill text-primary opacity-75" />
                            <span>Move in: <strong className="text-dark">{b.moveInDate}</strong></span>
                          </div>
                          {b.durationMonths && (
                            <>
                              <div className="vr border-light" />
                              <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.85rem' }}>
                                <i className="bi bi-hourglass-split text-primary opacity-75" />
                                <span>Lease: <strong className="text-dark">{b.durationMonths} mo</strong></span>
                              </div>
                            </>
                          )}
                          <div className="vr border-light" />
                          <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.85rem' }}>
                            <i className="bi bi-clock-fill text-primary opacity-75" />
                            <span>Requested: <strong className="text-dark">{new Date(b.createdAt).toLocaleDateString()}</strong></span>
                          </div>
                        </div>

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
                              {b.studentImage ? <img src={getFullImageUrl(b.studentImage)} className="w-100 h-100 rounded-circle object-fit-cover" alt="Student" /> : initials}
                            </div>
                            <div className="fw-bold" style={{ color: 'var(--secondary)', fontSize: '0.9rem' }}>
                              {b.studentName} <span className="text-muted fw-normal ms-1 fw-medium">(Student)</span>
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
                        {landlord && (b.status === 'CONFIRMED' || b.status === 'APPROVED') && !b.activeNotice && (
                          <button className="btn btn-outline-warning rounded-pill fw-bold px-4 py-2 w-100" onClick={e => { e.stopPropagation(); setNoticeBooking(b) }}>
                            <i className="bi bi-envelope-exclamation me-2" />Issue vacate notice
                          </button>
                        )}
                        {!landlord && b.status === 'PENDING' && (
                          <button className="btn btn-outline-danger rounded-pill fw-bold px-4 py-2 w-100 shadow-sm" onClick={e => handleCancel(b.id, e)} disabled={updatingId === b.id}>
                            {updatingId === b.id ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-trash-fill me-2" />Cancel Request</>}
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
              <button className="btn btn-outline-secondary rounded-circle" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} style={{ width: 40, height: 40 }}>
                <i className="bi bi-chevron-left" />
              </button>
              <div className="fw-bold text-muted" style={{ fontSize: '0.9rem' }}>
                Page <span className="text-dark">{currentPage}</span> of {totalPages}
              </div>
              <button className="btn btn-outline-secondary rounded-circle" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)} style={{ width: 40, height: 40 }}>
                <i className="bi bi-chevron-right" />
              </button>
            </div>
          )}
        </>
      )}

      {/* QuickView Slide-out Panel */}
      <QuickViewPanel
        booking={quickViewBooking}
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