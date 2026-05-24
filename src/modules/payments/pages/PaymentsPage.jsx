import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '@/api/axios'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'

const statusColor = s => ({
  SUCCESS: 'success', PENDING: 'warning', FAILED: 'danger', REFUNDED: 'secondary',
}[s] || 'secondary')

export default function PaymentsPage() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/payments/my')
      .then(res => setPayments(res.data.data || []))
      .catch(() => notifyError('Could not load payment history'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="spinner-overlay"><div className="spinner-border text-primary" /></div>
  }

  return (
    <div className="container py-5 animate-fade-up">
      <div className="mb-4">
        <h2 className="fw-bolder mb-1" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>Payment History</h2>
        <p className="text-muted mb-0">All rent payments made through RentHub (cash or online)</p>
      </div>

      {payments.length === 0 ? (
        <div className="text-center py-5 panel">
          <i className="bi bi-wallet2 text-muted mb-3 d-block" style={{ fontSize: '2.5rem' }} />
          <h5 className="fw-bold">No payments yet</h5>
          <p className="text-muted">After a booking is approved, pay from your bookings page.</p>
          <Link to="/student/bookings" className="btn btn-primary rounded-pill px-4 mt-2">View bookings</Link>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {payments.map(p => (
            <div key={p.id} className="card border-0 shadow-sm p-4" style={{ borderRadius: 'var(--radius-xl)' }}>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                <div>
                  <div className="fw-bolder fs-5" style={{ fontFamily: 'Outfit' }}>
                    Rs. {Number(p.amount || 0).toLocaleString()}
                  </div>
                  <div className="text-muted small mt-1">
                    <i className="bi bi-credit-card me-1" />{p.paymentMethod || '—'}
                    {p.transactionReference && <> · Ref: {p.transactionReference}</>}
                  </div>
                </div>
                <span className={`badge bg-${statusColor(p.paymentStatus)} bg-opacity-10 text-${statusColor(p.paymentStatus)} rounded-pill px-3 py-2`}>
                  {p.paymentStatus}
                </span>
              </div>
              <div className="text-muted small mt-3">
                {p.paidAt ? `Paid ${new Date(p.paidAt).toLocaleString()}` : `Created ${new Date(p.createdAt).toLocaleString()}`}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
