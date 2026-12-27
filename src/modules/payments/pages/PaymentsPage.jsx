import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import { confirmCash, getLandlordPayments, getMyPayments, recheckEsewa } from '@/services/paymentService'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import { rupees } from '@/shared/utils/format'
import { formatDay } from '@/shared/utils/dates'

const STATUS = {
  SUCCESS:  { label: 'Paid',     color: 'success' },
  PENDING:  { label: 'Pending',  color: 'warning' },
  FAILED:   { label: 'Failed',   color: 'danger' },
  REFUNDED: { label: 'Refunded', color: 'secondary' },
}
const METHOD = {
  CASH:  { label: 'Cash',  icon: 'bi-cash-stack' },
  ESEWA: { label: 'eSewa', icon: 'bi-phone-fill' },
}

export default function PaymentsPage({ landlord = false }) {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(() => (landlord ? getLandlordPayments() : getMyPayments())
    .then(setPayments)
    .catch(err => notifyError(errorMessage(err, 'Could not load payment history')))
    .finally(() => setLoading(false)), [landlord])

  useEffect(() => { load() }, [load])

  const run = async (id, action, onDone) => {
    setBusyId(id)
    try {
      onDone(await action(id))
      await load()
    } catch (err) {
      notifyError(errorMessage(err, 'Could not update this payment'))
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmCash = (p) => {
    if (!window.confirm(`Confirm that you received ${rupees(p.amount)} in cash from ${p.payerName}?`)) return
    run(p.id, confirmCash, () => notifySuccess('Cash payment confirmed'))
  }

  const handleRecheck = (p) => run(p.id, recheckEsewa, (updated) => {
    if (updated.paymentStatus === 'SUCCESS') notifySuccess('eSewa confirmed your payment')
    else if (updated.paymentStatus === 'FAILED') notifyInfo('eSewa reports that this payment was not completed')
    else notifyInfo('eSewa has not confirmed this payment yet')
  })

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  const received = payments.filter(p => p.paymentStatus === 'SUCCESS').reduce((sum, p) => sum + Number(p.amount || 0), 0)

  return (
    <div className="container py-5 animate-fade-up">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h2 className="fw-bolder mb-1" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>
            {landlord ? 'Payments Received' : 'Payment History'}
          </h2>
          <p className="text-muted mb-0">
            {landlord ? 'Rent paid by your tenants. Confirm cash once you have it in hand.' : 'Your rent payments by cash or eSewa.'}
          </p>
        </div>
        {payments.length > 0 && (
          <div className="text-end">
            <div className="text-muted small">{landlord ? 'Total received' : 'Total paid'}</div>
            <div className="fw-bolder fs-4" style={{ fontFamily: 'Outfit', color: 'var(--success)' }}>{rupees(received)}</div>
          </div>
        )}
      </div>

      {payments.length === 0 ? (
        <div className="text-center py-5 panel">
          <i className="bi bi-wallet2 text-muted mb-3 d-block" style={{ fontSize: '2.5rem' }} />
          <h5 className="fw-bold">No payments yet</h5>
          <p className="text-muted">
            {landlord ? 'Payments appear here when a tenant pays for an approved booking.' : 'After a booking is approved, pay from your bookings page.'}
          </p>
          <Link to={landlord ? '/landlord/bookings' : '/student/bookings'} className="btn btn-primary rounded-pill px-4 mt-2">View bookings</Link>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {payments.map(p => {
            const status = STATUS[p.paymentStatus] || STATUS.PENDING
            const method = METHOD[p.paymentMethod] || { label: p.paymentMethod || 'Other', icon: 'bi-credit-card' }
            const pending = p.paymentStatus === 'PENDING'
            const canConfirm = landlord && pending && p.paymentMethod === 'CASH'
            const canRecheck = !landlord && pending && p.paymentMethod === 'ESEWA'
            return (
              <div key={p.id} className="card border-0 shadow-sm p-4" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                  <div>
                    <div className="fw-bolder fs-5" style={{ fontFamily: 'Outfit' }}>{rupees(p.amount)}</div>
                    <div className="fw-semibold" style={{ color: 'var(--text-sub)' }}>
                      {p.propertyTitle}{landlord && p.payerName && <span className="text-muted fw-normal"> · {p.payerName}</span>}
                    </div>
                    <div className="small">Month {p.monthNumber}{p.dueDate && `, due ${formatDay(p.dueDate)}`}</div>
                    <div className="text-muted small mt-1" style={{ overflowWrap: 'anywhere' }}>
                      <i className={`bi ${method.icon} me-1`} />{method.label}
                      {p.transactionReference && <> · Ref: {p.transactionReference}</>}
                    </div>
                  </div>
                  <span className={`badge bg-${status.color}-subtle text-${status.color}-emphasis rounded-pill px-3 py-2`}>{status.label}</span>
                </div>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
                  <span className="text-muted small">
                    {p.paidAt ? `Paid ${new Date(p.paidAt).toLocaleString()}` : `Started ${new Date(p.createdAt).toLocaleString()}`}
                  </span>
                  {canConfirm && (
                    <button className="btn btn-success btn-sm rounded-pill px-3 fw-bold" disabled={busyId === p.id} onClick={() => handleConfirmCash(p)}>
                      {busyId === p.id ? 'Saving...' : 'Confirm cash received'}
                    </button>
                  )}
                  {canRecheck && (
                    <button className="btn btn-outline-primary btn-sm rounded-pill px-3 fw-bold" disabled={busyId === p.id} onClick={() => handleRecheck(p)}>
                      {busyId === p.id ? 'Checking...' : 'Check with eSewa'}
                    </button>
                  )}
                  {!landlord && pending && p.paymentMethod === 'CASH' && (
                    <span className="small text-muted">Waiting for the landlord to confirm the cash</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
