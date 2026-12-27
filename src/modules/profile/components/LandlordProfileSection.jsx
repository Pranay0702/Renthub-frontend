import React, { useState, useEffect } from 'react'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { errorMessage } from '@/api/axios'
import { getLandlordProfile, updateLandlordProfile } from '@/services/userService'

export default function LandlordProfileSection() {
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
    } catch (err) {
      notifyError(errorMessage(err, 'Update failed'))
    } finally { setSaving(false) }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.25rem' }}>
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
