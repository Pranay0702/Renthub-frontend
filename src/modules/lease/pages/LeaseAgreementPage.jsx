import React, { useState, useEffect, useCallback } from 'react'
import { formatDay } from '@/shared/utils/dates'
import { rupees } from '@/shared/utils/format'
import '@/modules/booking/pages/bookings.css'
import { useParams, useNavigate } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { errorMessage } from '@/api/axios'
import { generateLease, getLease, getLeasePdf, signLease } from '@/services/leaseService'
import { useConfirm } from '@/shared/components/ConfirmProvider'

export default function LeaseAgreementPage() {
  const confirm = useConfirm()
  const { bookingId } = useParams()
  const { user }      = useAuth()
  const navigate      = useNavigate()

  const [lease, setLease]           = useState(null)
  const [loading, setLoading]       = useState(true)
  const [generating, setGenerating] = useState(false)
  const [signing, setSigning]       = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError]           = useState(null)

  const fetchLease = useCallback(() => getLease(bookingId)
    .then(found => { setLease(found); setError(null) })
    .catch(err => setError(err.response?.status === 404 ? 'not_found' : errorMessage(err, 'Please try again.')))
    .finally(() => setLoading(false)), [bookingId])

  useEffect(() => { fetchLease() }, [fetchLease])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      setLease(await generateLease(bookingId))
      setError(null)
      notifySuccess('Lease agreement generated!')
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to generate lease'))
    } finally { setGenerating(false) }
  }

  const handleSign = async () => {
    if (!await confirm({ title: 'Sign this lease?', message: 'By signing, you agree to every term in this lease.', confirmLabel: 'Sign lease' })) return
    setSigning(true)
    try {
      setLease(await signLease(bookingId))
      notifySuccess('Lease signed successfully!')
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to sign lease'))
    } finally { setSigning(false) }
  }

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const url = URL.createObjectURL(await getLeasePdf(bookingId))
      const a   = document.createElement('a')
      a.href = url; a.download = `lease-${bookingId}.pdf`; a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      notifySuccess('PDF downloaded!')
    } catch {
      notifyError('Could not download the PDF. Please try again.')
    } finally { setDownloading(false) }
  }

  const isSigned = {
    student:  lease?.signedByStudent,
    landlord: lease?.signedByLandlord,
    both:     lease?.signedByStudent && lease?.signedByLandlord,
  }

  const canSign = () => {
    if (!lease || !user) return false
    if (user.role === 'STUDENT'  && !isSigned.student)  return true
    if (user.role === 'LANDLORD' && !isSigned.landlord) return true
    return false
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  return (
    <div>
      <div className="container page" style={{ maxWidth: 900 }}>
        {/* Back */}
        <button className="btn-back" onClick={() => navigate(-1)} id="lease-back">
          <i className="bi bi-arrow-left" /> Back to Bookings
        </button>

        {/* Error: lease not found */}
        {error === 'not_found' && !lease && (
          <div className="lease-card animate-fade-up">
            <div className="lease-header text-center">
              <i className="bi bi-file-earmark-text-fill d-block mb-3" style={{ fontSize: '2.5rem', opacity: 0.7 }} />
              <h2 style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '1.5rem', margin: 0 }}>No Lease Agreement Yet</h2>
            </div>
            <div style={{ padding: '2.5rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.95rem', lineHeight: 1.7 }}>
                Once a booking is approved, either side can create its lease. It uses the rent, deposit and dates agreed in the booking.
              </p>
              {user?.role !== 'ADMIN' && (
                <button id="lease-generate-btn" className="btn-rh btn-rh-primary" style={{ padding: '0.85rem 2rem', fontSize: '1rem' }} onClick={handleGenerate} disabled={generating}>
                  {generating ? <><span className="spinner-border spinner-border-sm me-2" />Generating...</> : <><i className="bi bi-file-earmark-plus-fill me-2" />Generate Lease Agreement</>}
                </button>
              )}
            </div>
          </div>
        )}

        {error && error !== 'not_found' && !lease && (
          <div className="lease-card" style={{ padding: '2.5rem', textAlign: 'center' }}>
            <i className="bi bi-exclamation-triangle d-block mb-3" style={{ fontSize: '2.5rem', color: 'var(--danger)' }} />
            <h4 style={{ color: 'var(--text-main)', fontFamily: 'Outfit', fontWeight: 700 }}>Failed to load lease</h4>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>{error}</p>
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
                  <span style={{ color: '#c3dcd8' }}>Lease Agreement</span>
                  <h1 style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '1.5rem', color: 'white', margin: 0 }}>
                    {lease.propertyTitle || `Property #${lease.propertyId}`}
                  </h1>
                </div>
                <span className={`badge-rh ${isSigned.both ? 'badge-rh-success' : 'badge-rh-warning'}`}>{isSigned.both ? 'Fully Executed' : 'Awaiting Signatures'}</span>
              </div>
            </div>

            <div style={{ padding: '2rem' }}>
              <dl className="booking-facts mt-0 mb-4">
                {[
                  ['Tenant', lease.studentName],
                  ['Landlord', lease.landlordName],
                  ['Move in', lease.startDate && formatDay(lease.startDate)],
                  ['Ends', lease.endDate && formatDay(lease.endDate)],
                  ['Rent a month', lease.monthlyRent && rupees(lease.monthlyRent)],
                  ['Deposit', lease.securityDeposit ? rupees(lease.securityDeposit) : 'None'],
                ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not set'}</dd></div>)}
              </dl>

              {/* Terms */}
              {lease.terms && (
                <div className="mb-4 pt-4 border-top">
                  <h2 className="h5">Terms</h2>
                  <p style={{ color: 'var(--text-sub)', lineHeight: 1.75, margin: 0, whiteSpace: 'pre-line' }}>{lease.terms}</p>
                </div>
              )}

              {/* Signatures */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 className="h5 mb-3">Signatures</h2>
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
                            <div style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--success)', fontSize: '1rem' }}>Signed</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                              {party.name} · {party.signedAt ? new Date(party.signedAt).toLocaleString() : ''}
                            </div>
                          </>
                        ) : (
                          <>
                            <i className="bi bi-pen d-block mb-2" style={{ fontSize: '1.5rem', color: 'var(--border-medium)' }} />
                            <div style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.9rem' }}>Awaiting Signature</div>
                            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', opacity: 0.7 }}>{party.role}</div>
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
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
