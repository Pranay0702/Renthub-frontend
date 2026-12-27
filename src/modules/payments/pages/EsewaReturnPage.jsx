import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import { recheckEsewa, verifyEsewa } from '@/services/paymentService'
import { rupees } from '@/shared/utils/format'

const VIEWS = {
  CHECKING: { icon: 'bi-hourglass-split', color: 'var(--primary)', title: 'Confirming your payment', text: 'Please keep this page open while we check with eSewa.' },
  SUCCESS:  { icon: 'bi-check-circle-fill', color: 'var(--success)', title: 'Payment received', text: 'Your landlord has been told. You can find this payment in your history.' },
  PENDING:  { icon: 'bi-hourglass-split', color: 'var(--amber)', title: 'Payment not confirmed yet', text: 'eSewa has not confirmed this payment. If money left your account, check again in a few minutes and do not pay twice.' },
  FAILED:   { icon: 'bi-x-circle-fill', color: 'var(--danger)', title: 'Payment not completed', text: 'eSewa did not complete this payment. You can try again from your bookings.' },
  ERROR:    { icon: 'bi-exclamation-triangle-fill', color: 'var(--danger)', title: 'We could not check this payment', text: '' },
}

/** eSewa sends the browser here. The result always comes from our server, never from the address bar. */
export default function EsewaReturnPage({ failed = false }) {
  const [params] = useSearchParams()
  const data = params.get('data')
  const paymentId = params.get('payment')
  const usable = failed ? paymentId : data
  const [result, setResult] = useState(usable ? { view: 'CHECKING' } : { view: 'ERROR', text: 'The link from eSewa is incomplete.' })

  useEffect(() => {
    if (!usable) return
    let current = true
    ;(failed ? recheckEsewa(paymentId) : verifyEsewa(data))
      .then(payment => { if (current) setResult({ view: VIEWS[payment.paymentStatus] ? payment.paymentStatus : 'PENDING', payment }) })
      .catch(err => { if (current) setResult({ view: 'ERROR', text: errorMessage(err) }) })
    return () => { current = false }
  }, [usable, failed, data, paymentId])

  const view = VIEWS[result.view]
  return (
    <div className="container py-5" style={{ maxWidth: 520 }}>
      <div className="panel text-center p-5" role="status">
        <i className={`bi ${view.icon} d-block mb-3`} style={{ fontSize: '3rem', color: view.color }} />
        <h2 className="fw-bolder fs-3" style={{ fontFamily: 'Outfit' }}>{view.title}</h2>
        {result.payment && <div className="fw-bold fs-4 my-2">{rupees(result.payment.amount)}</div>}
        {result.payment && <div className="small text-muted mb-2">Month {result.payment.monthNumber} rent</div>}
        <p className="text-muted">{result.text || view.text}</p>
        {result.view !== 'CHECKING' && (
          <div className="d-flex flex-wrap justify-content-center gap-2 mt-3">
            <Link to="/student/payments" className="btn-rh btn-rh-primary px-4">Payment history</Link>
            <Link to="/student/bookings" className="btn-rh btn-rh-outline px-4">My bookings</Link>
          </div>
        )}
      </div>
    </div>
  )
}
