import React, { useState } from 'react'
import api from '@/api/axios'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'

export default function TenancyNoticeModal({ booking, onClose, onSuccess }) {
  const [noticeDays, setNoticeDays] = useState(14)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const vacatePreview = () => {
    const d = new Date()
    d.setDate(d.getDate() + Number(noticeDays))
    return d.toISOString().split('T')[0]
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!message.trim()) return notifyError('Please include a message for the student')
    setSubmitting(true)
    try {
      await api.post(`/bookings/${booking.id}/tenancy-notice`, {
        message: message.trim(),
        noticeDays: Number(noticeDays),
      })
      notifySuccess('Vacate notice sent to student')
      onSuccess?.()
      onClose()
    } catch (err) {
      notifyError(err.response?.data?.message || 'Failed to send notice')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{ zIndex: 2000, background: 'var(--bg-overlay)' }} onClick={onClose}>
      <div className="panel p-4 w-100" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
        <h5 className="fw-bold mb-1">Issue vacate notice</h5>
        <p className="text-muted small mb-3">
          {booking.studentName} · {booking.roomLabel || 'Room'} · {booking.propertyTitle}
        </p>
        <form onSubmit={handleSubmit}>
          <label className="form-label small fw-bold">Notice period (7–30 days)</label>
          <input type="range" className="form-range" min={7} max={30} value={noticeDays}
            onChange={e => setNoticeDays(e.target.value)} />
          <div className="d-flex justify-content-between small text-muted mb-3">
            <span>7 days min</span>
            <span className="fw-bold text-primary">{noticeDays} days — vacate by {vacatePreview()}</span>
            <span>30 days max</span>
          </div>
          <label className="form-label small fw-bold">Message to student</label>
          <textarea className="form-control mb-3" rows={4} value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="Explain reason and move-out expectations..." required />
          <div className="d-flex gap-2 justify-content-end">
            <button type="button" className="btn btn-light rounded-pill px-4" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-danger rounded-pill px-4" disabled={submitting}>
              {submitting ? 'Sending...' : 'Send notice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
