import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { getAmenities, getColleges, searchProperties } from '@/services/propertyService'
import { useCities } from '@/shared/hooks/useCities'
import SaveSearchDialog from '../search/SaveSearchDialog'
import SearchFilters from '../search/SearchFilters'
import SearchMap from '../search/SearchMap'
import SearchResults from '../search/SearchResults'
import { EMPTY_FILTERS, filterChips, parseFiltersFromSearch, toRequest, toSearch } from '../search/filterState'

export default function SearchPage() {
  const { user } = useAuth()
  const cities = useCities()
  const location = useLocation()
  const navigate = useNavigate()

  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [page, setPage] = useState(0)
  const [hoveredId, setHoveredId] = useState(null)
  const [showFilters, setShowFilters] = useState(false)
  const [mapView, setMapView] = useState(true) // small screens show either the map or the list
  const [savingSearch, setSavingSearch] = useState(false)
  const [colleges, setColleges] = useState([])
  const [amenityList, setAmenityList] = useState([])
  const [filters, setFilters] = useState(() => parseFiltersFromSearch(location.search))
  const typingTimer = useRef(null)
  const cardRefs = useRef({})

  useEffect(() => {
    getColleges().then(setColleges).catch(() => {})
    getAmenities().then(setAmenityList).catch(() => {})
    return () => clearTimeout(typingTimer.current)
  }, [])

  // The address is the single source of truth: every change of it runs exactly one search
  const [seenSearch, setSeenSearch] = useState(location.search)
  const [attempt, setAttempt] = useState(0)
  if (seenSearch !== location.search) {
    setSeenSearch(location.search)
    setFilters(parseFiltersFromSearch(location.search))
    setLoading(true)
  }

  useEffect(() => {
    let current = true // a slow answer to an old search must not replace a newer one
    const wanted = Math.max(0, Number(new URLSearchParams(location.search).get('page')) || 0)
    searchProperties(toRequest(parseFiltersFromSearch(location.search), wanted))
      .then(result => {
        if (!current) return
        setProperties(result.items)
        setTotalPages(result.totalPages)
        setTotalElements(result.totalElements)
        setPage(wanted)
        setError(null)
      })
      .catch(err => { if (current) setError(errorMessage(err, 'Could not load listings.')) })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [location.search, attempt])

  const goTo = useCallback((nextPage, nextFilters, keepHistory = nextPage > 0) => {
    clearTimeout(typingTimer.current)
    navigate({ pathname: '/search', search: toSearch(nextFilters, nextPage) }, { replace: !keepHistory })
  }, [navigate])

  const retry = () => { setLoading(true); setAttempt(n => n + 1) }

  const update = (changes) => {
    // A place chosen by name replaces an area chosen on the map
    const place = 'city' in changes || 'collegeId' in changes ? { bounds: '' } : {}
    const next = { ...filters, ...place, ...changes }
    setFilters(next)
    goTo(0, next)
  }

  // Lists search at once; typed values search when typing pauses
  const handleChange = (e) => {
    const { name, value, tagName } = e.target
    if (tagName === 'SELECT') return update({ [name]: value })
    const next = { ...filters, [name]: value }
    setFilters(next)
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => goTo(0, next), 600)
  }

  const searchArea = (bounds) => {
    const next = { ...filters, city: '', collegeId: '', bounds }
    setFilters(next)
    goTo(0, next, true) // so Back returns to the previous area
  }

  const clearFilters = () => {
    setShowFilters(false)
    update(EMPTY_FILTERS)
  }

  const scrollToCard = useCallback((id) => {
    cardRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [])

  // After signing in, come back to this search
  const saveSearch = () => (user ? setSavingSearch(true) : navigate('/login', { state: { from: location } }))
  const chips = filterChips(filters, colleges, amenityList)

  return (
    <div style={{ height: 'calc(100vh - 65px)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <SearchFilters
        filters={filters} cities={cities} colleges={colleges} amenityList={amenityList}
        open={showFilters} onToggleOpen={() => setShowFilters(open => !open)}
        mapView={mapView} onToggleMap={() => setMapView(shown => !shown)}
        onChange={handleChange} onUpdate={update} onClear={clearFilters}
        onSubmit={e => { e.preventDefault(); goTo(0, filters) }}
      />

      <div className="d-flex flex-grow-1 overflow-hidden">
        <div
          className={`h-100 overflow-y-auto custom-scrollbar ${mapView ? 'd-none d-lg-block' : 'd-block'}`}
          style={{ width: '100%', maxWidth: 700, flexShrink: 0, background: 'var(--bg-main)' }}
        >
          <div className="p-3 p-md-4">
            <SearchResults
              properties={properties} filters={filters} colleges={colleges}
              chips={showFilters ? [] : chips}
              loading={loading} error={error} totalElements={totalElements} page={page} totalPages={totalPages}
              hoveredId={hoveredId} onHover={setHoveredId} cardRefs={cardRefs}
              onUpdate={update} onClear={clearFilters} onRetry={retry} onPage={next => goTo(next, filters)}
              onSave={saveSearch}
            />
          </div>
        </div>

        <div className={`flex-grow-1 position-relative ${mapView ? 'd-block' : 'd-none d-lg-block'}`} style={{ minWidth: 0 }}>
          <SearchMap
            properties={properties} cities={cities} colleges={colleges} filters={filters} loading={loading}
            hoveredId={hoveredId} onHover={setHoveredId} onSelect={scrollToCard} onNavigate={navigate}
            onCollege={collegeId => update({ collegeId: String(collegeId) })} onSearchArea={searchArea}
          />
          <div className="position-absolute bottom-0 start-50 translate-middle-x d-lg-none mb-4" style={{ zIndex: 1000 }}>
            <button
              type="button"
              onClick={() => setMapView(false)}
              className="btn btn-dark px-4 py-3 d-flex align-items-center gap-2"
              style={{ background: 'var(--secondary)', border: 'none', fontWeight: 600, fontSize: '0.95rem' }}
            >
              <i className="bi bi-list-ul" />
              Show {totalElements || properties.length} listings
            </button>
          </div>
        </div>
      </div>

      {savingSearch && (
        <SaveSearchDialog filters={filters} suggestedName={chips.map(chip => chip.text).join(', ')} onClose={() => setSavingSearch(false)} />
      )}
    </div>
  )
}
