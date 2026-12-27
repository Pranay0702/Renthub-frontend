import React, { useState } from 'react'
import { errorMessage } from '@/api/axios'
import { saveSearch } from '@/services/savedSearchService'
import Dialog from '@/shared/components/Dialog'
import { notifySuccess } from '@/shared/utils/toast'
import { toSavedFilters } from './filterState'

export default function SaveSearchDialog({ filters, suggestedName, onClose }) {
  const [name, setName] = useState(suggestedName.slice(0, 100))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return setError('Give this search a name')
    setSaving(true)
    try {
      await saveSearch(name.trim(), toSavedFilters(filters))
      notifySuccess('Search saved. We will tell you when a new home matches.')
      onClose()
    } catch (err) {
      setError(errorMessage(err, 'Could not save this search'))
      setSaving(false)
    }
  }

  return (
    <Dialog title="Save this search" onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} noValidate>
        <p className="muted">When a new home matches, you get a notification and an e-mail. You can switch the e-mails off at any time.</p>
        <label className="form-label" htmlFor="saved-search-name">Name</label>
        <input id="saved-search-name" className={`form-control${error ? ' is-invalid' : ''}`} maxLength={100} value={name}
          onChange={e => { setName(e.target.value); setError('') }} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="d-flex gap-2 justify-content-end mt-4">
          <button type="button" className="btn-rh btn-rh-ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="btn-rh btn-rh-primary" disabled={saving}>{saving ? 'Saving...' : 'Save search'}</button>
        </div>
      </form>
    </Dialog>
  )
}
