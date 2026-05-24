import React, { useState, useEffect } from 'react'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import api from '@/api/axios'

const STATUS_COLORS = {
  APPROVED:  { bg: 'var(--success-light)', color: 'var(--success)', icon: 'bi-patch-check-fill' },
  REJECTED:  { bg: 'var(--danger-light)',  color: 'var(--danger)',  icon: 'bi-x-circle-fill' },
  PENDING:   { bg: 'var(--warning-light)', color: 'var(--amber)',   icon: 'bi-hourglass-split' },
  NOT_SUBMITTED: { bg: 'var(--bg-elevated)', color: 'var(--text-muted)', icon: 'bi-upload' },
}

export default function LandlordVerificationSection() {
  const [docType, setDocType] = useState('CITIZENSHIP')
  const [file, setFile]       = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [profile, setProfile] = useState(null)
  const [editMode, setEditMode] = useState(false)
  const [form, setForm]       = useState({ businessName: '', address: '', citizenshipNumber: '' })
  const [saving, setSaving]   = useState(false)

  useEffect(() => {
    api.get('/landlord/profile')
      .then(res => {
        const p = res.data.data
        setProfile(p)
        setForm({ businessName: p?.businessName || '', address: p?.address || '', citizenshipNumber: p?.citizenshipNumber || '' })
      })
      .catch(() => {})
  }, [])

  const handleSubmitVerification = async (e) => {
    e.preventDefault()
    if (!file) return notifyError('Please upload a document')
    const fd = new FormData()
    fd.append('documentType', docType)
    fd.append('document', file)
    setSubmitting(true)
    try {
      await api.post('/verification/submit', fd)
      notifySuccess('Verification submitted. Admin will review your documents.')
      setFile(null)
      setProfile(p => ({ ...p, verificationStatus: 'PENDING' }))
    } catch (err) {
      notifyError(err.response?.data?.message || 'Submission failed')
    } finally { setSubmitting(false) }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await api.put('/landlord/profile', form)
      setProfile(res.data.data)
      notifySuccess('Landlord profile updated!')
      setEditMode(false)
    } catch (err) {
      notifyError(err.response?.data?.message || 'Update failed')
    } finally { setSaving(false) }
  }

  const status     = profile?.verificationStatus
  const displayStatus = status === 'PENDING' && !profile?.verificationDocument ? 'NOT_SUBMITTED' : status
  const statusInfo = STATUS_COLORS[displayStatus] || STATUS_COLORS.NOT_SUBMITTED

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* ── Verification Status Card ── */}
      <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--r-xl)', overflow: 'hidden' }}>
        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <i className="bi bi-patch-check-fill" style={{ color: 'var(--primary)', fontSize: '1.1rem' }} />
          <h5 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Identity Verification</h5>
          {status && (
            <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: statusInfo.bg, color: statusInfo.color, fontSize: '0.75rem', fontWeight: 700, padding: '0.3rem 0.9rem', borderRadius: 'var(--r-pill)' }}>
              <i className={`bi ${statusInfo.icon}`} />{displayStatus === 'NOT_SUBMITTED' ? 'Not submitted' : displayStatus}
            </span>
          )}
        </div>
        <div style={{ padding: '1.5rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.25rem', lineHeight: 1.6 }}>
            Upload citizenship or business registration document to get a verified badge on your listings.
          </p>
          {status !== 'APPROVED' ? (
            <form onSubmit={handleSubmitVerification} id="landlord-verify-form">
              <div className="mb-3">
                <label style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>Document Type</label>
                <select className="form-select" value={docType} onChange={e => setDocType(e.target.value)} id="doc-type-select">
                  <option value="CITIZENSHIP">Citizenship Card</option>
                  <option value="BUSINESS_REGISTRATION">Business Registration</option>
                  <option value="OTHER">Other ID</option>
                </select>
              </div>
              <div className="mb-4">
                <label style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>Upload Document</label>
                <input type="file" className="form-control" accept="image/*,.pdf" onChange={e => setFile(e.target.files?.[0] || null)} id="doc-file-input" />
              </div>
              <button id="landlord-verify-submit" type="submit" className="btn-rh btn-rh-primary" style={{ padding: '0.7rem 1.5rem' }} disabled={submitting || status === 'APPROVED'}>
                {submitting ? <><span className="spinner-border spinner-border-sm me-2" />Uploading...</> : <><i className="bi bi-upload me-2" />Submit for Verification</>}
              </button>
            </form>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', background: 'var(--success-light)', borderRadius: 'var(--r-lg)', border: '1px solid rgba(16,185,129,0.2)' }}>
              <i className="bi bi-patch-check-fill" style={{ fontSize: '1.5rem', color: 'var(--success)' }} />
              <div>
                <div style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--success)' }}>Fully Verified</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Your identity has been approved. Verified badge is shown on your listings.</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Landlord Business Profile Card ── */}
      <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--r-xl)', overflow: 'hidden' }}>
        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <i className="bi bi-building-fill" style={{ color: 'var(--primary)', fontSize: '1.1rem' }} />
            <h5 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Business Details</h5>
          </div>
          {!editMode && (
            <button id="edit-landlord-profile" className="btn-rh btn-rh-outline" style={{ padding: '0.4rem 1rem', fontSize: '0.82rem' }} onClick={() => setEditMode(true)}>
              <i className="bi bi-pencil-fill me-1" />Edit
            </button>
          )}
        </div>
        <div style={{ padding: '1.5rem' }}>
          {!editMode ? (
            <div className="row g-3">
              {[
                { label: 'Business Name', value: profile?.businessName, icon: 'bi-briefcase-fill' },
                { label: 'Business Address', value: profile?.address, icon: 'bi-geo-alt-fill' },
                { label: 'Citizenship No.', value: profile?.citizenshipNumber, icon: 'bi-card-text' },
              ].map(f => (
                <div className="col-md-6" key={f.label}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.85rem 1rem', borderRadius: 'var(--r-lg)', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 'var(--r-sm)', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <i className={`bi ${f.icon}`} style={{ fontSize: '0.875rem' }} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>{f.label}</div>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem' }}>{f.value || <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>Not provided</span>}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} id="landlord-profile-form">
              <div className="row g-4 mb-4">
                <div className="col-md-6">
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>Business Name</label>
                  <input className="form-control" value={form.businessName} onChange={e => setForm(p => ({ ...p, businessName: e.target.value }))} placeholder="e.g. SG Properties" />
                </div>
                <div className="col-md-6">
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>Business Address</label>
                  <input className="form-control" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} placeholder="Business address" />
                </div>
                <div className="col-md-6">
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>Citizenship Number</label>
                  <input className="form-control" value={form.citizenshipNumber} onChange={e => setForm(p => ({ ...p, citizenshipNumber: e.target.value }))} placeholder="Citizenship number" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button type="button" className="btn-rh btn-rh-ghost" style={{ padding: '0.7rem 1.5rem' }} onClick={() => setEditMode(false)}>Cancel</button>
                <button id="landlord-profile-save" type="submit" className="btn-rh btn-rh-primary" style={{ padding: '0.7rem 1.75rem' }} disabled={saving}>
                  {saving ? <><span className="spinner-border spinner-border-sm me-2" />Saving...</> : <><i className="bi bi-check-circle-fill me-2" />Save Changes</>}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
