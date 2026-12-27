import React, { useState, useEffect } from 'react'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { errorMessage } from '@/api/axios'
import Facts from '@/modules/profile/components/Facts'
import { getLandlordProfile, updateLandlordProfile } from '@/services/userService'

export default function LandlordProfileSection({ onSaved }) {
  const [profile, setProfile] = useState(null)
  const [editMode, setEditMode] = useState(false)
  const [form, setForm]       = useState({ businessName: '', address: '', citizenshipNumber: '' })
  const [saving, setSaving]   = useState(false)

  useEffect(() => {
    getLandlordProfile()
      .then(p => {
        setProfile(p)
        setForm({ businessName: p?.businessName || '', address: p?.address || '', citizenshipNumber: p?.citizenshipNumber || '' })
      })
      .catch(() => {})
  }, [])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      setProfile(await updateLandlordProfile(form))
      notifySuccess('Landlord profile updated!')
      setEditMode(false)
      onSaved?.()
    } catch (err) {
      notifyError(errorMessage(err, 'Update failed'))
    } finally { setSaving(false) }
  }

  if (!editMode) return (
    <section className="block">
      <div className="block-head">
        <h2>Business Details</h2>
        <button id="edit-landlord-profile" type="button" className="btn-rh btn-rh-outline" onClick={() => setEditMode(true)}>Edit</button>
      </div>
      <Facts rows={[['Business name', profile?.businessName], ['Address', profile?.address], ['Citizenship number', profile?.citizenshipNumber]]} />
    </section>
  )

  return (
    <section className="block">
      <div className="block-head"><h2>Business Details</h2></div>
      <form onSubmit={handleSaveProfile} id="landlord-profile-form" className="row g-3">
        {[['businessName', 'Business name', 'e.g. SG Properties'], ['address', 'Address', ''], ['citizenshipNumber', 'Citizenship number', '']].map(([key, label, placeholder]) => (
          <div className="col-md-6" key={key}>
            <label className="form-label" htmlFor={`ll-${key}`}>{label}</label>
            <input id={`ll-${key}`} className="form-control" value={form[key]} placeholder={placeholder} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))} />
          </div>
        ))}
        <div className="col-12 d-flex gap-2">
          <button id="landlord-profile-save" type="submit" className="btn-rh btn-rh-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
          <button type="button" className="btn-rh btn-rh-ghost" onClick={() => setEditMode(false)}>Cancel</button>
        </div>
      </form>
    </section>
  )
}
