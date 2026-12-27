import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { errorMessage, getFullImageUrl } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'
import AboutSection from '@/modules/profile/components/AboutSection'
import LandlordProfileSection from '@/modules/profile/components/LandlordProfileSection'
import SecuritySection from '@/modules/profile/components/SecuritySection'
import StudentProfileSection from '@/modules/profile/components/StudentProfileSection'
import VerificationSection from '@/modules/profile/components/VerificationSection'
import Skyline from '@/modules/property/components/Skyline'
import { getStats } from '@/services/adminService'
import { getLandlordAnalytics, getStudentAnalytics } from '@/services/analyticsService'
import { getLandlordProfile, getStudentProfile, getVerification, uploadBanner, uploadProfilePicture } from '@/services/userService'
import Avatar from '@/shared/components/Avatar'
import { titleCase } from '@/shared/utils/format'
import { notifyError, notifySuccess } from '@/shared/utils/toast'
import './profile.css'

const TABS = {
  STUDENT: [['about', 'About you'], ['housing', 'What you are looking for'], ['verification', 'Verification'], ['security', 'Password']],
  LANDLORD: [['about', 'About you'], ['business', 'Business'], ['verification', 'Verification'], ['security', 'Password']],
  ADMIN: [['about', 'About you'], ['security', 'Password']],
}

const activityOf = {
  STUDENT: () => getStudentAnalytics().then(a => [
    ['Confirmed homes', a.confirmedBookings, '/student/bookings'],
    ['Pending requests', a.pendingBookings, '/student/bookings'],
    ['Saved homes', a.savedProperties, '/student/favorites'],
  ]),
  LANDLORD: () => getLandlordAnalytics().then(a => [
    ['Active listings', a.activeListings, '/landlord/dashboard'],
    ['Listing views', a.totalViews, '/landlord/dashboard'],
    ['Pending requests', a.pendingBookings ?? a.pendingRequests, '/landlord/bookings'],
  ]),
  ADMIN: () => getStats().then(a => [
    ['Users', a.totalUsers, '/admin/dashboard'],
    ['Listings', a.totalProperties, '/admin/dashboard'],
    ['Open complaints', a.pendingReports, '/admin/dashboard'],
  ]),
}

function PhotoButton({ label, className, busy, onPick, children }) {
  const input = useRef(null)
  return (
    <>
      <button type="button" className={className} onClick={() => input.current.click()} disabled={busy} aria-label={label}>
        {busy ? <span className="spinner-border spinner-border-sm" /> : children}
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="d-none" aria-label={label}
        onChange={e => { if (e.target.files?.[0]) onPick(e.target.files[0]); e.target.value = '' }} />
    </>
  )
}

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [uploading, setUploading] = useState('')
  const [details, setDetails] = useState(null)
  const [verification, setVerification] = useState(null)
  const [activity, setActivity] = useState([])
  const role = user?.role

  const loadDetails = useCallback(() => {
    if (!role || role === 'ADMIN') return
    ;(role === 'STUDENT' ? getStudentProfile() : getLandlordProfile()).then(p => setDetails(p || {})).catch(() => {})
    getVerification().then(v => setVerification(v?.status || 'NOT_SUBMITTED')).catch(() => {})
  }, [role])

  useEffect(() => {
    loadDetails()
    activityOf[role]?.().then(list => setActivity(list.filter(([, n]) => n != null))).catch(() => {})
  }, [role, loadDetails])

  if (!user) return null

  const tabs = TABS[role] || TABS.ADMIN
  const tab = tabs.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'about'
  const openTab = (key) => setParams(key === 'about' ? {} : { tab: key }, { replace: true })

  const upload = async (kind, file) => {
    setUploading(kind)
    try {
      if (kind === 'photo') updateUser({ profileImage: (await uploadProfilePicture(file)).profileImage })
      else updateUser({ bannerImage: (await uploadBanner(file)).bannerImage })
      notifySuccess(kind === 'photo' ? 'Profile picture updated!' : 'Cover updated!')
    } catch (err) {
      notifyError(errorMessage(err, 'Upload failed'))
    } finally { setUploading('') }
  }

  const steps = role === 'ADMIN' || !details || !verification ? [] : [
    ['Add your phone number', user.phone, 'about'],
    ['Write a short introduction', user.bio, 'about'],
    role === 'STUDENT' ? ['Choose your college', details.collegeName, 'housing'] : ['Add your business address', details.address, 'business'],
    ...(role === 'STUDENT' ? [['Set your budget', details.budgetMax, 'housing']] : []),
    ['Verify your identity', user.verified || verification === 'APPROVED' || verification === 'PENDING', 'verification'],
  ]
  const hasPhoto = Boolean(user.profileImage)
  const done = steps.filter(([, ok]) => ok).length + (hasPhoto ? 1 : 0)
  const percent = Math.round((done / (steps.length + 1)) * 100)
  const joined = user.createdAt && new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })

  return (
    <div>
      <div className="cover">
        {user.bannerImage ? <img src={getFullImageUrl(user.bannerImage)} alt="" /> : <Skyline />}
        <div className="cover-edit"><div className="container">
          <PhotoButton label="Change cover photo" className="btn-rh btn-rh-outline" busy={uploading === 'cover'} onPick={f => upload('cover', f)}>
            <i className="bi bi-camera" />Change cover
          </PhotoButton>
        </div></div>
      </div>

      <div className="container profile-grid">
        <aside className="who">
          <div className="who-photo">
            <Avatar name={user.fullName} image={user.profileImage} size={112} />
            <PhotoButton label="Change profile photo" className="icon-btn" busy={uploading === 'photo'} onPick={f => upload('photo', f)}><i className="bi bi-camera" /></PhotoButton>
          </div>
          <h1>{user.fullName} {user.verified && <i className="bi bi-patch-check-fill text-success fs-5" title="Verified" />}</h1>
          <p className="who-meta">{role === 'ADMIN' ? 'Administrator' : titleCase(role)}{joined && `, joined ${joined}`}</p>
          {user.bio && <p className="who-bio">{user.bio}</p>}

          {steps.length > 0 && percent < 100 && (
            <>
              <hr />
              <h2>Your profile is {percent}% complete</h2>
              <div className="meter"><i style={{ width: `${percent}%` }} /></div>
              <ul className="todo">
                <li><i className={`bi ${hasPhoto ? 'bi-check-circle-fill' : 'bi-circle'}`} /><span className={hasPhoto ? 'done' : ''}>Add a photo</span></li>
                {steps.map(([label, ok, target]) => (
                  <li key={label}>
                    <i className={`bi ${ok ? 'bi-check-circle-fill' : 'bi-circle'}`} />
                    {ok ? <span className="done">{label}</span> : <button type="button" onClick={() => openTab(target)}>{label}</button>}
                  </li>
                ))}
              </ul>
            </>
          )}

          <hr />
          <div className="who-links">
            {activity.map(([label, value, to]) => <Link key={label} to={to}>{label}<strong>{Number(value).toLocaleString()}</strong></Link>)}
            {role !== 'ADMIN' && <Link to={`/users/${user.id}/profile`}>View public profile<i className="bi bi-arrow-right" /></Link>}
            <button type="button" className="text-danger" onClick={() => { logout(); navigate('/login') }}>Sign out<i className="bi bi-box-arrow-right" /></button>
          </div>
        </aside>

        <div className="profile-main">
          <div className="tabs" role="tablist" aria-label="Profile sections">
            {tabs.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => openTab(key)}>{label}</button>)}
          </div>
          {tab === 'about' && <AboutSection />}
          {tab === 'housing' && <StudentProfileSection onSaved={loadDetails} />}
          {tab === 'business' && <LandlordProfileSection onSaved={loadDetails} />}
          {tab === 'verification' && <VerificationSection onSaved={loadDetails} />}
          {tab === 'security' && <SecuritySection />}
        </div>
      </div>
    </div>
  )
}
