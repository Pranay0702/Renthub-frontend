import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import { goToCheckout, initiatePayment } from '@/services/paymentService'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { rupees } from '@/shared/utils/format'
import { daysFromToday, formatDay } from '@/shared/utils/dates'

/** What a student does after the landlord approves: pay each month's rent and sign the lease. */
export default function BookingActions({ booking, methods, onRefresh }) {
  const [chosen, setChosen] = useState(null)
  const [paying, setPaying] = useState(false)

  if (booking.status !== 'CONFIRMED') return null

  const method = methods.find(m => m.method === chosen) || methods[0]
  const month = booking.nextPaymentMonth // null when nothing is owed
  const overdue = booking.nextPaymentDue && booking.nextPaymentDue < daysFromToday(0)

  const handlePay = async () => {
    setPaying(true)
    try {
      const result = await initiatePayment(booking.id, method.method, month)
      if (result.checkoutUrl) {
        goToCheckout(result) // leaves this page, so keep the button busy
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
    <div className="next-steps">
      <h3>Booking approved. Next steps</h3>
      <p>
        {booking.paidMonths > 0 && <><strong>{booking.paidMonths}{booking.durationMonths ? ` of ${booking.durationMonths}` : ''} months paid.</strong> </>}
        {month && <span className={overdue ? 'text-danger fw-semibold' : ''}>Rent for month {month}{booking.nextPaymentDue && ` ${overdue ? 'was due' : 'is due'} on ${formatDay(booking.nextPaymentDue)}`}.</span>}
        {month && booking.paymentStatus === 'PENDING' && <> A payment is waiting for confirmation. <Link className="link" to="/student/payments">See its status</Link> before paying again.</>}
        {month && booking.paymentStatus === 'FAILED' && <span className="text-danger"> Your last payment was not completed.</span>}
      </p>
      <div className="d-flex flex-wrap align-items-center gap-2">
        {month && method && (
          <>
            <div className="seg" role="group" aria-label="Payment method">
              {methods.map(m => <button key={m.method} type="button" aria-pressed={m === method} onClick={() => setChosen(m.method)}>{m.label}</button>)}
            </div>
            <button type="button" className="btn-rh btn-rh-primary px-3 py-2" onClick={handlePay} disabled={paying}>
              {paying ? 'Please wait...' : `Pay ${rupees(booking.bookingAmount)} ${method.method === 'CASH' ? 'in cash' : `with ${method.label}`}`}
            </button>
          </>
        )}
        <Link to={`/leases/booking/${booking.id}`} className="btn-rh btn-rh-outline px-3 py-2">Open lease agreement</Link>
      </div>
      {month && method?.testMode && <p className="form-hint mb-0">{method.label} is in test mode. No real money is moved.</p>}
    </div>
  )
}
