import React, { useState } from 'react'
import { errorMessage } from '@/api/axios'
import { reportProperty } from '@/services/propertyService'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import Dialog from './Dialog'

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
    <Dialog title="Report Listing" onClose={onClose} busy={submitting}>
      <p className="muted mb-3">{propertyTitle}</p>
      <form onSubmit={handleSubmit}>
        <label className="form-label fw-bold small">Reason</label>
        <textarea className="form-control mb-3" rows={4} value={reason} onChange={e => setReason(e.target.value)}
          placeholder="Describe the issue (scam, fake listing, harassment, etc.)" required />
        <div className="d-flex gap-2 justify-content-end">
          <button type="button" className="btn-rh btn-rh-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-rh btn-rh-danger" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
