import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import { initiatePayment, redirectToEsewa } from '@/services/paymentService'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { rupees } from '@/shared/utils/format'
import { daysFromToday, formatDay } from '@/shared/utils/dates'

const METHODS = [
  { id: 'ESEWA', label: 'eSewa', icon: 'bi-phone-fill' },
  { id: 'CASH', label: 'Cash', icon: 'bi-cash-stack' },
]

/** What a student does after the landlord approves: pay each month's rent and sign the lease. */
export default function BookingActions({ booking, onRefresh }) {
  const [method, setMethod] = useState('ESEWA')
  const [paying, setPaying] = useState(false)

  if (booking.status !== 'CONFIRMED') return null

  const month = booking.nextPaymentMonth // null when nothing is owed
  const overdue = booking.nextPaymentDue && booking.nextPaymentDue < daysFromToday(0)

  const handlePay = async () => {
    setPaying(true)
    try {
      const result = await initiatePayment(booking.id, method, month)
      if (method === 'ESEWA') {
        redirectToEsewa(result) // leaves this page, so keep the button busy
        return
      }
      notifySuccess('Your landlord will confirm once the cash is received')
      onRefresh?.()
    } catch (err) {
      notifyError(errorMessage(err, 'Payment could not be started'))
      onRefresh?.()
    }
    setPaying(false)
  }

  return (
    <div className="mt-3 p-4" style={{ background: 'var(--success-light)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 'var(--r-lg)', cursor: 'default' }}
      onClick={e => e.stopPropagation()}>
      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--success)', marginBottom: '1rem' }}>
        <i className="bi bi-check-circle-fill me-2" />Booking approved. Next steps
      </div>

      <div className="mb-3">
        <div className="small fw-bold text-muted mb-2">1. Pay your rent each month</div>
        {booking.paidMonths > 0 && (
          <span className="badge bg-success rounded-pill px-3 py-2 mb-2"><i className="bi bi-check-lg me-1" />
            {booking.paidMonths}{booking.durationMonths ? ` of ${booking.durationMonths}` : ''} months paid
          </span>
        )}
        {month && (
          <>
            <p className={`small mb-2 ${overdue ? 'text-danger fw-bold' : ''}`}>
              Month {month}{booking.nextPaymentDue && <>, {overdue ? 'was due' : 'due'} {formatDay(booking.nextPaymentDue)}</>}
            </p>
            {booking.paymentStatus === 'PENDING' && (
              <p className="small mb-2">
                A payment is waiting for confirmation. <Link to="/student/payments">See its status</Link> before paying again.
              </p>
            )}
            {booking.paymentStatus === 'FAILED' && <p className="small text-danger mb-2">Your last payment was not completed.</p>}
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div className="btn-group" role="group" aria-label="Payment method">
                {METHODS.map(m => (
                  <button key={m.id} type="button" aria-pressed={method === m.id}
                    className={`btn btn-sm ${method === m.id ? 'btn-success' : 'btn-outline-success'}`}
                    onClick={() => setMethod(m.id)}>
                    <i className={`bi ${m.icon} me-1`} />{m.label}
                  </button>
                ))}
              </div>
              <button className="btn btn-success btn-sm rounded-pill fw-bold px-3" onClick={handlePay} disabled={paying}>
                {paying ? 'Please wait...' : method === 'CASH' ? `Pay ${rupees(booking.bookingAmount)} in cash` : `Pay ${rupees(booking.bookingAmount)} with eSewa`}
              </button>
            </div>
          </>
        )}
      </div>

      <div style={{ paddingTop: '0.75rem', borderTop: '1px solid rgba(16,185,129,0.2)' }}>
        <div className="small fw-bold text-muted mb-2">2. Read and sign the lease</div>
        <Link to={`/leases/booking/${booking.id}`} className="btn-rh btn-rh-outline" style={{ padding: '0.35rem 0.9rem', fontSize: '0.82rem' }}>
          <i className="bi bi-file-earmark-text-fill me-1" />Open lease agreement
        </Link>
      </div>
    </div>
  )
}
