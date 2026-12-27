import React, { useState, useRef } from 'react'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { errorMessage, getFullImageUrl, TOKEN_KEY } from '@/api/axios'
import { changePassword, updateMyProfile, uploadBanner, uploadProfilePicture } from '@/services/userService'
import LandlordProfileSection from '@/modules/profile/components/LandlordProfileSection'
import VerificationSection from '@/modules/profile/components/VerificationSection'
import { initials as toInitials } from '@/shared/utils/format'
import StudentProfileSection from '@/modules/profile/components/StudentProfileSection'

// ── Helpers ──────────────────────────────────────────────────────
function InfoRow({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.85rem 1rem', borderRadius: 'var(--r-lg)', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
      <div style={{ width: 40, height: 40, borderRadius: 'var(--r-md)', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <i className={`bi ${icon}`} />
      </div>
      <div>
        <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>{label}</div>
        <div style={{ fontWeight: 600, color: 'var(--text-main)', marginTop: '0.1rem' }}>{value || <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>Not provided</span>}</div>
      </div>
    </div>
  )
}

function SectionCard({ title, icon, children }) {
  return (
    <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--r-xl)', marginBottom: '1.25rem', overflow: 'hidden' }}>
      <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <i className={`bi ${icon}`} style={{ color: 'var(--primary)', fontSize: '1.1rem' }} />
        <h5 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>{title}</h5>
      </div>
      <div style={{ padding: '1.5rem' }}>
        {children}
      </div>
    </div>
  )
}

// Clickable upload overlay button
function UploadOverlay({ label, onChange, loading, circular }) {
  const ref = useRef()
  return (
    <div
      className="position-absolute d-flex align-items-center justify-content-center"
      style={{
        inset: 0, borderRadius: circular ? '50%' : 0,
        background: 'rgba(0,0,0,0.45)', opacity: 0, transition: 'opacity 0.2s',
        cursor: 'pointer', zIndex: 2
      }}
      onMouseOver={e => e.currentTarget.style.opacity = 1}
      onMouseOut={e => e.currentTarget.style.opacity = 0}
      onFocus={e => { e.currentTarget.style.opacity = 1 }}
      onBlur={e => { e.currentTarget.style.opacity = 0 }}
      role="button" tabIndex={0} aria-label={label}
      onKeyDown={e => { if (e.key === 'Enter') ref.current.click() }}
      onClick={() => ref.current.click()}
    >
      {loading
        ? <span className="spinner-border spinner-border-sm text-white" />
        : <div className="text-center text-white">
            <i className="bi bi-camera-fill d-block" style={{ fontSize: '1.4rem' }} />
            <small className="fw-bold" style={{ fontSize: '0.72rem' }}>{label}</small>
          </div>
      }
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="d-none" onChange={onChange} />
    </div>
  )
}

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth()
  const navigate = useNavigate()

  // Profile edit state
  const [editMode, setEditMode]       = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({ fullName: user?.fullName || '', phone: user?.phone || '', bio: user?.bio || '' })

  // Password change state
  const [pwForm, setPwForm]   = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [savingPw, setSavingPw]     = useState(false)
  const [showPw, setShowPw]         = useState({ current: false, new: false, confirm: false })

  // Image upload loading states
  const [uploadingPic, setUploadingPic]     = useState(false)
  const [uploadingBanner, setUploadingBanner] = useState(false)

  if (!user) return null

  const initials = toInitials(user.fullName)
  const joinDate  = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
    : null

  const handleLogout = () => { logout(); navigate('/login') }

  // ── Save profile ─────────────────────────────────────────────
  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!profileForm.fullName.trim()) return notifyError('Name cannot be empty')
    setSavingProfile(true)
    try {
      const saved = await updateMyProfile({
        fullName: profileForm.fullName.trim(), phone: profileForm.phone.trim(), bio: profileForm.bio.trim(),
      })
      updateUser({ fullName: saved.fullName, phone: saved.phone || '', bio: saved.bio || '' })
      notifySuccess('Profile updated!')
      setEditMode(false)
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to update profile'))
    } finally { setSavingProfile(false) }
  }

  // ── Change password ───────────────────────────────────────────
  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (pwForm.newPassword !== pwForm.confirmPassword) return notifyError('Passwords do not match')
    if (pwForm.newPassword.length < 8) return notifyError('Password must be at least 8 characters')
    setSavingPw(true)
    try {
      // Changing the password signs out every other device; this one continues with the new token
      const { token } = await changePassword(pwForm.currentPassword, pwForm.newPassword)
      localStorage.setItem(TOKEN_KEY, token)
      notifySuccess('Password changed!')
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to change password'))
    } finally { setSavingPw(false) }
  }

  // ── Upload profile picture ────────────────────────────────────
  const handleProfilePicUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingPic(true)
    try {
      updateUser({ profileImage: (await uploadProfilePicture(file)).profileImage })
      notifySuccess('Profile picture updated!')
    } catch (err) {
      notifyError(errorMessage(err, 'Upload failed'))
    } finally { setUploadingPic(false) }
  }

  // ── Upload banner image ───────────────────────────────────────
  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingBanner(true)
    try {
      updateUser({ bannerImage: (await uploadBanner(file)).bannerImage })
      notifySuccess('Banner updated!')
    } catch (err) {
      notifyError(errorMessage(err, 'Upload failed'))
    } finally { setUploadingBanner(false) }
  }

  const roleColor = user.role === 'LANDLORD' ? '#059669' : '#4f46e5'
  const roleLabel = user.role === 'ADMIN' ? 'Admin Account'
    : user.role === 'LANDLORD' ? 'Landlord Account' : 'Student Account'

  return (
    <div className="container py-5 animate-fade-up" style={{ maxWidth: 780 }}>
      {/* Page header */}
      <div className="d-flex align-items-center gap-3 mb-5">
        <button className="btn-back" onClick={() => navigate(-1)}><i className="bi bi-arrow-left" /></button>
        <div>
          <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)', marginBottom: '0.15rem' }}>Account & Settings</h2>
          <p className="text-muted mb-0">Manage your personal information and security</p>
        </div>
      </div>

      {/* ── Profile Hero Card ────────────────────────────────────── */}
      <div className="panel p-0 border-0 shadow-sm mb-5 overflow-hidden">

        {/* Banner */}
        <div className="position-relative" style={{ height: 150 }}>
          {user.bannerImage
            ? <img src={getFullImageUrl(user.bannerImage)} alt="Banner" className="w-100 h-100 object-fit-cover" />
            : <div style={{ height: '100%', background: 'linear-gradient(135deg, var(--primary) 0%, #6366f1 100%)' }} />
          }
          {/* Banner upload overlay */}
          <UploadOverlay
            label="Change Banner"
            onChange={handleBannerUpload}
            loading={uploadingBanner}
            circular={false}
          />
          <div className="position-absolute bottom-0 end-0 m-2">
            <span className="badge bg-dark bg-opacity-50 text-white rounded-pill px-2 py-1" style={{ fontSize: '0.7rem', pointerEvents: 'none' }}>
              <i className="bi bi-camera me-1" />Change banner
            </span>
          </div>
        </div>

        {/* Avatar */}
        <div style={{ position: 'relative', display: 'inline-block', marginLeft: 36, marginTop: -52 }}>
          <div className="position-relative" style={{
            width: 100, height: 100, borderRadius: '50%',
            border: '4px solid white', boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
            overflow: 'hidden', background: 'white'
          }}>
            {user.profileImage
              ? <img src={getFullImageUrl(user.profileImage)} alt="Profile" className="w-100 h-100 object-fit-cover" />
              : <div style={{ width: '100%', height: '100%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Outfit', fontWeight: 800, fontSize: '2.2rem', color: 'white' }}>
                  {initials}
                </div>
            }
            <UploadOverlay label="Change Photo" onChange={handleProfilePicUpload} loading={uploadingPic} circular />
          </div>
        </div>

        <div className="px-5 pb-5 pt-3" style={{ background: 'var(--bg-surface)' }}>
          <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
            <div>
              <h3 className="fw-bolder mb-1" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>{user.fullName}</h3>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                {user.verified && <span className="badge rounded-pill bg-success-subtle text-success-emphasis px-3 py-2 fw-bold" style={{ fontSize: '0.8rem' }}><i className="bi bi-patch-check-fill me-1" />Verified</span>}
                <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: `${roleColor}18`, color: roleColor, fontSize: '0.8rem' }}>
                  <i className="bi bi-person-badge me-1" />{roleLabel}
                </span>
                {joinDate && <span className="text-muted" style={{ fontSize: '0.85rem' }}><i className="bi bi-calendar3 me-1" />Joined {joinDate}</span>}
              </div>
            </div>
          </div>
          <div className="row g-3 mt-3">
            <div className="col-md-6"><InfoRow icon="bi-envelope-fill" label="Email" value={user.email} /></div>
            <div className="col-md-6"><InfoRow icon="bi-telephone-fill" label="Phone" value={user.phone} /></div>
          </div>
        </div>
      </div>

      {/* ── Edit Personal Info ─────────────────────────────────── */}
      <SectionCard title="Personal Information" icon="bi-person-lines-fill">
        {!editMode ? (
          <div>
            <div className="row g-3 mb-4">
              <div className="col-md-6"><InfoRow icon="bi-person-fill" label="Full Name" value={user.fullName} /></div>
              <div className="col-md-6"><InfoRow icon="bi-telephone-fill" label="Phone Number" value={user.phone} /></div>
              <div className="col-12"><InfoRow icon="bi-chat-square-text-fill" label="About me" value={user.bio} /></div>
            </div>
            <div className="d-flex justify-content-end">
              <button className="btn-rh btn-rh-primary px-4" onClick={() => { setProfileForm({ fullName: user.fullName, phone: user.phone || '', bio: user.bio || '' }); setEditMode(true) }}>
                <i className="bi bi-pencil-fill me-2" />Edit Profile
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile}>
            <div className="row g-4 mb-4">
              <div className="col-md-6">
                <label className="form-label fw-bold" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>Full Name *</label>
                <input type="text" className="form-control py-3 rounded-4" value={profileForm.fullName}
                  onChange={e => setProfileForm(p => ({ ...p, fullName: e.target.value }))} required placeholder="Your full name" />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-bold" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>Phone Number</label>
                <input type="tel" className="form-control py-3 rounded-4" value={profileForm.phone}
                  onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value }))} placeholder="98XXXXXXXX" />
              </div>
              <div className="col-12">
                <label className="form-label fw-bold" htmlFor="profile-bio" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>About me</label>
                <textarea id="profile-bio" className="form-control rounded-4" rows={3} maxLength={500} value={profileForm.bio}
                  onChange={e => setProfileForm(p => ({ ...p, bio: e.target.value }))} placeholder="A short introduction that others can read" />
              </div>
              <div className="col-12">
                <label className="form-label fw-bold" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>Email Address</label>
                <input type="email" className="form-control py-3 rounded-4 text-muted" value={user.email} disabled
                  style={{ background: '#f8fafc', cursor: 'not-allowed' }} />
                <small className="text-muted d-block mt-1"><i className="bi bi-lock-fill me-1" />Email cannot be changed.</small>
              </div>
            </div>
            <div className="d-flex justify-content-end gap-3">
              <button type="button" className="btn-rh btn-rh-ghost px-4" onClick={() => setEditMode(false)}>Cancel</button>
              <button type="submit" className="btn-rh btn-rh-primary px-5" disabled={savingProfile}>
                {savingProfile ? <><span className="spinner-border spinner-border-sm me-2" />Saving...</> : <><i className="bi bi-check-circle-fill me-2" />Save Changes</>}
              </button>
            </div>
          </form>
        )}
      </SectionCard>

      {/* ── Change Password ────────────────────────────────────── */}
      <SectionCard title="Change Password" icon="bi-shield-lock-fill">
        <form onSubmit={handleChangePassword}>
          <div className="row g-4 mb-4">
            <div className="col-12">
              <label className="form-label fw-bold" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>Current Password *</label>
              <div className="input-group">
                <input type={showPw.current ? 'text' : 'password'} className="form-control py-3 border-end-0 rounded-start-4"
                  value={pwForm.currentPassword} onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))}
                  required placeholder="Enter your current password" />
                <button type="button" className="input-group-text bg-white border-start-0 rounded-end-4"
                  onClick={() => setShowPw(p => ({ ...p, current: !p.current }))}>
                  <i className={`bi bi-eye${showPw.current ? '-slash' : ''} text-muted`} />
                </button>
              </div>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-bold" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>New Password *</label>
              <div className="input-group">
                <input type={showPw.new ? 'text' : 'password'} className="form-control py-3 border-end-0 rounded-start-4"
                  value={pwForm.newPassword} onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
                  required placeholder="Min. 8 characters" />
                <button type="button" className="input-group-text bg-white border-start-0 rounded-end-4"
                  onClick={() => setShowPw(p => ({ ...p, new: !p.new }))}>
                  <i className={`bi bi-eye${showPw.new ? '-slash' : ''} text-muted`} />
                </button>
              </div>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-bold" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)' }}>Confirm New Password *</label>
              <div className="input-group">
                <input type={showPw.confirm ? 'text' : 'password'} className="form-control py-3 border-end-0 rounded-start-4"
                  value={pwForm.confirmPassword} onChange={e => setPwForm(p => ({ ...p, confirmPassword: e.target.value }))}
                  required placeholder="Repeat new password"
                  style={{ borderColor: pwForm.confirmPassword && pwForm.confirmPassword !== pwForm.newPassword ? '#dc2626' : '' }} />
                <button type="button" className="input-group-text bg-white border-start-0 rounded-end-4"
                  onClick={() => setShowPw(p => ({ ...p, confirm: !p.confirm }))}>
                  <i className={`bi bi-eye${showPw.confirm ? '-slash' : ''} text-muted`} />
                </button>
              </div>
              {pwForm.confirmPassword && pwForm.confirmPassword !== pwForm.newPassword && (
                <small className="text-danger mt-1 d-block"><i className="bi bi-exclamation-circle me-1" />Passwords do not match</small>
              )}
            </div>
          </div>
          {pwForm.newPassword.length > 0 && (
            <div className="mb-4">
              <div className="d-flex align-items-center gap-2 mb-1">
                <small className="text-muted">Strength:</small>
                <small className="fw-bold" style={{ color: pwForm.newPassword.length < 8 ? '#dc2626' : pwForm.newPassword.length < 12 ? '#d97706' : '#059669' }}>
                  {pwForm.newPassword.length < 8 ? 'Too short' : pwForm.newPassword.length < 12 ? 'Fair' : 'Strong'}
                </small>
              </div>
              <div className="progress" style={{ height: 4, borderRadius: 4 }}>
                <div className="progress-bar" style={{
                  width: `${Math.min((pwForm.newPassword.length / 12) * 100, 100)}%`,
                  background: pwForm.newPassword.length < 8 ? '#dc2626' : pwForm.newPassword.length < 12 ? '#d97706' : '#059669',
                  borderRadius: 4, transition: 'width 0.3s'
                }} />
              </div>
            </div>
          )}
          <div className="d-flex justify-content-end">
            <button type="submit" className="btn-rh btn-rh-primary px-5" disabled={savingPw}>
              {savingPw ? <><span className="spinner-border spinner-border-sm me-2" />Changing...</> : <><i className="bi bi-lock-fill me-2" />Update Password</>}
            </button>
          </div>
        </form>
      </SectionCard>

      {user?.role === 'STUDENT' && <StudentProfileSection />}
      {user?.role === 'LANDLORD' && <LandlordProfileSection />}
      {user?.role !== 'ADMIN' && <VerificationSection />}

      {/* ── Danger Zone ───────────────────────────────────────── */}
      <div style={{ background: 'var(--danger-light)', border: '1px solid rgba(239,68,68,0.2)', borderLeft: '3px solid var(--danger)', borderRadius: 'var(--r-xl)', padding: '1.5rem 1.75rem' }}>
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <div style={{ fontWeight: 700, color: 'var(--danger)', marginBottom: '0.25rem' }}>Sign Out</div>
            <small style={{ color: 'var(--danger)', opacity: 0.7 }}>Log out of your RentHub account on this device</small>
          </div>
          <button className="btn btn-danger px-4 py-2 fw-bold rounded-pill"
            onClick={() => { if (window.confirm('Are you sure you want to log out?')) handleLogout() }}>
            <i className="bi bi-box-arrow-right me-2" />Logout
          </button>
        </div>
      </div>
    </div>
  )
}
