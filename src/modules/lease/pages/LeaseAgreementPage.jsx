import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import { useAuth } from '@/modules/auth/context/AuthContext'
import api from '@/api/axios'

export default function LeaseAgreementPage() {
  const { bookingId } = useParams()
  const { user }      = useAuth()
  const navigate      = useNavigate()

  const [lease, setLease]           = useState(null)
  const [loading, setLoading]       = useState(true)
  const [generating, setGenerating] = useState(false)
  const [signing, setSigning]       = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError]           = useState(null)

  const fetchLease = () => {
    setLoading(true)
    api.get(`/leases/booking/${bookingId}`)
      .then(r => setLease(r.data.data))
      .catch(err => {
        if (err.response?.status === 404) setError('not_found')
        else setError('error')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchLease() }, [bookingId])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const r = await api.post(`/leases/booking/${bookingId}/generate`)
      setLease(r.data.data)
      notifySuccess('Lease agreement generated!')
    } catch (err) {
      notifyError(err.response?.data?.message || 'Failed to generate lease')
    } finally { setGenerating(false) }
  }

  const handleSign = async () => {
    if (!window.confirm('By clicking Sign, you are digitally signing this lease agreement. Continue?')) return
    setSigning(true)
    try {
      const r = await api.patch(`/leases/booking/${bookingId}/sign`)
      setLease(r.data.data)
      notifySuccess('Lease signed successfully!')
    } catch (err) {
      notifyError(err.response?.data?.message || 'Failed to sign lease')
    } finally { setSigning(false) }
  }

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const r = await api.get(`/leases/booking/${bookingId}/pdf`, { responseType: 'blob' })
      const url = URL.createObjectURL(new Blob([r.data], { type: 'application/pdf' }))
      const a   = document.createElement('a')
      a.href = url; a.download = `lease-${bookingId}.pdf`; a.click()
      URL.revokeObjectURL(url)
      notifySuccess('PDF downloaded!')
    } catch (err) {
      notifyError('Failed to download PDF. The lease may not be fully signed yet.')
    } finally { setDownloading(false) }
  }

  const isSigned = {
    student:  lease?.studentSigned,
    landlord: lease?.landlordSigned,
    both:     lease?.studentSigned && lease?.landlordSigned,
  }

  const canSign = () => {
    if (!lease || !user) return false
    if (user.role === 'STUDENT'  && !isSigned.student)  return true
    if (user.role === 'LANDLORD' && !isSigned.landlord) return true
    return false
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  return (
    <div style={{ background: 'var(--bg-main)', minHeight: 'calc(100vh - 65px)', padding: '2.5rem 0' }}>
      <div className="container" style={{ maxWidth: 800 }}>
        {/* Back */}
        <button className="btn-back" onClick={() => navigate(-1)} id="lease-back">
          <i className="bi bi-arrow-left" /> Back to Bookings
        </button>

        {/* Error: lease not found */}
        {(error === 'not_found' || !lease) && !loading && (
          <div className="lease-card animate-fade-up">
            <div className="lease-header text-center">
              <i className="bi bi-file-earmark-text-fill d-block mb-3" style={{ fontSize: '2.5rem', opacity: 0.7 }} />
              <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.5rem', margin: 0 }}>No Lease Agreement Yet</h2>
            </div>
            <div style={{ padding: '2.5rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.95rem', lineHeight: 1.7 }}>
                This booking doesn't have a lease agreement yet. {user?.role === 'LANDLORD' ? 'You can generate one now.' : 'The landlord will generate the lease agreement for this booking.'}
              </p>
              {user?.role === 'LANDLORD' && (
                <button id="lease-generate-btn" className="btn-rh btn-rh-primary" style={{ padding: '0.85rem 2rem', fontSize: '1rem' }} onClick={handleGenerate} disabled={generating}>
                  {generating ? <><span className="spinner-border spinner-border-sm me-2" />Generating...</> : <><i className="bi bi-file-earmark-plus-fill me-2" />Generate Lease Agreement</>}
                </button>
              )}
            </div>
          </div>
        )}

        {error === 'error' && (
          <div className="lease-card" style={{ padding: '2.5rem', textAlign: 'center' }}>
            <i className="bi bi-exclamation-triangle d-block mb-3" style={{ fontSize: '2.5rem', color: 'var(--danger)' }} />
            <h4 style={{ color: 'var(--text-main)', fontFamily: 'Outfit', fontWeight: 700 }}>Failed to load lease</h4>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Please try again or contact support.</p>
            <button className="btn-rh btn-rh-primary" onClick={fetchLease}>Retry</button>
          </div>
        )}

        {/* Lease found */}
        {lease && (
          <div className="lease-card animate-fade-up" id="lease-card">
            {/* Header */}
            <div className="lease-header">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <i className="bi bi-file-earmark-text-fill" style={{ fontSize: '1.25rem', opacity: 0.8 }} />
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', opacity: 0.7 }}>Lease Agreement</span>
                  </div>
                  <h1 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.5rem', color: 'white', margin: 0 }}>
                    {lease.propertyTitle || `Property #${lease.propertyId}`}
                  </h1>
                </div>
                {isSigned.both ? (
                  <span className="badge-verified" style={{ fontSize: '0.82rem', padding: '0.5rem 1rem', background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)', color: '#4ade80' }}>
                    <i className="bi bi-check-circle-fill" />Fully Executed
                  </span>
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(245,158,11,0.2)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 'var(--r-pill)', color: '#fcd34d', fontSize: '0.78rem', fontWeight: 700, padding: '0.4rem 0.9rem' }}>
                    <i className="bi bi-hourglass-split" />Awaiting Signatures
                  </span>
                )}
              </div>
            </div>

            <div style={{ padding: '2rem' }}>
              {/* Lease details grid */}
              <div className="row g-3 mb-4">
                {[
                  { icon: 'bi-person-fill', label: 'Tenant', value: lease.studentName || 'N/A', color: 'var(--primary)' },
                  { icon: 'bi-person-badge-fill', label: 'Landlord', value: lease.landlordName || 'N/A', color: 'var(--accent)' },
                  { icon: 'bi-calendar-event-fill', label: 'Move-in Date', value: lease.startDate ? new Date(lease.startDate).toLocaleDateString() : 'N/A', color: 'var(--success)' },
                  { icon: 'bi-calendar-x-fill', label: 'Lease End', value: lease.endDate ? new Date(lease.endDate).toLocaleDateString() : 'N/A', color: 'var(--amber)' },
                  { icon: 'bi-cash-coin', label: 'Monthly Rent', value: lease.monthlyRent ? `Rs. ${Number(lease.monthlyRent).toLocaleString()}` : 'N/A', color: 'var(--primary)' },
                  { icon: 'bi-shield-lock-fill', label: 'Deposit', value: lease.securityDeposit ? `Rs. ${Number(lease.securityDeposit).toLocaleString()}` : 'N/A', color: 'var(--success)' },
                ].map(item => (
                  <div className="col-6 col-md-4" key={item.label}>
                    <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--r-lg)', padding: '1rem', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                        <i className={`bi ${item.icon}`} style={{ color: item.color, fontSize: '0.9rem' }} />
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{item.label}</span>
                      </div>
                      <div style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>{item.value}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Terms */}
              {lease.terms && (
                <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--r-lg)', padding: '1.25rem 1.5rem', marginBottom: '1.5rem', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                    <i className="bi bi-file-text me-2" style={{ color: 'var(--primary)' }} />Terms & Conditions
                  </div>
                  <p style={{ color: 'var(--text-sub)', fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>{lease.terms}</p>
                </div>
              )}

              {/* Signatures */}
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  <i className="bi bi-pen me-2" style={{ color: 'var(--primary)' }} />Digital Signatures
                </div>
                <div className="row g-3">
                  {[
                    { role: 'Student / Tenant', signed: isSigned.student, name: lease.studentName, signedAt: lease.studentSignedAt },
                    { role: 'Landlord / Owner', signed: isSigned.landlord, name: lease.landlordName, signedAt: lease.landlordSignedAt },
                  ].map(party => (
                    <div className="col-md-6" key={party.role}>
                      <div className={`signature-box${party.signed ? ' signed' : ''}`}>
                        {party.signed ? (
                          <>
                            <i className="bi bi-patch-check-fill" style={{ fontSize: '1.75rem', color: 'var(--success)', marginBottom: '0.5rem' }} />
                            <div style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--success)', fontSize: '1rem' }}>Signed</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                              {party.name} · {party.signedAt ? new Date(party.signedAt).toLocaleDateString() : 'Today'}
                            </div>
                          </>
                        ) : (
                          <>
                            <i className="bi bi-pen d-block mb-2" style={{ fontSize: '1.5rem', color: 'var(--border-medium)' }} />
                            <div style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.9rem' }}>Awaiting Signature</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', opacity: 0.7 }}>{party.role}</div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="d-flex flex-wrap gap-3">
                {canSign() && (
                  <button id="lease-sign-btn" className="btn-rh btn-rh-primary" style={{ padding: '0.85rem 1.75rem' }} onClick={handleSign} disabled={signing}>
                    {signing ? <><span className="spinner-border spinner-border-sm me-2" />Signing...</> : <><i className="bi bi-pen-fill me-2" />Sign Agreement</>}
                  </button>
                )}
                <button id="lease-download-btn" className="btn-rh btn-rh-outline" style={{ padding: '0.85rem 1.75rem' }} onClick={handleDownload} disabled={downloading}>
                  {downloading ? <><span className="spinner-border spinner-border-sm me-2" />Downloading...</> : <><i className="bi bi-file-earmark-pdf-fill me-2" />Download PDF</>}
                </button>
                {isSigned.both && (
                  <div className="d-flex align-items-center gap-2 px-3" style={{ background: 'var(--success-light)', borderRadius: 'var(--r-pill)', border: '1px solid rgba(16,185,129,0.2)' }}>
                    <i className="bi bi-check-circle-fill" style={{ color: 'var(--success)' }} />
                    <span style={{ color: 'var(--success)', fontWeight: 700, fontSize: '0.875rem' }}>Lease fully executed</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
