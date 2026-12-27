import React from 'react'
import { Link } from 'react-router-dom'
import { formatMoment } from '@/shared/utils/nepalTime'
import { isOpenVisit, needsAnswer } from '@/shared/utils/visitStatus'
import '@/modules/booking/pages/bookings.css'

/** Dashboard line about the next visits. Shows nothing when none is planned. */
export default function UpcomingVisits({ visits, landlord = false }) {
  const upcoming = visits.filter(isOpenVisit).reverse()
  if (upcoming.length === 0) return null
  const toAnswer = upcoming.filter(v => needsAnswer(v, landlord)).length
  const next = upcoming.find(v => v.status === 'ACCEPTED')

  return (
    <Link className="next-steps d-flex flex-wrap align-items-center justify-content-between gap-2 text-reset mb-4" to={landlord ? '/landlord/visits' : '/student/visits'}>
      <span>
        <i className="bi bi-calendar2-week me-2" />
        {next ? <><strong>Next visit {formatMoment(next.visitAt)}</strong>, {next.propertyTitle}</> : <strong>{upcoming.length} visit{upcoming.length === 1 ? '' : 's'} asked for</strong>}
      </span>
      <span className="link">{toAnswer > 0 ? `${toAnswer} waiting for your answer` : 'See visits'}</span>
    </Link>
  )
}
