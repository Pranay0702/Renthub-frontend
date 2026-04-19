import React, { useState, useEffect } from 'react'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import api from '@/api/axios'

export default function BookingsPage({ landlord }) {
  const [bookings, setBookings]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const url = landlord ? '/bookings/landlord' : '/bookings/my'
    api.get(url)
      .then(res => setBookings(res.data.data))
      .catch(() => toast.error('Failed to load bookings'))
      .finally(() => setLoading(false))
  }, [landlord])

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
    } finally {
      setUpdatingId(null)
    }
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
    } finally {
      setUpdatingId(null)
    }
  }

  const getStatusColor = (status) => {
    switch(status) {
        case 'APPROVED': return 'success';
        case 'PENDING': return 'warning';
        case 'REJECTED': return 'danger';
        case 'CANCELLED': return 'secondary';
        default: return 'secondary';
    }
  }

  if (loading) return (
    <div className="spinner-overlay"><div className="spinner-border" style={{ color: 'var(--primary)', width: '3rem', height: '3rem' }} /></div>
  )

  return (
    <div className="container py-5 animate-fade-up">
      <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)', marginBottom: '0.2rem' }}>
        {landlord ? 'Booking Requests' : 'My Bookings'}
      </h2>
      <p className="text-muted mb-5" style={{ fontSize: '1.1rem' }}>
        {landlord ? 'Review and respond to incoming student booking requests.' : 'Track all your rental booking requests.'}
      </p>

      {bookings.length === 0 ? (
        <div className="panel p-5 text-center shadow-sm">
          <div className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3" style={{ width: 80, height: 80, background: 'var(--bg-main)', color: 'var(--text-muted)' }}>
              <i className="bi bi-calendar2-x fs-1" />
          </div>
          <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)' }}>No bookings found</h4>
          <p className="text-muted mb-0" style={{ fontSize: '1.05rem' }}>{landlord ? 'No booking requests have been received yet.' : 'You have not made any booking requests yet.'}</p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {bookings.map((b, i) => (
            <div 
              key={b.id} 
              className="panel p-4 shadow-sm position-relative" 
              style={{ cursor: 'pointer', transition: 'var(--transition-normal)' }}
              onMouseOver={e => {e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderColor = 'var(--primary-light)'}}
              onMouseOut={e => {e.currentTarget.style.transform = 'none'; e.currentTarget.style.borderColor = 'var(--border-light)'}}
              onClick={() => navigate(`/properties/${b.propertyId}`)}
            >
              <div className="d-flex flex-wrap justify-content-between gap-4">
                <div style={{ flex: 1, minWidth: 280 }}>
                  <div className="d-flex align-items-center gap-2 mb-2">
                      <span className={`badge bg-${getStatusColor(b.status)} rounded-pill px-3`} style={{ fontSize: '0.75rem', fontWeight: 600 }}>{b.status}</span>
                      <small className="text-muted" style={{ fontSize: '0.85rem' }}>Requested on {new Date(b.createdAt).toLocaleDateString()}</small>
                  </div>
                  <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)', marginBottom: '0.5rem' }}>{b.propertyTitle}</h4>
                  
                  <div className="d-flex flex-wrap gap-4 mt-3">
                      <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.95rem' }}>
                        <i className="bi bi-geo-alt fs-5 text-primary" />
                        {b.propertyAddress}
                      </div>
                      <div className="d-flex align-items-center gap-2 text-muted" style={{ fontSize: '0.95rem' }}>
                        <i className="bi bi-calendar-event fs-5 text-primary" />
                        Requested Move-in: <strong className="text-dark">{b.moveInDate}</strong>
                      </div>
                  </div>

                  {landlord && (
                    <div className="mt-4 p-3 rounded-4 bg-light border border-light d-flex flex-wrap align-items-center gap-4">
                      <div className="d-flex align-items-center gap-3">
                         <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold" style={{ width: 40, height: 40 }}>
                             {b.studentName.charAt(0)}
                         </div>
                         <div>
                             <div style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)' }}>{b.studentName}</div>
                             <div className="text-muted" style={{ fontSize: '0.85rem' }}>Student Applicant</div>
                         </div>
                      </div>
                      <div className="d-flex align-items-center gap-2 px-3 py-2 bg-white rounded-pill border shadow-sm">
                        <i className="bi bi-telephone-fill text-muted" />
                        <span style={{ fontWeight: 500 }}>{b.studentPhone}</span>
                      </div>
                    </div>
                  )}

                  {b.message && (
                    <div
                      className="mt-3 p-3 rounded-4"
                      style={{ background: '#f8fafc', fontSize: '0.95rem', color: '#334155', fontStyle: 'italic', borderLeft: '4px solid var(--primary-light)' }}
                    >
                      "{b.message}"
                    </div>
                  )}
                </div>

                {/* Actions align right */}
                <div className="d-flex flex-column align-items-end justify-content-center gap-3 mt-3 mt-md-0" style={{ minWidth: '150px' }}>
                  {landlord && b.status === 'PENDING' && (
                    <div className="d-flex flex-column gap-2 w-100">
                      <button
                        className="btn-rh btn-rh-success w-100"
                        onClick={(e) => handleStatusUpdate(b.id, 'APPROVED', e)}
                        disabled={updatingId === b.id}
                      >
                        {updatingId === b.id ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-check-lg me-1" />Approve</>}
                      </button>
                      <button
                        className="btn-rh btn-rh-danger-outline w-100"
                        onClick={(e) => handleStatusUpdate(b.id, 'REJECTED', e)}
                        disabled={updatingId === b.id}
                      >
                        <i className="bi bi-x-lg me-1" />Reject
                      </button>
                    </div>
                  )}
                  
                  {/* Student cancel */}
                  {!landlord && b.status === 'PENDING' && (
                    <button
                      className="btn-rh btn-rh-danger-outline w-100"
                      onClick={(e) => handleCancel(b.id, e)}
                      disabled={updatingId === b.id}
                    >
                      {updatingId === b.id ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-x-circle me-1" />Cancel</>}
                    </button>
                  )}
                  <span className="text-muted d-block mt-auto text-end" style={{ fontSize: '0.85rem' }}>
                    Click anywhere to view property
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
