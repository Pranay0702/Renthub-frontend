import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api, { getFullImageUrl } from '@/api/axios'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'

const METHODS = [
  { id: 'CASH', label: 'Cash', icon: 'bi-cash-stack' },
  { id: 'ONLINE', label: 'Online', icon: 'bi-globe2' },
]

export default function BookingActions({ booking, onRefresh }) {
  const [method, setMethod] = useState('CASH')
  const [paying, setPaying] = useState(false)
  const [lease, setLease] = useState(null)
  const [leaseLoading, setLeaseLoading] = useState(false)

  const isConfirmed = booking.status === 'CONFIRMED' || booking.status === 'APPROVED'

  useEffect(() => {
    if (!isConfirmed) return
    setLeaseLoading(true)
    api.get(`/leases/booking/${booking.id}`)
      .then(res => setLease(res.data.data))
      .catch(() => setLease(null))
      .finally(() => setLeaseLoading(false))
  }, [booking.id, isConfirmed])

  const handlePay = async () => {
    setPaying(true)
    try {
      await api.post('/payments/initiate', { bookingId: booking.id, paymentMethod: method })
      await api.post('/payments/complete', {
        bookingId: booking.id,
        paymentMethod: method,
        refId: `${method}-${Date.now()}`,
      })
      notifySuccess(`Payment (${method === 'CASH' ? 'Cash' : 'Online'}) recorded successfully`)
      onRefresh?.()
    } catch (err) {
      notifyError(err.response?.data?.message || 'Payment failed')
    } finally {
      setPaying(false)
    }
  }

  const handleGenerateLease = async () => {
    setLeaseLoading(true)
    try {
      const res = await api.post(`/leases/booking/${booking.id}/generate`)
      setLease(res.data.data)
      notifySuccess('Lease agreement generated')
    } catch (err) {
      notifyError(err.response?.data?.message || 'Could not generate lease')
    } finally {
      setLeaseLoading(false)
    }
  }

  const handleSignLease = async () => {
    try {
      const res = await api.patch(`/leases/booking/${booking.id}/sign`, null, { params: { asStudent: true } })
      setLease(res.data.data)
      notifySuccess('Lease signed')
    } catch (err) {
      notifyError(err.response?.data?.message || 'Could not sign lease')
    }
  }

  if (!isConfirmed) return null

  return (
    <div className="mt-3 p-4 rounded" style={{ background: 'var(--success-light)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 'var(--r-lg)' }}
      onClick={e => e.stopPropagation()}>
      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--success)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <i className="bi bi-check-circle-fill" /> Booking Approved — Next Steps
      </div>

      <div className="mb-3">
        <div className="small fw-bold text-muted mb-2">Pay rent</div>
        <div className="d-flex flex-wrap gap-2 mb-2">
          {METHODS.map(m => (
            <button key={m.id} type="button"
              className={`btn btn-sm rounded-pill ${method === m.id ? 'btn-success' : 'btn-outline-success'}`}
              onClick={() => setMethod(m.id)}>
              <i className={`bi ${m.icon} me-1`} />{m.label}
            </button>
          ))}
        </div>
        <button className="btn btn-success btn-sm rounded-pill fw-bold" onClick={handlePay} disabled={paying}>
          {paying ? 'Processing...' : `Pay Rs. ${Number(booking.bookingAmount || booking.totalAmount || 0).toLocaleString()}`}
        </button>
      </div>

      <div style={{ paddingTop: '0.75rem', borderTop: '1px solid rgba(16,185,129,0.2)' }}>
        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Lease Agreement</div>
        {leaseLoading ? (
          <span className="small text-muted">Loading lease...</span>
        ) : lease ? (
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <Link to={`/leases/booking/${booking.id}`}
              className="btn-rh btn-rh-outline" style={{ padding: '0.3rem 0.9rem', fontSize: '0.82rem' }}>
              <i className="bi bi-file-earmark-text-fill me-1" />View / Sign Lease
            </Link>
            {!lease.signedByStudent && (
              <button className="btn btn-dark btn-sm rounded-pill" onClick={handleSignLease}>
                Sign as tenant
              </button>
            )}
            {lease.signedByStudent && (
              <span className="badge bg-success rounded-pill">You signed</span>
            )}
          </div>
        ) : (
          <button className="btn btn-outline-dark btn-sm rounded-pill" onClick={handleGenerateLease}>
            Generate lease PDF
          </button>
        )}
      </div>
    </div>
  )
}
