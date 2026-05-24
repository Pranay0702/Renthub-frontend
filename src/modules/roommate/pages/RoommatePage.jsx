import React, { useState, useEffect } from 'react'
import api from '@/api/axios'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'

const CITIES = ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Pokhara', 'Chitwan', 'Biratnagar']
const GENDERS = ['ANY', 'MALE', 'FEMALE']

export default function RoommatePage() {
  const [form, setForm] = useState({
    budgetMin: '', budgetMax: '', preferredCity: 'Kathmandu',
    genderPreference: 'ANY', lifestyleNotes: '',
  })
  const [cityFilter, setCityFilter] = useState('')
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    Promise.all([
      api.get('/roommates/profile').catch(() => ({ data: { data: {} } })),
      api.get('/roommates/matches', { params: cityFilter ? { city: cityFilter } : {} }).catch(() => ({ data: { data: [] } })),
    ])
      .then(([profRes, matchRes]) => {
        const p = profRes.data.data || {}
        if (p.budgetMin != null || p.preferredCity) {
          setForm({
            budgetMin: p.budgetMin ?? '',
            budgetMax: p.budgetMax ?? '',
            preferredCity: p.preferredCity || 'Kathmandu',
            genderPreference: p.genderPreference || 'ANY',
            lifestyleNotes: p.lifestyleNotes || '',
          })
        }
        setMatches(matchRes.data.data || [])
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [cityFilter])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/roommates/profile', {
        budgetMin: form.budgetMin ? Number(form.budgetMin) : null,
        budgetMax: form.budgetMax ? Number(form.budgetMax) : null,
        preferredCity: form.preferredCity,
        genderPreference: form.genderPreference,
        lifestyleNotes: form.lifestyleNotes,
      })
      notifySuccess('Roommate profile saved')
      load()
    } catch (err) {
      notifyError(err.response?.data?.message || 'Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading && matches.length === 0) {
    return <div className="spinner-overlay"><div className="spinner-border text-primary" /></div>
  }

  return (
    <div className="container py-5 animate-fade-up" style={{ maxWidth: 900 }}>
      <h2 className="fw-bolder mb-1" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>Roommate Finder</h2>
      <p className="text-muted mb-4">Find students with similar budget and location preferences</p>

      <div className="panel p-4 mb-4">
        <h5 className="fw-bold mb-3">Your preferences</h5>
        <form onSubmit={handleSave}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-bold">Preferred city</label>
              <select className="form-select" value={form.preferredCity} onChange={e => setForm(f => ({ ...f, preferredCity: e.target.value }))}>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-bold">Gender preference</label>
              <select className="form-select" value={form.genderPreference} onChange={e => setForm(f => ({ ...f, genderPreference: e.target.value }))}>
                {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-bold">Budget min (Rs.)</label>
              <input type="number" className="form-control" value={form.budgetMin} onChange={e => setForm(f => ({ ...f, budgetMin: e.target.value }))} />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-bold">Budget max (Rs.)</label>
              <input type="number" className="form-control" value={form.budgetMax} onChange={e => setForm(f => ({ ...f, budgetMax: e.target.value }))} />
            </div>
            <div className="col-12">
              <label className="form-label small fw-bold">Lifestyle notes</label>
              <textarea className="form-control" rows={3} value={form.lifestyleNotes} onChange={e => setForm(f => ({ ...f, lifestyleNotes: e.target.value }))} placeholder="Study habits, cleanliness, sleep schedule..." />
            </div>
          </div>
          <button type="submit" className="btn btn-primary rounded-pill px-4 mt-3" disabled={saving}>
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="fw-bold mb-0">Potential matches</h5>
        <select className="form-select form-select-sm" style={{ width: 180 }} value={cityFilter} onChange={e => setCityFilter(e.target.value)}>
          <option value="">All cities</option>
          {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {matches.length === 0 ? (
        <div className="text-center py-4 text-muted">No matches yet. Save your profile and check back later.</div>
      ) : (
        <div className="row g-3">
          {matches.map(m => (
            <div key={m.id || m.userId} className="col-md-6">
              <div className="card border-0 shadow-sm p-4 h-100" style={{ borderRadius: 'var(--radius-xl)' }}>
                <div className="d-flex align-items-center gap-3 mb-2">
                  <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold" style={{ width: 44, height: 44 }}>
                    {(m.fullName || '?').charAt(0)}
                  </div>
                  <div>
                    <div className="fw-bold">{m.fullName}</div>
                    <small className="text-muted">{m.preferredCity || '—'}</small>
                  </div>
                </div>
                <p className="small text-muted mb-2">
                  Budget: Rs.{Number(m.budgetMin || 0).toLocaleString()} – {Number(m.budgetMax || 0).toLocaleString()}
                  {m.genderPreference && <> · {m.genderPreference}</>}
                </p>
                {m.lifestyleNotes && <p className="small mb-0">{m.lifestyleNotes}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
