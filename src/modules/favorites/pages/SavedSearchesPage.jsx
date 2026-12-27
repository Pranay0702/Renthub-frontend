import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import { filterChips, fromSavedFilters, toSearch } from '@/modules/property/search/filterState'
import { getAmenities, getColleges } from '@/services/propertyService'
import { deleteSavedSearch, getSavedSearches, setSearchEmails } from '@/services/savedSearchService'
import { useConfirm } from '@/shared/components/ConfirmProvider'
import { notifyError, notifySuccess } from '@/shared/utils/toast'
import SavedTabs from '../components/SavedTabs'

export default function SavedSearchesPage() {
  const confirm = useConfirm()
  const [searches, setSearches] = useState([])
  const [colleges, setColleges] = useState([])
  const [amenities, setAmenities] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    getColleges().then(setColleges).catch(() => {})
    getAmenities().then(setAmenities).catch(() => {})
    getSavedSearches()
      .then(setSearches)
      .catch(err => notifyError(errorMessage(err, 'Could not load your saved searches')))
      .finally(() => setLoading(false))
  }, [])

  const toggleEmails = async (search) => {
    setBusyId(search.id)
    try {
      const updated = await setSearchEmails(search.id, !search.emailAlerts)
      setSearches(list => list.map(s => (s.id === updated.id ? updated : s)))
    } catch (err) {
      notifyError(errorMessage(err, 'Could not change this search'))
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (search) => {
    if (!(await confirm({ title: 'Remove this search?', message: `You will no longer hear about new homes for "${search.name}".`, confirmLabel: 'Remove', variant: 'danger' }))) return
    try {
      await deleteSavedSearch(search.id)
      setSearches(list => list.filter(s => s.id !== search.id))
      notifySuccess('Search removed')
    } catch (err) {
      notifyError(errorMessage(err, 'Could not remove this search'))
    }
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  return (
    <div className="container page" style={{ maxWidth: 980 }}>
      <header className="page-head">
        <div>
          <h1>Saved searches</h1>
          <p>We tell you when a new home matches one of these.</p>
        </div>
      </header>
      <SavedTabs />

      {searches.length === 0 ? (
        <div className="panel empty">
          <i className="bi bi-bell" />
          <h3>No saved searches yet</h3>
          <p>Choose your filters on the search page, then press Save this search.</p>
          <Link to="/search" className="btn-rh btn-rh-primary">Start a search</Link>
        </div>
      ) : (
        <div className="rows">
          {searches.map(search => {
            const filters = fromSavedFilters(search.filters)
            return (
              <div key={search.id} className="row-item flex-wrap">
                <div className="grow" style={{ flexBasis: 260 }}>
                  <div className="t">{search.name}</div>
                  <div className="muted">{filterChips(filters, colleges, amenities).map(chip => chip.text).join(', ')}</div>
                </div>
                <label className="form-check form-switch d-flex align-items-center gap-2 mb-0">
                  <input type="checkbox" role="switch" className="form-check-input mt-0" checked={search.emailAlerts} disabled={busyId === search.id} onChange={() => toggleEmails(search)} />
                  E-mail me
                </label>
                <Link className="btn-rh btn-rh-outline" to={`/search${toSearch(filters)}`}>{search.matchCount === 1 ? 'See 1 home' : `See ${search.matchCount} homes`}</Link>
                <button type="button" className="icon-btn" aria-label={`Remove ${search.name}`} onClick={() => remove(search)}><i className="bi bi-trash" /></button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
