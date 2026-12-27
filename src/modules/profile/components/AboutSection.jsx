import React, { useState } from 'react'
import { errorMessage } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'
import Facts from '@/modules/profile/components/Facts'
import { updateMyProfile } from '@/services/userService'
import { notifyError, notifySuccess } from '@/shared/utils/toast'

export default function AboutSection() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.fullName.trim()) return notifyError('Name cannot be empty')
    setSaving(true)
    try {
      const saved = await updateMyProfile({ fullName: form.fullName.trim(), phone: form.phone.trim(), bio: form.bio.trim() })
      updateUser({ fullName: saved.fullName, phone: saved.phone || '', bio: saved.bio || '' })
      notifySuccess('Profile updated!')
      setForm(null)
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to update profile'))
    } finally { setSaving(false) }
  }

  if (!form) return (
    <section className="block">
      <div className="block-head">
        <h2>About you</h2>
        <button type="button" className="btn-rh btn-rh-outline" onClick={() => setForm({ fullName: user.fullName, phone: user.phone || '', bio: user.bio || '' })}>Edit Profile</button>
      </div>
      <Facts rows={[['Full name', user.fullName], ['Email', user.email], ['Phone', user.phone], ['Introduction', user.bio]]} />
    </section>
  )

  return (
    <section className="block">
      <div className="block-head"><h2>About you</h2></div>
      <form onSubmit={handleSave} className="row g-3">
        <div className="col-md-6">
          <label className="form-label" htmlFor="profile-name">Full name</label>
          <input id="profile-name" className="form-control" value={form.fullName} onChange={set('fullName')} required />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="profile-phone">Phone</label>
          <input id="profile-phone" type="tel" className="form-control" value={form.phone} onChange={set('phone')} placeholder="98XXXXXXXX" />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="profile-bio">Introduction</label>
          <textarea id="profile-bio" className="form-control" rows={4} maxLength={500} value={form.bio} onChange={set('bio')}
            placeholder={user.role === 'STUDENT' ? 'What you study, and what you are like to live with' : 'A few words about you'} />
          <p className="form-hint">Others see this on your public profile. {form.bio.length}/500</p>
        </div>
        <div className="col-12 d-flex gap-2">
          <button type="submit" className="btn-rh btn-rh-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
          <button type="button" className="btn-rh btn-rh-ghost" onClick={() => setForm(null)}>Cancel</button>
        </div>
      </form>
    </section>
  )
}
