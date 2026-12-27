import React, { useState, useEffect } from 'react'
import { errorMessage } from '@/api/axios'
import { getVerification, submitVerification } from '@/services/userService'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { notifySuccess, notifyError } from '@/shared/utils/toast'

const STATUS = {
  APPROVED:      { label: 'Verified',      bg: 'var(--success-light)', color: 'var(--success)',    icon: 'bi-patch-check-fill' },
  REJECTED:      { label: 'Rejected',      bg: 'var(--danger-light)',  color: 'var(--danger)',     icon: 'bi-x-circle-fill' },
  PENDING:       { label: 'In review',     bg: 'var(--warning-light)', color: 'var(--amber)',      icon: 'bi-hourglass-split' },
  NOT_SUBMITTED: { label: 'Not submitted', bg: 'var(--bg-elevated)',   color: 'var(--text-muted)', icon: 'bi-upload' },
}

const DOCUMENTS = {
  LANDLORD: [['CITIZENSHIP', 'Citizenship card'], ['BUSINESS_REGISTRATION', 'Business registration'], ['OTHER', 'Other ID']],
  STUDENT:  [['STUDENT_ID', 'Student ID card'], ['CITIZENSHIP', 'Citizenship card'], ['OTHER', 'Other ID']],
}

/** Identity check for landlords and students. An admin reviews the document and approves or rejects it. */
export default function VerificationSection() {
  const { user } = useAuth()
  const documents = DOCUMENTS[user.role]
  const [request, setRequest] = useState(null)
  const [documentType, setDocumentType] = useState(documents[0][0])
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    getVerification().then(setRequest).catch(err => notifyError(errorMessage(err, 'Could not load your verification status')))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) return notifyError('Please choose a document')
    setSubmitting(true)
    try {
      await submitVerification(documentType, file)
      setRequest(await getVerification())
      setFile(null)
      notifySuccess('Document sent. An admin will review it.')
    } catch (err) {
      notifyError(errorMessage(err, 'Submission failed'))
    } finally { setSubmitting(false) }
  }

  if (!request) return null
  const status = STATUS[request.status] ? request.status : 'NOT_SUBMITTED'
  const view = STATUS[status]

  return (
    <div className="mb-4" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--r-xl)', overflow: 'hidden' }}>
      <div className="d-flex align-items-center gap-2" style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-subtle)' }}>
        <i className="bi bi-patch-check-fill" style={{ color: 'var(--primary)', fontSize: '1.1rem' }} />
        <h5 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Identity Verification</h5>
        <span className="ms-auto" style={{ background: view.bg, color: view.color, fontSize: '0.78rem', fontWeight: 700, padding: '0.3rem 0.9rem', borderRadius: 'var(--r-pill)' }}>
          <i className={`bi ${view.icon} me-1`} />{view.label}
        </span>
      </div>
      <div style={{ padding: '1.5rem' }}>
        {status === 'APPROVED' && <p className="mb-0">Your identity is confirmed. Others see a verified badge next to your name.</p>}
        {status === 'PENDING' && <p className="mb-0">Your document is waiting for an admin. You will be notified of the result.</p>}
        {(status === 'REJECTED' || status === 'NOT_SUBMITTED') && (
          <>
            {status === 'REJECTED' && (
              <div className="alert alert-danger small">
                <strong>Your document was not accepted.</strong> {request.reviewNote || 'Please send a clearer or different document.'}
              </div>
            )}
            <p className="text-muted small">
              Upload a photo or PDF of your document to get a verified badge. Only RentHub admins can see it.
            </p>
            <form onSubmit={handleSubmit} className="row g-3">
              <div className="col-md-5">
                <label className="form-label small fw-bold" htmlFor="doc-type">Document type</label>
                <select id="doc-type" className="form-select" value={documentType} onChange={e => setDocumentType(e.target.value)}>
                  {documents.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div className="col-md-7">
                <label className="form-label small fw-bold" htmlFor="doc-file">Document</label>
                <input id="doc-file" type="file" className="form-control" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e => setFile(e.target.files?.[0] || null)} />
              </div>
              <div className="col-12">
                <button type="submit" className="btn-rh btn-rh-primary px-4" disabled={submitting}>
                  {submitting ? 'Uploading...' : 'Submit for verification'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
