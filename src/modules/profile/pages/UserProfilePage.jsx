import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { errorMessage, getFullImageUrl } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'
import Facts from '@/modules/profile/components/Facts'
import Skyline from '@/modules/property/components/Skyline'
import { getPublicProfile } from '@/services/userService'
import Avatar from '@/shared/components/Avatar'
import { titleCase } from '@/shared/utils/format'
import { notifyError } from '@/shared/utils/toast'
import './profile.css'

export default function UserProfilePage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    getPublicProfile(userId).then(setProfile).catch(err => {
      notifyError(errorMessage(err, 'Could not load user profile'))
      navigate(-1)
    })
  }, [userId, navigate])

  if (!profile) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  const joined = profile.createdAt && new Date(profile.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
  const mine = user.id === profile.id
  const rows = [['University', profile.university], ['Business', profile.businessName], ['Email', profile.email], ['Phone', profile.phone]].filter(([, value]) => value)

  return (
    <div>
      <div className="cover">{profile.bannerImage ? <img src={getFullImageUrl(profile.bannerImage)} alt="" /> : <Skyline />}</div>
      <div className="container profile-grid">
        <aside className="who">
          <div className="who-photo"><Avatar name={profile.fullName} image={profile.profileImage} size={112} /></div>
          <h1>{profile.fullName} {profile.verified && <i className="bi bi-patch-check-fill text-success fs-5" title="Verified" />}</h1>
          <p className="who-meta">{titleCase(profile.role)}{joined && `, joined ${joined}`}</p>
          {mine && <Link className="btn-rh btn-rh-outline w-100 mt-3" to="/profile">Edit your profile</Link>}
          {!mine && user.role === 'STUDENT' && profile.role === 'STUDENT' && (
            <button type="button" className="btn-rh btn-rh-primary w-100 mt-3" onClick={() => navigate('/messages', {
              state: { chat: { otherUserId: profile.id, otherName: profile.fullName, otherImage: profile.profileImage, propertyId: null } },
            })}><i className="bi bi-chat-dots" />Message</button>
          )}
        </aside>
        <div className="profile-main">
          {!mine && <button type="button" className="btn-back" onClick={() => navigate(-1)}><i className="bi bi-arrow-left" />Back</button>}
          <section className="block">
            <div className="block-head"><h2>About {profile.fullName?.split(' ')[0]}</h2></div>
            <p className={profile.bio ? '' : 'muted'} style={{ maxWidth: '65ch', whiteSpace: 'pre-line' }}>{profile.bio || 'No introduction yet.'}</p>
          </section>
          {rows.length > 0 && <Facts rows={rows} />}
        </div>
      </div>
    </div>
  )
}
