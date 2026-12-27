import React, { useState, useEffect } from 'react'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { errorMessage } from '@/api/axios'
import { getStudentProfile, updateStudentProfile } from '@/services/userService'
import { getColleges } from '@/services/propertyService'

export default function StudentProfileSection({ onSaved }) {
  const [form, setForm] = useState({
    collegeName: '', course: '', preferredLocation: '',
    budgetMin: '', budgetMax: '', lifestylePreferences: '',
  })
  const [loading, setLoading] = useState(true)
  const [colleges, setColleges] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getColleges().then(setColleges).catch(() => {})
    getStudentProfile()
      .then(profile => {
        const p = profile || {}
        setForm({
          collegeName: p.collegeName || '',
          course: p.course || '',
          preferredLocation: p.preferredLocation || '',
          budgetMin: p.budgetMin ?? '',
          budgetMax: p.budgetMax ?? '',
          lifestylePreferences: p.lifestylePreferences || '',
        })
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    if (form.budgetMin !== '' && form.budgetMax !== '' && Number(form.budgetMin) > Number(form.budgetMax)) {
      return notifyError('The minimum budget cannot be higher than the maximum')
    }
    setSaving(true)
    try {
      await updateStudentProfile({
        ...form,
        budgetMin: form.budgetMin !== '' ? Number(form.budgetMin) : null,
        budgetMax: form.budgetMax !== '' ? Number(form.budgetMax) : null,
      })
      notifySuccess('Student profile updated')
      onSaved?.()
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to save'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="text-muted py-3">Loading student profile...</div>

  return (
    <section className="block">
      <div className="block-head"><h2>What you are looking for</h2></div>
      <form onSubmit={handleSave}>
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label">College / university</label>
            <input className="form-control" list="college-names" value={form.collegeName} onChange={e => setForm(f => ({ ...f, collegeName: e.target.value }))} />
            <datalist id="college-names">{colleges.map(c => <option key={c.id} value={c.name} />)}</datalist>
          </div>
          <div className="col-md-6">
            <label className="form-label">Course</label>
            <input className="form-control" value={form.course} onChange={e => setForm(f => ({ ...f, course: e.target.value }))} />
          </div>
          <div className="col-md-6">
            <label className="form-label">Preferred area</label>
            <input className="form-control" value={form.preferredLocation} onChange={e => setForm(f => ({ ...f, preferredLocation: e.target.value }))} placeholder="e.g. Patan, Thamel" />
          </div>
          <div className="col-md-3">
            <label className="form-label">Budget from (Rs.)</label>
            <input type="number" min="0" className="form-control" value={form.budgetMin} onChange={e => setForm(f => ({ ...f, budgetMin: e.target.value }))} />
          </div>
          <div className="col-md-3">
            <label className="form-label">Budget to (Rs.)</label>
            <input type="number" min="0" className="form-control" value={form.budgetMax} onChange={e => setForm(f => ({ ...f, budgetMax: e.target.value }))} />
          </div>
          <div className="col-12">
            <label className="form-label">How you like to live</label>
            <textarea className="form-control" rows={2} value={form.lifestylePreferences} onChange={e => setForm(f => ({ ...f, lifestylePreferences: e.target.value }))} />
          </div>
        </div>
        <button type="submit" className="btn-rh btn-rh-primary mt-4" disabled={saving}>
          {saving ? 'Saving...' : 'Save student profile'}
        </button>
      </form>
    </section>
  )
}
