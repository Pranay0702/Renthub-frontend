import React, { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { errorMessage, smallImage } from '@/api/axios'
import { deleteRoommateProfile, getRoommateMatches, getRoommateProfile, saveRoommateProfile } from '@/services/roommateService'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { useCities } from '@/shared/hooks/useCities'
import { initials, rupees, titleCase } from '@/shared/utils/format'

const GENDERS = [['ANY', 'Any gender'], ['MALE', 'Male'], ['FEMALE', 'Female']]
const EMPTY = { budgetMin: '', budgetMax: '', preferredCity: '', genderPreference: 'ANY', lifestyleNotes: '' }

const budgetText = ({ budgetMin, budgetMax }) => {
  if (budgetMin != null && budgetMax != null) return `${rupees(budgetMin)} to ${rupees(budgetMax)}`
  if (budgetMax != null) return `Up to ${rupees(budgetMax)}`
  if (budgetMin != null) return `From ${rupees(budgetMin)}`
  return 'Budget not given'
}

export default function RoommatePage() {
  const navigate = useNavigate()
  const cities = useCities().map(c => c.name)
  const [form, setForm] = useState(EMPTY)
  const [hasProfile, setHasProfile] = useState(false)
  const [cityFilter, setCityFilter] = useState('')
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const loadMatches = useCallback(() => getRoommateMatches(cityFilter)
    .then(setMatches)
    .catch(err => notifyError(errorMessage(err, 'Could not load matches')))
    .finally(() => setLoading(false)), [cityFilter])

  useEffect(() => { loadMatches() }, [loadMatches])

  useEffect(() => {
    getRoommateProfile()
      .then(p => {
        if (!p.id) return
        setHasProfile(p.active !== false)
        setForm({
          budgetMin: p.budgetMin ?? '',
          budgetMax: p.budgetMax ?? '',
          preferredCity: p.preferredCity || EMPTY.preferredCity,
          genderPreference: p.genderPreference || 'ANY',
          lifestyleNotes: p.lifestyleNotes || '',
        })
      })
      .catch(() => {})
  }, [])

  const set = (name) => (e) => setForm(f => ({ ...f, [name]: e.target.value }))
  const budgetError = form.budgetMin !== '' && form.budgetMax !== '' && Number(form.budgetMin) > Number(form.budgetMax)
    ? 'The minimum budget cannot be higher than the maximum' : ''

  const handleSave = async (e) => {
    e.preventDefault()
    if (budgetError) return
    setSaving(true)
    try {
      await saveRoommateProfile({
        ...form,
        budgetMin: form.budgetMin !== '' ? Number(form.budgetMin) : null,
        budgetMax: form.budgetMax !== '' ? Number(form.budgetMax) : null,
      })
      setHasProfile(true)
      notifySuccess('Roommate profile saved')
      await loadMatches()
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to save profile'))
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async () => {
    if (!window.confirm('Remove your roommate profile? Other students will no longer see you here.')) return
    try {
      await deleteRoommateProfile()
      setHasProfile(false)
      setForm(EMPTY)
      notifySuccess('Roommate profile removed')
      await loadMatches()
    } catch (err) {
      notifyError(errorMessage(err, 'Could not remove your profile'))
    }
  }

  const openChat = (m) => navigate('/messages', {
    state: { chat: { otherUserId: m.userId, otherName: m.fullName, otherImage: m.profileImage, propertyId: null } },
  })

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  return (
    <div className="container py-5 animate-fade-up" style={{ maxWidth: 900 }}>
      <h2 className="fw-bolder mb-1" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>Roommate Finder</h2>
      <p className="text-muted mb-4">Find students with a similar budget and location</p>

      <div className="panel p-4 mb-4">
        <h5 className="fw-bold mb-3">Your preferences</h5>
        <form onSubmit={handleSave}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-bold" htmlFor="rm-city">Preferred city</label>
              <select id="rm-city" className="form-select" value={form.preferredCity} onChange={set('preferredCity')}>
                <option value="">Any city</option>
                {[...new Set([...cities, form.preferredCity])].filter(Boolean).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-bold" htmlFor="rm-gender">Gender preference</label>
              <select id="rm-gender" className="form-select" value={form.genderPreference} onChange={set('genderPreference')}>
                {GENDERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-bold" htmlFor="rm-min">Minimum budget (Rs. per month)</label>
              <input id="rm-min" type="number" min="0" className={`form-control ${budgetError ? 'is-invalid' : ''}`} value={form.budgetMin} onChange={set('budgetMin')} />
              {budgetError && <div className="invalid-feedback">{budgetError}</div>}
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-bold" htmlFor="rm-max">Maximum budget (Rs. per month)</label>
              <input id="rm-max" type="number" min="0" className="form-control" value={form.budgetMax} onChange={set('budgetMax')} />
            </div>
            <div className="col-12">
              <label className="form-label small fw-bold" htmlFor="rm-notes">Lifestyle notes</label>
              <textarea id="rm-notes" className="form-control" rows={3} maxLength={2000} value={form.lifestyleNotes} onChange={set('lifestyleNotes')} placeholder="Study habits, cleanliness, sleep schedule..." />
            </div>
          </div>
          <div className="d-flex gap-2 mt-3">
            <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={saving || Boolean(budgetError)}>
              {saving ? 'Saving...' : 'Save profile'}
            </button>
            {hasProfile && <button type="button" className="btn btn-link text-danger" onClick={handleRemove}>Remove my profile</button>}
          </div>
        </form>
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="fw-bold mb-0">Potential matches</h5>
        <select className="form-select form-select-sm" style={{ width: 180 }} aria-label="Filter matches by city" value={cityFilter} onChange={e => setCityFilter(e.target.value)}>
          <option value="">All cities</option>
          {cities.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {matches.length === 0 ? (
        <div className="text-center py-4 text-muted">
          {cityFilter ? `No students are looking in ${cityFilter} yet.` : hasProfile ? 'No matches yet. Check back later.' : 'No matches yet. Save your profile so others can find you.'}
        </div>
      ) : (
        <div className="row g-3">
          {matches.map(m => (
            <div key={m.userId} className="col-md-6">
              <div className="card border-0 shadow-sm p-4 h-100" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
                <div className="d-flex align-items-center gap-3 mb-2">
                  <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold overflow-hidden flex-shrink-0" style={{ width: 44, height: 44 }}>
                    {m.profileImage ? <img {...smallImage(m.profileImage)} alt="" className="w-100 h-100 object-fit-cover" /> : initials(m.fullName)}
                  </div>
                  <div className="flex-grow-1">
                    <Link to={`/users/${m.userId}/profile`} className="fw-bold">{m.fullName}</Link>
                    {m.verified && <i className="bi bi-patch-check-fill text-success ms-1" title="Verified student" />}
                    <div className="small text-muted">{[m.collegeName, m.preferredCity].filter(Boolean).join(' · ') || 'City not given'}</div>
                  </div>
                  {hasProfile && m.matchScore != null && (
                    <span className="badge rounded-pill bg-success-subtle text-success-emphasis px-3 py-2">{m.matchScore}% match</span>
                  )}
                </div>
                <p className="small text-muted mb-2">
                  {budgetText(m)}{m.genderPreference && m.genderPreference !== 'ANY' && <> · Prefers {titleCase(m.genderPreference)}</>}
                </p>
                {m.lifestyleNotes && <p className="small mb-3">{m.lifestyleNotes}</p>}
                <button className="btn btn-outline-primary btn-sm rounded-pill mt-auto align-self-start px-3" onClick={() => openChat(m)}>
                  <i className="bi bi-chat-dots me-1" />Message
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
