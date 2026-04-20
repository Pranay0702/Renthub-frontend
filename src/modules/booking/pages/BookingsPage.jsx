import React, { useState, useEffect, useMemo } from 'react'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import api from '@/api/axios'

// ── helpers ─────────────────────────────────────────────────────
const startOfWeek = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - d.getDay()) // Sunday
  return d
}
const startOfMonth = () => {
  const d = new Date()
  d.setDate(1); d.setHours(0, 0, 0, 0)
  return d
}

export default function BookingsPage({ landlord }) {
  const [bookings, setBookings]     = useState([])
  const [loading, setLoading]       = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const navigate = useNavigate()

  // ── Filters ──
  const [period, setPeriod]         = useState('week')   // week | month | all
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [nameFilter, setNameFilter] = useState('')
  const [dateFrom, setDateFrom]     = useState('')
  const [dateTo, setDateTo]         = useState('')

  useEffect(() => {
    const url = landlord ? '/bookings/landlord' : '/bookings/my'
    api.get(url)
      .then(res => setBookings(res.data.data || []))
      .catch(() => toast.error('Failed to load bookings'))
      .finally(() => setLoading(false))
  }, [landlord])

  // ── Filtered bookings ──────────────────────────────────────────
  const filtered = useMemo(() => {
    return bookings.filter(b => {
      const created = new Date(b.createdAt)

      // Period filter
      if (period === 'week'  && created < startOfWeek())  return false
      if (period === 'month' && created < startOfMonth()) return false

      // Custom date range
      if (dateFrom && created < new Date(dateFrom)) return false
      if (dateTo   && created > new Date(new Date(dateTo).setHours(23, 59, 59))) return false

      // Status filter
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false

      // Name filter (student name for landlord, property title for student)
      const searchTarget = landlord
        ? (b.studentName || '').toLowerCase()
        : (b.propertyTitle || '').toLowerCase()
      if (nameFilter && !searchTarget.includes(nameFilter.toLowerCase())) return false

      return true
    })
  }, [bookings, period, statusFilter, nameFilter, dateFrom, dateTo, landlord])

  // ── Actions ───────────────────────────────────────────────────
  const handleStatusUpdate = async (id, status, e) => {
    e.stopPropagation()
    const label = status === 'APPROVED' ? 'approve' : 'reject'
    if (!window.confirm(`Are you sure you want to ${label} this booking request?`)) return
    setUpdatingId(id)
    try {
      const res = await api.patch(`/bookings/${id}/status`, null, { params: { status } })
      setBookings(prev => prev.map(b => b.id === id ? res.data.data : b))
      toast.success(`Booking ${status.toLowerCase()} successfully`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed')
    } finally { setUpdatingId(null) }
  }

  const handleCancel = async (id, e) => {
    e.stopPropagation()
    if (!window.confirm('Cancel this booking request?')) return
    setUpdatingId(id)
    try {
      const res = await api.patch(`/bookings/${id}/cancel`)
      setBookings(prev => prev.map(b => b.id === id ? res.data.data : b))
      toast.success('Booking cancelled')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancel failed')
    } finally { setUpdatingId(null) }
  }

  const statusBadgeColor = s => ({ APPROVED: 'success', PENDING: 'warning', REJECTED: 'danger', CANCELLED: 'secondary' }[s] || 'secondary')

  const clearFilters = () => {
    setPeriod('week'); setStatusFilter('ALL'); setNameFilter(''); setDateFrom(''); setDateTo('')
  }

  if (loading) return (
    <div className="spinner-overlay"><div className="spinner-border" style={{ color: 'var(--primary)', width: '3rem', height: '3rem' }} /></div>
  )

  const periodLabels = { week: 'This Week', month: 'This Month', all: 'All Time' }
  const statuses = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']

  return (
    <div className="container py-5 animate-fade-up">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)', marginBottom: '0.2rem' }}>
            {landlord ? 'Booking Requests' : 'My Bookings'}
          </h2>
          <p className="text-muted mb-0" style={{ fontSize: '1rem' }}>
            {landlord ? 'Review and respond to incoming student booking requests.' : 'Track all your rental booking requests.'}
          </p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: 'var(--primary-light)', color: 'var(--primary)', fontSize: '0.85rem' }}>
            {filtered.length} result{filtered.length !== 1 && 's'}
          </span>
          <button className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={clearFilters}>
            <i className="bi bi-x-circle me-1" />Reset filters
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card border-0 shadow-sm p-4 mb-5" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
        <div className="row g-3 align-items-end">
          {/* Period quick buttons */}
          <div className="col-12 col-lg-auto">
            <label className="form-label small fw-bold text-muted text-uppercase mb-2" style={{ letterSpacing: '0.5px', fontSize: '0.7rem' }}>Time Period</label>
            <div className="btn-group" role="group">
              {['week', 'month', 'all'].map(p => (
                <button
                  key={p}
                  type="button"
                  className={`btn btn-sm fw-bold px-3 ${period === p ? 'btn-primary' : 'btn-outline-secondary'}`}
                  style={{ borderRadius: p === 'week' ? '20px 0 0 20px' : p === 'all' ? '0 20px 20px 0' : 0 }}
                  onClick={() => setPeriod(p)}
                >
                  {periodLabels[p]}
                </button>
              ))}
            </div>
          </div>

          {/* Status */}
          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label small fw-bold text-muted text-uppercase mb-2" style={{ letterSpacing: '0.5px', fontSize: '0.7rem' }}>Status</label>
            <select className="form-select form-select-sm rounded-pill" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              {statuses.map(s => <option key={s} value={s}>{s === 'ALL' ? 'All Statuses' : s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
          </div>

          {/* Name search */}
          <div className="col-12 col-md-4 col-lg-3">
            <label className="form-label small fw-bold text-muted text-uppercase mb-2" style={{ letterSpacing: '0.5px', fontSize: '0.7rem' }}>
              {landlord ? 'Search by Student' : 'Search by Property'}
            </label>
            <div className="input-group input-group-sm">
              <span className="input-group-text border-end-0 bg-white rounded-pill-start" style={{ borderRadius: '20px 0 0 20px' }}>
                <i className="bi bi-search text-muted" />
              </span>
              <input
                type="text"
                className="form-control border-start-0 shadow-none"
                style={{ borderRadius: '0 20px 20px 0' }}
                placeholder={landlord ? 'Student name...' : 'Property title...'}
                value={nameFilter}
                onChange={e => setNameFilter(e.target.value)}
              />
            </div>
          </div>

          {/* Date from */}
          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label small fw-bold text-muted text-uppercase mb-2" style={{ letterSpacing: '0.5px', fontSize: '0.7rem' }}>From Date</label>
            <input
              type="date"
              className="form-control form-control-sm rounded-pill"
              value={dateFrom}
              onChange={e => { setDateFrom(e.target.value); setPeriod('all') }}
            />
          </div>

          {/* Date to */}
          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label small fw-bold text-muted text-uppercase mb-2" style={{ letterSpacing: '0.5px', fontSize: '0.7rem' }}>To Date</label>
            <input
              type="date"
              className="form-control form-control-sm rounded-pill"
              value={dateTo}
              onChange={e => { setDateTo(e.target.value); setPeriod('all') }}
            />
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="panel p-5 text-center shadow-sm">
          <div className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3" style={{ width: 80, height: 80, background: 'var(--bg-main)', color: 'var(--text-muted)' }}>
            <i className="bi bi-calendar2-x fs-1" />
          </div>
          <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)' }}>No bookings match your filters</h4>
          <p className="text-muted mb-3">Try adjusting the time period, status, or search term.</p>
          <button className="btn btn-outline-primary rounded-pill px-4" onClick={clearFilters}>Clear all filters</button>
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {filtered.map(b => (
            <div
              key={b.id}
              className="panel p-4 shadow-sm position-relative"
              style={{ cursor: 'pointer', transition: 'var(--transition-normal)', borderLeft: `4px solid ${b.status === 'APPROVED' ? '#059669' : b.status === 'REJECTED' ? '#dc2626' : b.status === 'CANCELLED' ? '#94a3b8' : '#d97706'}` }}
              onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderRightColor = 'var(--primary-light)' }}
              onMouseOut={e => { e.currentTarget.style.transform = 'none' }}
              onClick={() => navigate(`/properties/${b.propertyId}`)}
            >
              <div className="d-flex flex-wrap justify-content-between gap-4">
                <div style={{ flex: 1, minWidth: 280 }}>
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <span className={`badge bg-${statusBadgeColor(b.status)} rounded-pill px-3`} style={{ fontSize: '0.75rem', fontWeight: 600 }}>{b.status}</span>
                    <small className="text-muted" style={{ fontSize: '0.85rem' }}>Requested on {new Date(b.createdAt).toLocaleDateString()}</small>
                  </div>
                  <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)', marginBottom: '0.5rem' }}>{b.propertyTitle}</h4>

                  <div className="d-flex flex-wrap gap-4 mt-3">
                    <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.95rem' }}>
                      <i className="bi bi-geo-alt fs-5 text-primary" />{b.propertyAddress}
                    </div>
                    <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.95rem' }}>
                      <i className="bi bi-calendar-event fs-5 text-primary" />Move-in: <strong className="text-dark">{b.moveInDate}</strong>
                    </div>
                  </div>

                  {landlord && (
                    <div className="mt-4 p-3 rounded-4 bg-light border border-light d-flex flex-wrap align-items-center gap-4">
                      <div className="d-flex align-items-center gap-3">
                        <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold" style={{ width: 40, height: 40 }}>
                          {(b.studentName || 'S').charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)' }}>{b.studentName}</div>
                          <div className="text-muted" style={{ fontSize: '0.85rem' }}>Student Applicant</div>
                        </div>
                      </div>
                      {b.studentPhone && (
                        <div className="d-flex align-items-center gap-2 px-3 py-2 bg-white rounded-pill border shadow-sm">
                          <i className="bi bi-telephone-fill text-muted" />
                          <span style={{ fontWeight: 500 }}>{b.studentPhone}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {b.message && (
                    <div className="mt-3 p-3 rounded-4" style={{ background: '#f8fafc', fontSize: '0.95rem', color: '#334155', fontStyle: 'italic', borderLeft: '4px solid var(--primary-light)' }}>
                      "{b.message}"
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="d-flex flex-column align-items-end justify-content-center gap-3 mt-3 mt-md-0" style={{ minWidth: '150px' }}>
                  {landlord && b.status === 'PENDING' && (
                    <div className="d-flex flex-column gap-2 w-100">
                      <button className="btn-rh btn-rh-success w-100" onClick={e => handleStatusUpdate(b.id, 'APPROVED', e)} disabled={updatingId === b.id}>
                        {updatingId === b.id ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-check-lg me-1" />Approve</>}
                      </button>
                      <button className="btn-rh btn-rh-danger-outline w-100" onClick={e => handleStatusUpdate(b.id, 'REJECTED', e)} disabled={updatingId === b.id}>
                        <i className="bi bi-x-lg me-1" />Reject
                      </button>
                    </div>
                  )}
                  {!landlord && b.status === 'PENDING' && (
                    <button className="btn-rh btn-rh-danger-outline w-100" onClick={e => handleCancel(b.id, e)} disabled={updatingId === b.id}>
                      {updatingId === b.id ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-x-circle me-1" />Cancel</>}
                    </button>
                  )}
                  <span className="text-muted d-block mt-auto text-end" style={{ fontSize: '0.85rem' }}>Click to view property</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
