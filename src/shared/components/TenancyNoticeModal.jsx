import React, { useState } from 'react'
import { errorMessage } from '@/api/axios'
import { sendTenancyNotice } from '@/services/bookingService'
import { daysFromToday } from '@/shared/utils/dates'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import Dialog from './Dialog'

export default function TenancyNoticeModal({ booking, onClose, onSuccess }) {
  const [noticeDays, setNoticeDays] = useState(14)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!message.trim()) return notifyError('Please include a message for the student')
    setSubmitting(true)
    try {
      await sendTenancyNotice(booking.id, message.trim(), Number(noticeDays))
      notifySuccess('Vacate notice sent to student')
      onSuccess?.()
      onClose()
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to send notice'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog title="Issue vacate notice" onClose={onClose} busy={submitting}>
      <p className="muted mb-3">
        {booking.studentName} · {booking.roomLabel || 'Room'} · {booking.propertyTitle}
      </p>
      <form onSubmit={handleSubmit}>
        <label className="form-label small fw-bold">Notice period (7–30 days)</label>
        <input type="range" className="form-range" min={7} max={30} value={noticeDays}
          onChange={e => setNoticeDays(e.target.value)} />
        <div className="d-flex justify-content-between small text-muted mb-3">
          <span>7 days min</span>
          <span className="fw-bold text-primary">{noticeDays} days — vacate by {daysFromToday(Number(noticeDays))}</span>
          <span>30 days max</span>
        </div>
        <label className="form-label small fw-bold">Message to student</label>
        <textarea className="form-control mb-3" rows={4} value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Explain reason and move-out expectations..." required />
        <div className="d-flex gap-2 justify-content-end">
          <button type="button" className="btn-rh btn-rh-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-rh btn-rh-danger" disabled={submitting}>
            {submitting ? 'Sending...' : 'Send notice'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
