import React, { useState } from 'react'
import { errorMessage } from '@/api/axios'
import { reportProperty } from '@/services/propertyService'
import { notifySuccess, notifyError } from '@/shared/utils/toast'

export default function ReportModal({ propertyId, propertyTitle, onClose }) {
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!reason.trim()) return notifyError('Please describe the issue')
    setSubmitting(true)
    try {
      await reportProperty(propertyId, reason.trim())
      notifySuccess('Report submitted. Our team will review it.')
      onClose()
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to submit report'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{ zIndex: 10000, background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}>
      <div className="card border-0 shadow-lg p-4 p-md-5" style={{ maxWidth: 480, width: '100%', borderRadius: 'var(--radius-xl)' }}
        onClick={e => e.stopPropagation()}>
        <h4 className="fw-bolder mb-2" style={{ fontFamily: 'Outfit' }}>Report Listing</h4>
        <p className="text-muted small mb-3">{propertyTitle}</p>
        <form onSubmit={handleSubmit}>
          <label className="form-label fw-bold small">Reason</label>
          <textarea className="form-control mb-3" rows={4} value={reason} onChange={e => setReason(e.target.value)}
            placeholder="Describe the issue (scam, fake listing, harassment, etc.)" required />
          <div className="d-flex gap-2 justify-content-end">
            <button type="button" className="btn btn-light rounded-pill px-4" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-danger rounded-pill px-4 fw-bold" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
