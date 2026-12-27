import React from 'react'
import Pager from './Pager'
import { bookingStatus } from '@/shared/utils/bookingStatus'
import { formatDay } from '@/shared/utils/dates'
import { rupees } from '@/shared/utils/format'

export default function BookingsTab({ bookings, page, totalPages, onPage }) {
  return (
    <div className="card border-0 p-4 animate-fade-up" >
      <h4 className="fw-bold mb-4" style={{ fontFamily: 'Outfit' }}>Bookings</h4>
      {bookings.length === 0 ? (
        <div className="text-center py-5 text-muted">No bookings found.</div>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>Property</th>
                <th>Student</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Move-in</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map(b => (
                <tr key={b.id}>
                  <td>
                    <div className="fw-bold">{b.propertyTitle}</div>
                    <small className="text-muted">{b.roomLabel || 'Whole property'}</small>
                  </td>
                  <td>{b.studentName}</td>
                  <td >{rupees(b.bookingAmount)}</td>
                  <td>
                    <span className="badge-rh" style={{ background: bookingStatus(b.status).bg, color: bookingStatus(b.status).color }}>{bookingStatus(b.status).label}</span>
                  </td>
                  <td className="text-muted small">
                    {b.moveInDate ? formatDay(b.moveInDate) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} totalPages={totalPages} onPage={onPage} />
    </div>
  )
}
