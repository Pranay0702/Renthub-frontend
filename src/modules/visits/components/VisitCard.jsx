import React from 'react'
import { Link } from 'react-router-dom'
import { smallImage } from '@/api/axios'
import { formatMoment } from '@/shared/utils/nepalTime'
import { isOpenVisit, needsAnswer, visitStatus } from '@/shared/utils/visitStatus'
import '@/modules/booking/pages/bookings.css'

/** One visit, with the actions this person can take on it. */
export default function VisitCard({ visit, landlord, busy, onAccept, onDecline, onPropose, onCancel }) {
  const status = visitStatus(visit.status)
  const open = isOpenVisit(visit)
  const mine = needsAnswer(visit, landlord)
  const other = landlord ? { id: visit.studentId, name: visit.studentName } : { id: visit.landlordId, name: visit.landlordName }
  const waiting = visit.status === 'REQUESTED' && landlord ? 'Waiting for you' : visit.status === 'PROPOSED' && !landlord ? 'Waiting for you' : status.label

  return (
    <article className="booking">
      <img {...smallImage(visit.propertyImage)} alt="" />
      <div className="booking-body">
        <div className="booking-top">
          <div>
            <h2>{formatMoment(visit.visitAt)}</h2>
            <Link className="link" to={`/properties/${visit.propertyId}`}>{visit.propertyTitle}</Link>
            <div className="muted">{visit.propertyAddress}</div>
          </div>
          <span className={`badge-rh badge-rh-${open ? status.badge : 'muted'}`}>{waiting}</span>
        </div>
        <dl className="booking-facts">
          <div><dt>{landlord ? 'Student' : 'Landlord'}</dt><dd><Link to={`/users/${other.id}/profile`}>{other.name}</Link></dd></div>
          {visit.contactPhone && <div><dt>Phone</dt><dd><a href={`tel:${visit.contactPhone}`}>{visit.contactPhone}</a></dd></div>}
          {visit.studentNote && <div><dt>{landlord ? 'Student wrote' : 'You wrote'}</dt><dd>{visit.studentNote}</dd></div>}
          {visit.landlordNote && <div><dt>{landlord ? 'You wrote' : 'Landlord wrote'}</dt><dd>{visit.landlordNote}</dd></div>}
        </dl>
        {open && (
          <div className="booking-foot">
            {mine && <button type="button" className="btn-rh btn-rh-primary" disabled={busy} onClick={() => onAccept(visit)}>Accept this time</button>}
            {landlord && <button type="button" className="btn-rh btn-rh-outline" disabled={busy} onClick={() => onPropose(visit)}>Suggest another time</button>}
            {landlord && mine
              ? <button type="button" className="btn-rh btn-rh-ghost text-danger" disabled={busy} onClick={() => onDecline(visit)}>Decline</button>
              : <button type="button" className="btn-rh btn-rh-ghost text-danger" disabled={busy} onClick={() => onCancel(visit)}>Cancel visit</button>}
          </div>
        )}
      </div>
    </article>
  )
}
