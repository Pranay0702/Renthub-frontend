import React, { useState, useEffect, useCallback } from 'react'
import Avatar from '@/shared/components/Avatar'
import { Link, useNavigate } from 'react-router-dom'
import { errorMessage, } from '@/api/axios'
import { deleteRoommateProfile, getRoommateMatches, getRoommateProfile, saveRoommateProfile } from '@/services/roommateService'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { useCities } from '@/shared/hooks/useCities'
import { rupees, titleCase } from '@/shared/utils/format'
import { useConfirm } from '@/shared/components/ConfirmProvider'

const GENDERS = [['ANY', 'Any gender'], ['MALE', 'Male'], ['FEMALE', 'Female']]
const EMPTY = { budgetMin: '', budgetMax: '', preferredCity: '', genderPreference: 'ANY', lifestyleNotes: '' }

const budgetText = ({ budgetMin, budgetMax }) => {
  if (budgetMin != null && budgetMax != null) return `${rupees(budgetMin)} to ${rupees(budgetMax)}`
  if (budgetMax != null) return `Up to ${rupees(budgetMax)}`
  if (budgetMin != null) return `From ${rupees(budgetMin)}`
  return 'Budget not given'
}

export default function RoommatePage() {
  const confirm = useConfirm()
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
    if (!await confirm({ title: 'Remove your roommate profile?', message: 'Other students will no longer see you here.', confirmLabel: 'Remove', variant: 'danger' })) return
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
    <div className="container page">
      <header className="page-head">
        <div>
          <h1>Roommate Finder</h1>
          <p>Students with a similar budget and city, best match first.</p>
        </div>
      </header>

      <div className="mates">
      <div className="panel p-4 mates-form">
        <h2 className="h5 fw-bold mb-3">Your preferences</h2>
        <form onSubmit={handleSave}>
          <div className="row g-3">
            <div className="col-6">
              <label className="form-label" htmlFor="rm-city">City</label>
              <select id="rm-city" className="form-select" value={form.preferredCity} onChange={set('preferredCity')}>
                <option value="">Any city</option>
                {[...new Set([...cities, form.preferredCity])].filter(Boolean).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label" htmlFor="rm-gender">Live with</label>
              <select id="rm-gender" className="form-select" value={form.genderPreference} onChange={set('genderPreference')}>
                {GENDERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label" htmlFor="rm-min">Rent from (Rs.)</label>
              <input id="rm-min" type="number" min="0" className={`form-control ${budgetError ? 'is-invalid' : ''}`} value={form.budgetMin} onChange={set('budgetMin')} />
              {budgetError && <div className="invalid-feedback">{budgetError}</div>}
            </div>
            <div className="col-6">
              <label className="form-label" htmlFor="rm-max">Rent up to (Rs.)</label>
              <input id="rm-max" type="number" min="0" className="form-control" value={form.budgetMax} onChange={set('budgetMax')} />
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="rm-notes">Lifestyle notes</label>
              <textarea id="rm-notes" className="form-control" rows={3} maxLength={2000} value={form.lifestyleNotes} onChange={set('lifestyleNotes')} placeholder="Study habits, cleanliness, sleep schedule..." />
            </div>
          </div>
          <div className="d-flex gap-2 mt-3">
            <button type="submit" className="btn-rh btn-rh-primary" disabled={saving || Boolean(budgetError)}>
              {saving ? 'Saving...' : 'Save profile'}
            </button>
            {hasProfile && <button type="button" className="btn-rh btn-rh-ghost text-danger" onClick={handleRemove}>Remove my profile</button>}
          </div>
        </form>
      </div>

      <div>
      <div className="sec-head align-items-center">
        <h2>Potential matches</h2>
        <select className="form-select form-select-sm" style={{ width: 180 }} aria-label="Filter matches by city" value={cityFilter} onChange={e => setCityFilter(e.target.value)}>
          <option value="">All cities</option>
          {cities.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {matches.length === 0 ? (
        <div className="panel empty muted">
          {cityFilter ? `No students are looking in ${cityFilter} yet.` : hasProfile ? 'No matches yet. Check back later.' : 'No matches yet. Save your profile so others can find you.'}
        </div>
      ) : (
        <div className="rows">
          {matches.map(m => (
            <div key={m.userId} className="row-item align-items-start py-4">
              <Avatar name={m.fullName} image={m.profileImage} size={56} />
              <div className="grow">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <Link to={`/users/${m.userId}/profile`} className="fw-semibold text-reset fs-5">{m.fullName}</Link>
                  {m.verified && <i className="bi bi-patch-check-fill text-success" title="Verified student" />}
                  {hasProfile && m.matchScore != null && <span className="badge-rh badge-rh-success">{m.matchScore}% match</span>}
                </div>
                <div className="muted">
                  {[m.collegeName, m.preferredCity, budgetText(m), m.genderPreference && m.genderPreference !== 'ANY' && `Prefers ${titleCase(m.genderPreference)}`].filter(Boolean).join(', ')}
                </div>
                {m.lifestyleNotes && <p className="mt-2 mb-0" style={{ color: 'var(--text-sub)' }}>{m.lifestyleNotes}</p>}
              </div>
              <button type="button" className="btn-rh btn-rh-outline px-3 py-2" onClick={() => openChat(m)} aria-label={`Message ${m.fullName}`}><i className="bi bi-chat-dots" /><span className="d-none d-sm-inline">Message</span></button>
            </div>
          ))}
        </div>
      )}
      </div>
      </div>
    </div>
  )
}
