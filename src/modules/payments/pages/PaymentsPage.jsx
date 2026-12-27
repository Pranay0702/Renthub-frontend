import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import { confirmCash, getLandlordPayments, getMyPayments, recheckPayment } from '@/services/paymentService'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import { rupees } from '@/shared/utils/format'
import { formatDay } from '@/shared/utils/dates'
import { useConfirm } from '@/shared/components/ConfirmProvider'

const STATUS = {
  SUCCESS:  { label: 'Paid',     color: 'success' },
  PENDING:  { label: 'Pending',  color: 'warning' },
  FAILED:   { label: 'Failed',   color: 'danger' },
  REFUNDED: { label: 'Refunded', color: 'secondary' },
}
const METHOD = { ESEWA: 'eSewa', KHALTI: 'Khalti', CASH: 'Cash' }

export default function PaymentsPage({ landlord = false }) {
  const confirm = useConfirm()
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

  const handleConfirmCash = async (p) => {
    if (!await confirm({ title: 'Cash received?', message: `Confirm that ${p.payerName} gave you ${rupees(p.amount)} in cash.`, confirmLabel: 'Yes, received' })) return
    run(p.id, confirmCash, () => notifySuccess('Cash payment confirmed'))
  }

  const handleRecheck = (p) => run(p.id, recheckPayment, (updated) => {
    if (updated.paymentStatus === 'SUCCESS') notifySuccess(`${METHOD[p.paymentMethod]} confirmed your payment`)
    else if (updated.paymentStatus === 'FAILED') notifyInfo(`${METHOD[p.paymentMethod]} reports that this payment was not completed`)
    else notifyInfo(`${METHOD[p.paymentMethod]} has not confirmed this payment yet`)
  })

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  const received = payments.filter(p => p.paymentStatus === 'SUCCESS').reduce((sum, p) => sum + Number(p.amount || 0), 0)

  return (
    <div className="container page" style={{ maxWidth: 980 }}>
      <header className="page-head">
        <div>
          <h1>{landlord ? 'Payments Received' : 'Payments'}</h1>
          <p>{landlord ? 'Rent paid by your tenants. Confirm cash once you have it in hand.' : 'Every month of rent you have paid, online or in cash.'}</p>
        </div>
        {payments.length > 0 && (
          <div className="stats mb-0" style={{ gridTemplateColumns: '1fr' }}><div><strong>{rupees(received)}</strong><span>{landlord ? 'Total received' : 'Total paid'}</span></div></div>
        )}
      </header>

      {payments.length === 0 ? (
        <div className="panel empty">
          <i className="bi bi-receipt" />
          <h3>No payments yet</h3>
          <p>{landlord ? 'Payments appear here when a tenant pays for an approved booking.' : 'After a booking is approved, pay from your bookings page.'}</p>
          <Link to={landlord ? '/landlord/bookings' : '/student/bookings'} className="btn-rh btn-rh-primary">View bookings</Link>
        </div>
      ) : (
        <div className="rows">
          {payments.map(p => {
            const status = STATUS[p.paymentStatus] || STATUS.PENDING
            const pending = p.paymentStatus === 'PENDING'
            const busy = busyId === p.id
            return (
              <div key={p.id} className="row-item flex-wrap">
                <div className="grow" style={{ flexBasis: 260 }}>
                  <div className="t">{p.propertyTitle}, month {p.monthNumber}</div>
                  <div className="muted" style={{ overflowWrap: 'anywhere' }}>
                    {landlord && p.payerName && `${p.payerName}, `}{METHOD[p.paymentMethod] || p.paymentMethod || 'Other'}{p.paidAt ? `, paid ${new Date(p.paidAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}` : p.dueDate ? `, due ${formatDay(p.dueDate)}` : ''}
                  </div>
                  {p.transactionReference && <div className="muted small" style={{ overflowWrap: 'anywhere' }}>Reference {p.transactionReference}</div>}
                </div>
                {landlord && pending && p.paymentMethod === 'CASH' && (
                  <button type="button" className="btn-rh btn-rh-primary px-3 py-2" disabled={busy} onClick={() => handleConfirmCash(p)}>{busy ? 'Saving...' : 'Confirm cash received'}</button>
                )}
                {!landlord && pending && p.paymentMethod !== 'CASH' && (
                  <button type="button" className="btn-rh btn-rh-outline px-3 py-2" disabled={busy} onClick={() => handleRecheck(p)}>{busy ? 'Checking...' : `Check with ${METHOD[p.paymentMethod]}`}</button>
                )}
                {!landlord && pending && p.paymentMethod === 'CASH' && <span className="muted">Waiting for the landlord to confirm</span>}
                <span className={`badge-rh badge-rh-${status.color === 'secondary' ? 'muted' : status.color}`}>{status.label}</span>
                <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{rupees(p.amount)}</strong>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
