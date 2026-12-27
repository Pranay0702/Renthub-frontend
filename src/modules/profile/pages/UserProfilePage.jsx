import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { notifyError } from '@/shared/utils/toast'
import { errorMessage, getFullImageUrl } from '@/api/axios'
import { getPublicProfile } from '@/services/userService'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { initials as toInitials } from '@/shared/utils/format'

export default function UserProfilePage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getPublicProfile(userId)
      .then(setProfile)
      .catch(err => {
        notifyError(errorMessage(err, 'Could not load user profile'))
        navigate(-1)
      })
      .finally(() => setLoading(false))
  }, [userId, navigate])

  if (loading) return (
    <div className="spinner-overlay"><div className="spinner-border" style={{ color: 'var(--primary)', width: '3rem', height: '3rem' }} /></div>
  )
  if (!profile) return null

  const initials = toInitials(profile.fullName)
  const joinDate = profile.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) : null

  return (
    <div className="container py-5 animate-fade-in" style={{ maxWidth: 700 }}>
      <button className="btn-back mb-4" onClick={() => navigate(-1)}>
        <i className="bi bi-arrow-left" /> Back
      </button>

      <div className="panel p-0 overflow-hidden shadow-lg border-0">
        {/* Header banner */}
        <div className="position-relative" style={{ height: 140, background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent, #6366f1) 100%)' }}>
          {profile.bannerImage && (
            <img src={getFullImageUrl(profile.bannerImage)} alt="Banner" className="w-100 h-100 object-fit-cover" />
          )}
          <div className="position-absolute" style={{ bottom: -48, left: 36 }}>
            <div
              className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bolder shadow-lg border border-3 border-white overflow-hidden"
              style={{ width: 96, height: 96, fontSize: '2rem', fontFamily: 'Outfit', background: 'var(--primary-dark, #3730a3)' }}
            >
              {profile.profileImage ? (
                <img src={getFullImageUrl(profile.profileImage)} alt="Profile" className="w-100 h-100 object-fit-cover" />
              ) : (
                initials
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 pt-5 pb-5" style={{ paddingTop: '4.5rem !important' }}>
          <div style={{ paddingTop: '3rem' }}>
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
              <div>
                <h3 className="fw-bolder mb-1" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>
                  {profile.fullName || profile.name}
                </h3>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: 'var(--primary-light)', color: 'var(--primary)', fontSize: '0.8rem' }}>
                    <i className="bi bi-person-badge me-1" />
                    {(profile.role || 'USER').charAt(0) + (profile.role || 'USER').slice(1).toLowerCase()}
                  </span>
                  {profile.verified && (
                    <span className="badge rounded-pill bg-success-subtle text-success px-3 py-2 fw-bold" style={{ fontSize: '0.8rem' }}>
                      <i className="bi bi-shield-fill-check me-1" />Verified
                    </span>
                  )}
                  {joinDate && (
                    <span className="text-muted" style={{ fontSize: '0.85rem' }}>
                      <i className="bi bi-calendar3 me-1" />Joined {joinDate}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {user.id !== profile.id && user.role === 'STUDENT' && profile.role === 'STUDENT' && (
              <button className="btn-rh btn-rh-primary px-4 mb-4" onClick={() => navigate('/messages', {
                state: { chat: { otherUserId: profile.id, otherName: profile.fullName, otherImage: profile.profileImage, propertyId: null } },
              })}>
                <i className="bi bi-chat-dots me-2" />Message
              </button>
            )}

            <div className="row g-4">
              {profile.email && (
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-3 p-3 rounded-4" style={{ background: 'var(--bg-main)' }}>
                    <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 44, height: 44, background: 'var(--primary-light)', color: 'var(--primary)' }}>
                      <i className="bi bi-envelope-fill" />
                    </div>
                    <div>
                      <div className="text-muted" style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email</div>
                      <div className="fw-bold text-dark" style={{ fontSize: '0.95rem' }}>{profile.email}</div>
                    </div>
                  </div>
                </div>
              )}

              {profile.phone && (
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-3 p-3 rounded-4" style={{ background: 'var(--bg-main)' }}>
                    <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 44, height: 44, background: 'var(--primary-light)', color: 'var(--primary)' }}>
                      <i className="bi bi-telephone-fill" />
                    </div>
                    <div>
                      <div className="text-muted" style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Phone</div>
                      <div className="fw-bold text-dark" style={{ fontSize: '0.95rem' }}>{profile.phone}</div>
                    </div>
                  </div>
                </div>
              )}

              {profile.university && (
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-3 p-3 rounded-4" style={{ background: 'var(--bg-main)' }}>
                    <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 44, height: 44, background: 'var(--primary-light)', color: 'var(--primary)' }}>
                      <i className="bi bi-mortarboard-fill" />
                    </div>
                    <div>
                      <div className="text-muted" style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>University</div>
                      <div className="fw-bold text-dark" style={{ fontSize: '0.95rem' }}>{profile.university}</div>
                    </div>
                  </div>
                </div>
              )}

              {profile.businessName && (
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-3 p-3 rounded-4" style={{ background: 'var(--bg-main)' }}>
                    <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 44, height: 44, background: 'var(--primary-light)', color: 'var(--primary)' }}>
                      <i className="bi bi-briefcase-fill" />
                    </div>
                    <div>
                      <div className="text-muted" style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Business</div>
                      <div className="fw-bold text-dark" style={{ fontSize: '0.95rem' }}>{profile.businessName}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {profile.bio && (
              <div className="mt-4 p-4 rounded-4" style={{ background: 'var(--bg-main)', borderLeft: '4px solid var(--primary)' }}>
                <div className="text-muted mb-1" style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>About</div>
                <p className="mb-0 text-dark" style={{ fontSize: '0.95rem', lineHeight: 1.7 }}>{profile.bio}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
