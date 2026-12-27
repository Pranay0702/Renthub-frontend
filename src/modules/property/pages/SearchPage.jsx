import React, { useState, useEffect, useCallback, useRef, memo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { errorMessage, getFullImageUrl, showFallbackImage } from '@/api/axios'
import { getAmenities, getColleges, searchProperties } from '@/services/propertyService'
import { CITIES, FURNISHING, MAP_TILES, PROPERTY_TYPES as TYPES } from '@/shared/utils/constants'
import { rupees, titleCase } from '@/shared/utils/format'
import PropertyCard from '@/modules/property/components/PropertyCard'
import PropertyCardSkeleton from '@/shared/components/PropertyCardSkeleton'

import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'


// City center coordinates for map initial view
const CITY_COORDS = {
  Kathmandu: [27.7172, 85.3240],
  Lalitpur: [27.6644, 85.3188],
  Bhaktapur: [27.6710, 85.4298],
  Pokhara: [28.2096, 83.9856],
  Chitwan: [27.5291, 84.3542],
  Biratnagar: [26.4525, 87.2718],
  Itahari: [26.6619, 87.2742],
  default: [27.7172, 85.3240],
}

const EMPTY_FILTERS = {
  city: '', type: '', minPrice: '', maxPrice: '', keyword: '', sort: 'newest',
  collegeId: '', maxDistanceKm: '25', amenityIds: [], gender: '',
  minBedrooms: '', minBathrooms: '', furnishing: '',
  bounds: '', // map area as "south,west,north,east"
}

/** "south,west,north,east" as numbers, or null when the text is not a valid area. */
function parseBounds(text) {
  const sides = (text || '').split(',').map(Number)
  return text && sides.length === 4 && sides.every(Number.isFinite) ? sides : null
}

function parseFiltersFromSearch(search) {
  const params = new URLSearchParams(search)
  const amenityParam = params.get('amenityIds')
  return {
    ...EMPTY_FILTERS,
    keyword: params.get('keyword') || '',
    city: params.get('city') || '',
    type: (params.get('type') || '').toUpperCase(),
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    collegeId: params.get('collegeId') || '',
    maxDistanceKm: params.get('maxDistanceKm') || EMPTY_FILTERS.maxDistanceKm,
    gender: params.get('gender') || '',
    minBedrooms: params.get('minBedrooms') || '',
    minBathrooms: params.get('minBathrooms') || '',
    furnishing: params.get('furnishing') || '',
    bounds: parseBounds(params.get('bounds')) ? params.get('bounds') : '',
    sort: params.get('sort') || 'newest',
    amenityIds: amenityParam ? amenityParam.split(',').filter(Boolean) : [],
  }
}

/** The address holds the search, so it can be shared, bookmarked and returned to with the back button. */
function toSearch(filters, page = 0) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (key === 'maxDistanceKm' && !filters.collegeId) return
    const text = Array.isArray(value) ? value.join(',') : String(value).trim()
    if (text && !(key === 'sort' && text === EMPTY_FILTERS.sort)) params.set(key, text)
  })
  if (page > 0) params.set('page', page)
  const query = params.toString()
  return query ? `?${query}` : ''
}

const SORTS = { newest: 'createdAt,desc', price_asc: 'rentAmount,asc', price_desc: 'rentAmount,desc' }

const areaRequest = (bounds) => {
  const [south, west, north, east] = parseBounds(bounds) || []
  return { south, west, north, east }
}

const toRequest = (f, page) => ({
  ...areaRequest(f.bounds),
  page,
  size: 20,
  sort: SORTS[f.sort] || SORTS.newest,
  city: f.city || undefined,
  type: f.type || undefined,
  minPrice: f.minPrice || undefined,
  maxPrice: f.maxPrice || undefined,
  keyword: f.keyword.trim() || undefined,
  gender: f.gender || undefined,
  minBedrooms: f.minBedrooms || undefined,
  minBathrooms: f.minBathrooms || undefined,
  furnishing: f.furnishing || undefined,
  amenityIds: f.amenityIds.length ? f.amenityIds.join(',') : undefined,
  collegeId: f.collegeId || undefined,
  maxDistanceKm: f.collegeId ? f.maxDistanceKm || EMPTY_FILTERS.maxDistanceKm : undefined,
})

function paginationPages(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i)
  const start = Math.max(0, Math.min(current - 3, total - 7))
  return Array.from({ length: 7 }, (_, i) => start + i)
}

const getPropertyType = (property) =>
  (property?.propertyType || property?.type || 'FLAT').toUpperCase()

function makePriceIcon(price, isHovered) {
  return L.divIcon({
    className: 'price-marker-wrapper',
    iconSize: null,
    popupAnchor: [0, -34],
    html: `<div class="price-marker-bubble ${isHovered ? 'is-hovered' : ''}">${rupees(price)}<span class="price-marker-tail"></span></div>`,
  })
}

const escapeHtml = (text) => text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

function makeCollegeIcon(name, isSelected) {
  return L.divIcon({
    className: 'custom-college-marker',
    iconSize: null,
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
    html: `
      <div class="college-marker-bubble ${isSelected ? 'is-selected' : ''}">
        <i class="bi bi-mortarboard-fill"></i>
        <span class="college-marker-tooltip">${escapeHtml(name)}</span>
      </div>`,
  })
}

const boundsText = (b) => [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map(n => n.toFixed(5)).join(',')

/** Moves the map when the place in the address changes, and reports what it shows and when the visitor moves it. */
function MapSync({ city, colleges, collegeId, bounds, onView, onUserMove }) {
  const movedByPage = useRef(false)
  const map = useMapEvents({
    dragstart: () => { movedByPage.current = false },
    dragend: () => onUserMove(),
    zoomend: () => { if (!movedByPage.current) onUserMove() },
    moveend: () => { movedByPage.current = false; onView(map.getBounds()) },
  })

  useEffect(() => { onView(map.getBounds()) }, [map, onView])

  useEffect(() => {
    const area = parseBounds(bounds)
    // After "Search this area" the map already shows it. A shared link or the back button has to go there.
    if (area && boundsText(map.getBounds()) === bounds) return
    movedByPage.current = true
    if (area) {
      map.fitBounds([[area[0], area[1]], [area[2], area[3]]], { animate: false })
      movedByPage.current = false
      return
    }
    const college = colleges.find(c => String(c.id) === String(collegeId))
    if (college?.latitude && college?.longitude) {
      map.flyTo([college.latitude, college.longitude], 14, { duration: 1.2 })
    } else {
      map.flyTo(CITY_COORDS[city] || CITY_COORDS.default, city ? 14 : 12, { duration: 1.2 })
    }
  }, [city, collegeId, colleges, bounds, map])
  return null
}

// ── Shared Memoized Components to Prevent Re-Renders ─────────

const MemoizedMarker = memo(({ property, isHovered, onHover, onClick, onNavigate }) => {
  return (
    <Marker
      position={[property.latitude, property.longitude]}
      icon={makePriceIcon(property.pricePerMonth, isHovered)}
      eventHandlers={{
        mouseover: () => onHover(property.id),
        mouseout: () => onHover(null),
        click: () => onClick(property.id),
      }}
    >
      <Popup maxWidth={220} className="rh-popup">
        <div
          style={{ cursor: 'pointer', borderRadius: 14, overflow: 'hidden', width: 220 }}
          onClick={() => onNavigate(`/properties/${property.id}`)}
        >
          <div style={{ position: 'relative' }}>
            <img
              src={getFullImageUrl((property.images?.find(i => i.cover) || property.images?.[0])?.imageUrl)}
              style={{ width: '100%', height: 120, objectFit: 'cover' }}
              loading="lazy"
              alt={property.title}
              onError={showFallbackImage}
            />
            <div style={{ position: 'absolute', bottom: 8, left: 8, background: 'rgba(9,9,11,0.85)', backdropFilter: 'blur(4px)', color: 'white', padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
              {getPropertyType(property)}
            </div>
          </div>
          <div style={{ padding: '12px 16px' }}>
            <div style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 16, marginBottom: 4, fontFamily: 'Outfit' }}>
              Rs. {Number(property.pricePerMonth).toLocaleString()}
              <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: 12 }}>/mo</span>
            </div>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-main)', marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {property.title}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <i className="bi bi-geo-alt-fill text-muted" />
              <span className="text-truncate">{property.city}</span>
            </div>
            <div className="btn-rh btn-rh-primary w-100" style={{ marginTop: 12, padding: '6px', fontSize: 13, borderRadius: 8 }}>
              View Details
            </div>
          </div>
        </div>
      </Popup>
    </Marker>
  )
})

const MemoizedPropertyCardWrapper = memo(({ property, isHovered, onHover, cardRefCallback }) => {
  return (
    <div
      className="col-12 col-sm-6 animate-fade-up"
      ref={cardRefCallback}
      onMouseEnter={() => onHover(property.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div
        style={{
          borderRadius: 'var(--radius-xl)',
          outline: isHovered ? '2px solid var(--primary)' : '2px solid transparent',
          outlineOffset: '2px',
          transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          height: '100%',
        }}
        className={isHovered ? 'shadow-lg' : ''}
      >
        <PropertyCard property={property} />
      </div>
    </div>
  )
})

// ─────────────────────────────────────────────────────────────────
export default function SearchPage() {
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
  const [mapView, setMapView] = useState(true)  // toggle on mobile

  const [colleges, setColleges] = useState([])
  const [amenityList, setAmenityList] = useState([])
  const [filters, setFilters] = useState(() => parseFiltersFromSearch(location.search))
  const [mapBounds, setMapBounds] = useState(null)
  const [mapMoved, setMapMoved] = useState(false)
  const typingTimer = useRef(null)

  useEffect(() => {
    getColleges().then(setColleges).catch(() => {})
    getAmenities().then(setAmenityList).catch(() => {})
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

  useEffect(() => () => clearTimeout(typingTimer.current), [])

  const fetchProperties = useCallback((p, f, keepHistory = p > 0) => {
    clearTimeout(typingTimer.current)
    navigate({ pathname: '/search', search: toSearch(f, p) }, { replace: !keepHistory })
  }, [navigate])

  const retry = () => { setLoading(true); setAttempt(n => n + 1) }

  const update = (changes) => {
    // A place chosen by name replaces an area chosen on the map
    const place = 'city' in changes || 'collegeId' in changes ? { bounds: '' } : {}
    if ('city' in changes || 'collegeId' in changes) setMapMoved(false)
    const next = { ...filters, ...place, ...changes }
    setFilters(next)
    fetchProperties(0, next)
  }

  const applyCollegeFilter = (collegeId) => update({ collegeId: String(collegeId) })

  const handleSearch = (e) => { e.preventDefault(); fetchProperties(0, filters) }

  // Lists search at once; typed values search when typing pauses
  const handleChange = (e) => {
    const { name, value, tagName } = e.target
    if (tagName === 'SELECT') return update({ [name]: value })
    const next = { ...filters, [name]: value }
    setFilters(next)
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => fetchProperties(0, next), 600)
  }

  const handleMapMoved = useCallback(() => setMapMoved(true), [])

  const searchThisArea = () => {
    setMapMoved(false)
    const next = { ...filters, city: '', collegeId: '', bounds: boundsText(mapBounds) }
    setFilters(next)
    fetchProperties(0, next, true) // so Back returns to the previous area
  }

  const toggleAmenity = (id) => update({
    amenityIds: filters.amenityIds.includes(id) ? filters.amenityIds.filter(x => x !== id) : [...filters.amenityIds, id],
  })

  const clearFilters = () => {
    setShowFilters(false)
    update(EMPTY_FILTERS)
  }

  const mapped = properties.filter(p => p.latitude != null && p.longitude != null)
  const filterCount = [filters.city, filters.type, filters.minPrice || filters.maxPrice, filters.keyword, filters.collegeId,
    filters.gender, filters.minBedrooms, filters.minBathrooms, filters.furnishing, filters.bounds].filter(Boolean).length + filters.amenityIds.length
  const hasFilters = filterCount > 0
  const visibleCount = mapBounds ? mapped.filter(p => mapBounds.contains([p.latitude, p.longitude])).length : mapped.length

  // Each chip removes its own filter
  const chips = [
    filters.keyword && { text: `"${filters.keyword}"`, icon: 'bi-search', clear: { keyword: '' } },
    filters.city && { text: filters.city, icon: 'bi-geo-alt', clear: { city: '' } },
    filters.bounds && { text: 'Map area', icon: 'bi-map', clear: { bounds: '' } },
    filters.type && { text: titleCase(filters.type), clear: { type: '' } },
    filters.collegeId && {
      text: colleges.find(c => String(c.id) === String(filters.collegeId))?.name || 'Near college',
      icon: 'bi-mortarboard', clear: { collegeId: '' },
    },
    (filters.minPrice || filters.maxPrice) && {
      text: filters.maxPrice ? `${rupees(filters.minPrice)} to ${rupees(filters.maxPrice)}` : `From ${rupees(filters.minPrice)}`,
      clear: { minPrice: '', maxPrice: '' },
    },
    filters.minBedrooms && { text: `${filters.minBedrooms}+ bedrooms`, clear: { minBedrooms: '' } },
    filters.minBathrooms && { text: `${filters.minBathrooms}+ bathrooms`, clear: { minBathrooms: '' } },
    filters.furnishing && { text: FURNISHING.find(([v]) => v === filters.furnishing)?.[1] || filters.furnishing, clear: { furnishing: '' } },
    filters.gender && { text: { ANY: 'Open to all', MALE: 'Male only', FEMALE: 'Female only' }[filters.gender], clear: { gender: '' } },
    ...filters.amenityIds.map(id => ({
      text: amenityList.find(a => a.id === id)?.name || 'Amenity',
      clear: { amenityIds: filters.amenityIds.filter(x => x !== id) },
    })),
  ].filter(Boolean)

  const mapCenter = CITY_COORDS[filters.city] || CITY_COORDS.default

  // ── Scroll a card into view when a map marker popup opens ──────
  const cardRefs = useRef({})
  const scrollToCard = useCallback((id) => {
    cardRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [])
  const handleHover = useCallback((id) => { setHoveredId(id) }, [])

  return (
    <div style={{ height: 'calc(100vh - 70px)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

      {/* ── TOP SEARCH BAR (premium design) ── */}
      <div
        style={{ flexShrink: 0, zIndex: 100, background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="container-fluid px-3 px-md-4 py-2">
          <form onSubmit={handleSearch}>
            <div className="d-flex align-items-center gap-2 flex-wrap">

              {/* Keyword */}
              <div className="position-relative flex-grow-1" style={{ minWidth: 160, maxWidth: 320 }}>
                <i className="bi bi-search position-absolute"
                  style={{ left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: '0.9rem', zIndex: 2, color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="form-control"
                  style={{ fontSize: '0.9rem', height: 44, fontWeight: 500, paddingLeft: '2.75rem', borderRadius: 'var(--r-pill)' }}
                  placeholder="City, area or keyword"
                  name="keyword" value={filters.keyword} onChange={handleChange}
                />
              </div>

              {/* City */}
              <select
                className="form-select form-select-bar"
                style={{ width: 'auto', minWidth: 140, fontSize: '0.9rem', height: 44, fontWeight: 500, borderRadius: 'var(--r-pill)' }}
                name="city" value={filters.city} onChange={handleChange}
              >
                <option value="">Any City</option>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              {/* Type */}
              <select
                className="form-select form-select-bar"
                style={{ width: 'auto', minWidth: 140, fontSize: '0.9rem', height: 44, fontWeight: 500, borderRadius: 'var(--r-pill)' }}
                name="type" value={filters.type} onChange={handleChange}
              >
                <option value="">Any Type</option>
                {TYPES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
              </select>

              {/* More Filters toggle */}
              <button
                type="button"
                onClick={() => setShowFilters(s => !s)}
                className={`btn rounded-pill d-flex align-items-center gap-2 ${showFilters || hasFilters ? 'btn-primary' : 'btn-rh-outline px-4'}`}
                style={{
                  height: 44,
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  background: showFilters || hasFilters ? '' : 'var(--bg-elevated)',
                  color: showFilters || hasFilters ? '#fff' : 'var(--text-sub)',
                  border: showFilters || hasFilters ? '1px solid transparent' : '1px solid var(--border-light)'
                }}
              >
                <i className="bi bi-sliders2" />
                Filters
                {hasFilters && (
                  <span className="badge bg-white text-primary rounded-pill ms-1" style={{ fontSize: '0.75rem' }}>
                    {filterCount}
                  </span>
                )}
              </button>

              {/* Search */}
              <button type="submit" className="btn-rh btn-rh-primary rounded-pill px-4 ms-1 shadow-sm" style={{ height: 44, fontSize: '0.9rem' }}>
                Search
              </button>

              {/* Sort */}
              <select
                className="form-select form-select-bar rounded-pill d-none d-md-block ms-auto"
                style={{ width: 'auto', minWidth: 160, fontSize: '0.9rem', height: 44, fontWeight: 500, backgroundColor: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }}
                name="sort" value={filters.sort}
                onChange={handleChange}
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
              </select>

              {/* Mobile: toggle map/list */}
              <button
                type="button"
                onClick={() => setMapView(v => !v)}
                className="btn btn-rh-outline rounded-pill d-lg-none ms-auto"
                style={{ height: 44, fontSize: '0.9rem', fontWeight: 600, padding: '0 1rem', background: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }}
              >
                <i className={`bi bi-${mapView ? 'list-ul' : 'map-fill'} me-2`} />
                {mapView ? 'List' : 'Map'}
              </button>
            </div>
          </form>

          {/* ── Expanded Filters Panel ── */}
          {showFilters && (
            <div className="border-top mt-3 pt-3 pb-2 animate-fade-up" style={{ borderColor: 'var(--border-subtle)', animationDuration: '0.2s' }}>
              <div className="d-flex flex-wrap gap-4 align-items-end">

                {/* Type quick-select pills */}
                <div>
                  <label className="text-muted fw-bold d-block mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Type</label>
                  <div className="d-flex gap-2">
                    {['', ...TYPES].map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => update({ type: t })}
                        className={`btn btn-sm rounded-pill fw-bold ${filters.type === t ? 'btn-primary' : ''}`}
                        style={{
                          fontSize: '0.85rem',
                          padding: '0.4rem 1.1rem',
                          background: filters.type === t ? '' : 'var(--bg-elevated)',
                          color: filters.type === t ? '#fff' : 'var(--text-sub)',
                          border: filters.type === t ? '1px solid transparent' : '1px solid var(--border-light)'
                        }}
                      >
                        {t === '' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price range */}
                <div>
                  <label className="text-muted fw-bold d-block mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Price Range (Rs.)</label>
                  <div className="d-flex align-items-center gap-2">
                    <input
                      type="number" className="form-control" min="0" placeholder="Min"
                      name="minPrice" value={filters.minPrice} onChange={handleChange}
                      style={{ width: 110, fontSize: '0.9rem', height: 40, background: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }}
                    />
                    <span className="text-muted fw-bold">–</span>
                    <input
                      type="number" className="form-control" min="0" placeholder="Max"
                      name="maxPrice" value={filters.maxPrice} onChange={handleChange}
                      style={{ width: 110, fontSize: '0.9rem', height: 40, background: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="filter-minBedrooms" className="text-muted fw-bold d-block mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Bedrooms</label>
                  <select id="filter-minBedrooms" className="form-select form-select-bar" style={{ maxWidth: 200, height: 40, backgroundColor: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }} name="minBedrooms" value={filters.minBedrooms} onChange={handleChange}>
                    <option value="">Any</option>
                    {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}+</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-minBathrooms" className="text-muted fw-bold d-block mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Bathrooms</label>
                  <select id="filter-minBathrooms" className="form-select form-select-bar" style={{ maxWidth: 200, height: 40, backgroundColor: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }} name="minBathrooms" value={filters.minBathrooms} onChange={handleChange}>
                    <option value="">Any</option>
                    {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}+</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-furnishing" className="text-muted fw-bold d-block mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Furnishing</label>
                  <select id="filter-furnishing" className="form-select form-select-bar" style={{ maxWidth: 200, height: 40, backgroundColor: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }} name="furnishing" value={filters.furnishing} onChange={handleChange}>
                    <option value="">Any</option>
                    {FURNISHING.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-muted fw-bold d-block mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Gender preference</label>
                  <select className="form-select form-select-bar" style={{ maxWidth: 200, height: 40, backgroundColor: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }}
                    name="gender" value={filters.gender} onChange={handleChange}>
                    <option value="">Any</option>
                    <option value="ANY">Open to all</option>
                    <option value="MALE">Male only</option>
                    <option value="FEMALE">Female only</option>
                  </select>
                </div>

                <div>
                  <label className="text-muted fw-bold d-block mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Quick Price</label>
                  <div className="d-flex gap-2 flex-wrap">
                    {[
                      { label: 'Under 5k', min: '', max: '5000' },
                      { label: '5k–10k', min: '5000', max: '10000' },
                      { label: '10k–20k', min: '10000', max: '20000' },
                      { label: 'Over 20k', min: '20000', max: '' },
                    ].map(r => (
                      <button
                        key={r.label} type="button"
                        onClick={() => update({ minPrice: r.min, maxPrice: r.max })}
                        className={`btn btn-sm rounded-pill fw-bold ${filters.minPrice === r.min && filters.maxPrice === r.max ? 'btn-primary' : ''}`}
                        style={{
                          fontSize: '0.85rem',
                          padding: '0.4rem 1.1rem',
                          background: filters.minPrice === r.min && filters.maxPrice === r.max ? '' : 'var(--bg-elevated)',
                          color: filters.minPrice === r.min && filters.maxPrice === r.max ? '#fff' : 'var(--text-sub)',
                          border: filters.minPrice === r.min && filters.maxPrice === r.max ? '1px solid transparent' : '1px solid var(--border-light)'
                        }}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-muted fw-bold d-block mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Near college</label>
                  <div className="d-flex gap-2 align-items-center flex-wrap">
                    <select className="form-select form-select-bar" style={{ minWidth: 220, height: 40, backgroundColor: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }}
                      name="collegeId" value={filters.collegeId} onChange={handleChange}>
                      <option value="">Any college</option>
                      {colleges.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
                    </select>
                    <input type="number" className="form-control" style={{ width: 90, height: 40, background: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }}
                      name="maxDistanceKm" value={filters.maxDistanceKm} onChange={handleChange} min="1" max="50" title="Max km" />
                    <span className="text-muted small">km radius</span>
                  </div>
                </div>

                {amenityList.length > 0 && (
                  <div className="w-100">
                    <label className="text-muted fw-bold d-block mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Amenities</label>
                    <div className="d-flex flex-wrap gap-2">
                      {amenityList.map(a => (
                        <button key={a.id} type="button" onClick={() => toggleAmenity(a.id)}
                          className={`btn btn-sm rounded-pill fw-medium ${filters.amenityIds.includes(a.id) ? 'btn-primary' : ''}`}
                          style={{
                            background: filters.amenityIds.includes(a.id) ? '' : 'var(--bg-elevated)',
                            color: filters.amenityIds.includes(a.id) ? '#fff' : 'var(--text-sub)',
                            border: filters.amenityIds.includes(a.id) ? '1px solid transparent' : '1px solid var(--border-light)',
                            padding: '0.35rem 0.95rem',
                            fontSize: '0.8rem'
                          }}
                        >
                          {a.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {hasFilters && (
                  <button type="button" onClick={clearFilters}
                    className="btn btn-ghost-danger btn-sm rounded-pill ms-auto fw-bold"
                    style={{ fontSize: '0.85rem' }}>
                    <i className="bi bi-x-circle me-1" /> Clear Filters
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── SPLIT SCREEN BODY ── */}
      <div className="d-flex flex-grow-1 overflow-hidden">

        {/* ── LEFT: Scrollable listings ── */}
        <div
          className={`h-100 overflow-y-auto custom-scrollbar ${mapView ? 'd-none d-lg-block' : 'd-block'}`}
          style={{ width: '100%', maxWidth: 700, flexShrink: 0, background: 'var(--bg-main)' }}
        >
          <div className="p-3 p-md-4">
            
            {/* Active filters, shown while the filter panel is closed */}
            {!showFilters && chips.length > 0 && (
              <div className="d-flex flex-wrap gap-2 mb-3">
                {chips.map((chip, i) => (
                  <button key={i} type="button" onClick={() => update(chip.clear)} aria-label={`Remove filter ${chip.text}`}
                    className="badge rounded-pill px-3 py-2"
                    style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-sub)', fontSize: '0.82rem', fontWeight: 600 }}>
                    {chip.icon && <i className={`bi ${chip.icon} me-1`} />}{chip.text}<i className="bi bi-x-lg ms-2" style={{ fontSize: '0.65rem' }} />
                  </button>
                ))}
              </div>
            )}

            {/* Result count + city heading */}
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <h4 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--text-main)', fontSize: '1.8rem', margin: '0 0 0.25rem' }}>
                  {filters.city ? `Rentals in ${filters.city}` : filters.bounds ? 'Rentals in this area' : 'Explore Rentals'}
                </h4>
                <p style={{ color: 'var(--text-muted)', margin: 0, fontWeight: 500, fontSize: '0.92rem' }}>
                  {loading ? 'Searching...' : error ? '' : `${totalElements || properties.length} propert${(totalElements || properties.length) !== 1 ? 'ies' : 'y'} found`}
                </p>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="alert mb-4 d-flex align-items-center gap-3"
                style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 'var(--radius-lg)', color: 'var(--danger)' }}>
                <i className="bi bi-exclamation-triangle-fill fs-5" />
                <div>
                  <strong className="d-block mb-1">Search failed</strong>
                  <span style={{ fontSize: '0.9rem' }}>{error}</span>
                  <button className="btn btn-sm d-block mt-2"
                    onClick={retry}
                    style={{ color: 'var(--danger)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-pill)', padding: '0.2rem 1rem' }}>
                    Retry
                  </button>
                </div>
              </div>
            )}

            {/* Skeletons */}
            {loading ? (
              <div className="row g-4">
                {[...Array(6)].map((_, i) => (
                  <div className="col-12 col-sm-6" key={i}><PropertyCardSkeleton /></div>
                ))}
              </div>

              /* Empty state */
            ) : !error && properties.length === 0 ? (
              <div className="text-center py-5 mt-4">
                <div className="mx-auto mb-4 d-flex align-items-center justify-content-center rounded-circle"
                  style={{ width: 80, height: 80, background: 'var(--primary-light)', color: 'var(--primary)', fontSize: '2.5rem' }}>
                  <i className={`bi ${filters.collegeId ? 'bi-mortarboard' : 'bi-search'}`} />
                </div>
                {filters.collegeId ? (
                  <>
                    <h4 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)' }}>
                      No rentals within {filters.maxDistanceKm} km
                    </h4>
                    <p className="text-muted mb-4" style={{ fontSize: '1.05rem', maxWidth: 420, margin: '0 auto 1.5rem' }}>
                      There are no listings near{' '}
                      <strong>{colleges.find(c => String(c.id) === String(filters.collegeId))?.name || 'this college'}</strong>{' '}
                      in the selected radius. Try increasing the distance or choosing another area.
                    </p>
                  </>
                ) : (
                  <>
                    <h4 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)' }}>No matches found</h4>
                    <p className="text-muted mb-4" style={{ fontSize: '1.1rem' }}>We couldn't find any properties matching your current filters.</p>
                  </>
                )}
                <button className="btn-rh btn-rh-outline rounded-pill px-4" onClick={clearFilters}>
                  Clear all filters
                </button>
              </div>

              /* Property grid */
            ) : !error ? (
              <>
                <div className="row g-4">
                  {properties.map((p) => (
                    <MemoizedPropertyCardWrapper
                      key={p.id}
                      property={p}
                      isHovered={hoveredId === p.id}
                      onHover={handleHover}
                      cardRefCallback={(el) => { cardRefs.current[p.id] = el }}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="d-flex justify-content-center mt-5 pb-3">
                    <nav>
                      <ul className="pagination gap-2 mb-0">
                        <li className={`page-item ${page === 0 ? 'disabled' : ''}`}>
                          <button className="page-link rounded-circle border d-flex align-items-center justify-content-center"
                            style={{ width: 44, height: 44, color: 'var(--text-main)' }} onClick={() => fetchProperties(page - 1, filters)}>
                            <i className="bi bi-chevron-left" />
                          </button>
                        </li>
                        {paginationPages(page, totalPages).map(i => (
                          <li key={i} className={`page-item ${page === i ? 'active' : ''}`}>
                            <button
                              className={`page-link rounded-circle border d-flex align-items-center justify-content-center ${page === i ? 'bg-primary text-white border-primary' : 'text-dark hover-bg-light'}`}
                              style={{ width: 44, height: 44, fontWeight: 700 }}
                              onClick={() => fetchProperties(i, filters)}
                            >
                              {i + 1}
                            </button>
                          </li>
                        ))}
                        <li className={`page-item ${page === totalPages - 1 ? 'disabled' : ''}`}>
                          <button className="page-link rounded-circle border d-flex align-items-center justify-content-center"
                            style={{ width: 44, height: 44, color: 'var(--text-main)' }} onClick={() => fetchProperties(page + 1, filters)}>
                            <i className="bi bi-chevron-right" />
                          </button>
                        </li>
                      </ul>
                    </nav>
                  </div>
                )}
              </>
            ) : null}
          </div>
        </div>

        {/* ── RIGHT: Sticky Map ── */}
        <div
          className={`flex-grow-1 position-relative ${mapView ? 'd-block' : 'd-none d-lg-block'}`}
          style={{ minWidth: 0 }}
        >
          <MapContainer
            center={mapCenter}
            zoom={filters.city ? 14 : 12}
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
          >
            <TileLayer {...MAP_TILES} />

            {/* Fly to city when filter changes */}
            <MapSync city={filters.city} colleges={colleges} collegeId={filters.collegeId} bounds={filters.bounds}
              onView={setMapBounds} onUserMove={handleMapMoved} />

            {/* Render Memoized Markers */}
            {mapped.map(p => (
              <MemoizedMarker
                key={p.id}
                property={p}
                isHovered={hoveredId === p.id}
                onHover={handleHover}
                onClick={scrollToCard}
                onNavigate={navigate}
              />
            ))}

            {/* Render College Markers */}
            {colleges.filter(c => c.latitude && c.longitude).map(c => (
              <Marker
                key={`college-${c.id}`}
                position={[c.latitude, c.longitude]}
                icon={makeCollegeIcon(c.name, String(filters.collegeId) === String(c.id))}
              >
                <Popup>
                  <div
                    style={{ padding: '8px 12px', textAlign: 'center', minWidth: 180 }}
                    onMouseDown={e => L.DomEvent.stopPropagation(e)}
                    onClick={e => L.DomEvent.stopPropagation(e)}
                    onDoubleClick={e => L.DomEvent.stopPropagation(e)}
                  >
                    <div style={{ fontWeight: 800, fontFamily: 'Outfit', color: 'var(--primary)', fontSize: '0.95rem', marginBottom: '4px' }}>
                      <i className="bi bi-mortarboard-fill me-1" />
                      {c.name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '8px' }}>{c.city}</div>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary w-100 rounded-pill px-3 fw-bold"
                      style={{ fontSize: '0.78rem' }}
                      onMouseDown={e => {
                        L.DomEvent.stopPropagation(e)
                        e.preventDefault()
                      }}
                      onClick={e => {
                        L.DomEvent.stopPropagation(e)
                        e.preventDefault()
                        applyCollegeFilter(c.id)
                      }}
                    >
                      Find Rentals Nearby
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          {/* ── Map overlay: count and "search this area" ── */}
          <div className="position-absolute d-flex align-items-center gap-2" style={{ top: 20, left: 20, zIndex: 1000 }}>
            <div className="px-3 py-2 rounded-pill shadow-sm fw-bold"
              style={{ background: 'var(--bg-surface)', fontSize: '0.85rem', color: 'var(--text-main)', border: '1px solid var(--border-light)' }}>
              {loading ? 'Searching...' : visibleCount === mapped.length ? `${visibleCount} on map` : `${visibleCount} of ${mapped.length} on map`}
            </div>
            {mapMoved && mapBounds && (
              <button type="button" id="search-this-area" onClick={searchThisArea}
                className="btn btn-dark rounded-pill px-3 py-2 shadow fw-bold" style={{ fontSize: '0.85rem' }}>
                <i className="bi bi-search me-2" />Search this area
              </button>
            )}
          </div>

          {/* ── Map overlay: no-coords notice ── */}
          {!loading && properties.length > 0 && mapped.length === 0 && (
            <div className="position-absolute top-50 start-50 translate-middle" style={{ zIndex: 1000 }}>
              <div className="px-4 py-3 rounded-xl shadow-lg text-center"
                style={{ background: 'var(--bg-surface)', backdropFilter: 'blur(10px)', border: '1px solid var(--border-light)', minWidth: 260 }}>
                <i className="bi bi-geo-alt text-muted d-block mb-2" style={{ fontSize: '2rem' }} />
                <div className="fw-bolder text-main" style={{ fontFamily: 'Outfit', fontSize: '1.2rem' }}>No Coordinates Found</div>
                <div className="text-muted small mt-1">These properties are missing map data</div>
              </div>
            </div>
          )}

          {/* ── Mobile: Switch to list view button ── */}
          <div className="position-absolute bottom-0 start-50 translate-middle-x d-lg-none mb-4" style={{ zIndex: 1000 }}>
            <button
              onClick={() => setMapView(false)}
              className="btn btn-dark rounded-pill px-4 py-3 shadow-lg d-flex align-items-center gap-2"
              style={{ background: 'var(--secondary)', border: 'none', fontWeight: 600, fontSize: '0.95rem' }}
            >
              <i className="bi bi-list-ul" />
              Show {totalElements || properties.length} listings
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
