import React, { useState, useEffect, useCallback, useRef, memo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import api from '@/api/axios'
import PropertyCard from '@/modules/property/components/PropertyCard'
import PropertyCardSkeleton from '@/shared/components/PropertyCardSkeleton'

import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

// Fix default Leaflet marker icon
L.Marker.prototype.options.icon = L.icon({ iconUrl: icon, shadowUrl: iconShadow })

const CITIES = ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Pokhara', 'Chitwan', 'Biratnagar', 'Itahari']
const TYPES = ['ROOM', 'FLAT', 'APARTMENT', 'HOSTEL']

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
    maxDistanceKm: params.get('maxDistanceKm') || '25',
    gender: params.get('gender') || '',
    sort: params.get('sort') || 'newest',
    amenityIds: amenityParam ? amenityParam.split(',').filter(Boolean) : [],
  }
}

function paginationPages(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i)
  const start = Math.max(0, Math.min(current - 3, total - 7))
  return Array.from({ length: 7 }, (_, i) => start + i)
}

const TYPE_CONFIG = {
  HOSTEL:    { icon: 'bi-building-fill',    color: '#a855f7', pinClass: 'pin-hostel' },
  APARTMENT: { icon: 'bi-buildings-fill',   color: '#3b82f6', pinClass: 'pin-apartment' },
  FLAT:      { icon: 'bi-house-door-fill',  color: '#6366f1', pinClass: 'pin-flat' },
  ROOM:      { icon: 'bi-door-closed-fill', color: '#ec4899', pinClass: 'pin-room' },
}

const getPropertyType = (property) =>
  (property?.propertyType || property?.type || 'FLAT').toUpperCase()

function makeTypeIcon(propertyType, isHovered) {
  const type = (propertyType || 'FLAT').toUpperCase()
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.FLAT

  return L.divIcon({
    className: 'custom-leaflet-marker',
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -44],
    html: `
      <div class="map-type-pin ${config.pinClass} ${isHovered ? 'is-hovered' : ''}">
        <div class="map-type-pin-head">
          <i class="bi ${config.icon}"></i>
        </div>
        <div class="map-type-pin-tail"></div>
      </div>`,
  })
}

function makeCollegeIcon(name, isSelected) {
  return L.divIcon({
    className: 'custom-college-marker',
    iconSize: null,
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
    html: `
      <div class="college-marker-bubble ${isSelected ? 'is-selected' : ''}">
        <i class="bi bi-mortarboard-fill"></i>
        <span class="college-marker-tooltip">${name}</span>
      </div>`,
  })
}

// Moves the map center when city or college filter changes
function MapController({ city, colleges, collegeId }) {
  const map = useMap()
  useEffect(() => {
    const college = colleges.find(c => String(c.id) === String(collegeId))
    if (college?.latitude && college?.longitude) {
      map.flyTo([college.latitude, college.longitude], 14, { duration: 1.2 })
      return
    }
    const coords = CITY_COORDS[city] || CITY_COORDS.default
    map.flyTo(coords, city ? 14 : 12, { duration: 1.2 })
  }, [city, collegeId, colleges, map])
  return null
}

// ── Shared Memoized Components to Prevent Re-Renders ─────────

const MemoizedMarker = memo(({ property, isHovered, onHover, onClick, onNavigate }) => {
  return (
    <Marker
      position={[property.latitude, property.longitude]}
      icon={makeTypeIcon(getPropertyType(property), isHovered)}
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
              src={property.images?.[0]?.imageUrl || 'https://placehold.co/220x120?text=No+Image'}
              style={{ width: '100%', height: 120, objectFit: 'cover' }}
              loading="lazy"
              alt={property.title}
              onError={e => { e.target.src = 'https://placehold.co/220x120?text=No+Image' }}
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

  useEffect(() => {
    api.get('/colleges').then(res => setColleges(res.data.data || [])).catch(() => {})
    api.get('/amenities').then(res => setAmenityList(res.data.data || [])).catch(() => {})
  }, [])

  const fetchProperties = useCallback(async (p = 0, f) => {
    setLoading(true)
    setError(null)
    try {
      const params = { page: p, size: 20 }
      if (f.city) params.city = f.city
      if (f.type) params.type = f.type
      if (f.minPrice) params.minPrice = f.minPrice
      if (f.maxPrice) params.maxPrice = f.maxPrice
      if (f.keyword) params.keyword = f.keyword
      if (f.collegeId) {
        params.collegeId = f.collegeId
        if (f.maxDistanceKm) params.maxDistanceKm = f.maxDistanceKm
      }
      if (f.amenityIds?.length) params.amenityIds = f.amenityIds.join(',')
      if (f.gender) params.gender = f.gender
      if (f.sort === 'price_asc') params.sort = 'rentAmount,asc'
      else if (f.sort === 'price_desc') params.sort = 'rentAmount,desc'
      else if (f.sort === 'newest') params.sort = 'createdAt,desc'

      const res = await api.get('/properties', { params })
      let data = res.data.data || res.data;
      let fetchedProps = data.content || (Array.isArray(data) ? data : []);

      setProperties([...fetchedProps])
      setTotalPages(data.totalPages || 1)
      setTotalElements(data.totalElements ?? fetchedProps.length)
      setPage(p)
    } catch {
      setError('Could not connect to server. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const parsed = parseFiltersFromSearch(location.search)
    setFilters(parsed)
    fetchProperties(0, parsed)
  }, [location.search, fetchProperties])

  const applyCollegeFilter = useCallback((collegeId) => {
    const id = String(collegeId)
    setFilters(prev => {
      const next = { ...prev, collegeId: id }
      fetchProperties(0, next)
      return next
    })
  }, [fetchProperties])

  const handleSearch = (e) => { e.preventDefault(); fetchProperties(0, filters) }
  const handleChange = (e) => {
    const { name, value } = e.target
    setFilters(f => {
      const next = { ...f, [name]: value }
      if (name === 'collegeId') fetchProperties(0, next)
      return next
    })
  }
  const toggleAmenity = (id) => {
    setFilters(f => {
      const ids = f.amenityIds.includes(id) ? f.amenityIds.filter(x => x !== id) : [...f.amenityIds, id]
      return { ...f, amenityIds: ids }
    })
  }

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS)
    fetchProperties(0, EMPTY_FILTERS)
    setShowFilters(false)
    if (location.search) navigate('/search', { replace: true })
  }

  const mapped = properties.filter(p => p.latitude && p.longitude)
  const hasFilters = filters.city || filters.type || filters.minPrice || filters.maxPrice || filters.keyword
    || filters.collegeId || filters.amenityIds?.length || filters.gender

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
                  placeholder="Address, neighborhood, zip..."
                  name="keyword" value={filters.keyword} onChange={handleChange}
                />
              </div>

              {/* City */}
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: 140, fontSize: '0.9rem', height: 44, fontWeight: 500, borderRadius: 'var(--r-pill)' }}
                name="city" value={filters.city} onChange={e => { handleChange(e); fetchProperties(0, { ...filters, city: e.target.value }) }}
              >
                <option value="">Any City</option>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              {/* Type */}
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: 140, fontSize: '0.9rem', height: 44, fontWeight: 500, borderRadius: 'var(--r-pill)' }}
                name="type" value={filters.type} onChange={e => { handleChange(e); fetchProperties(0, { ...filters, type: e.target.value }) }}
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
                    {[filters.city, filters.type, filters.minPrice || filters.maxPrice, filters.keyword].filter(Boolean).length}
                  </span>
                )}
              </button>

              {/* Search */}
              <button type="submit" className="btn-rh btn-rh-primary rounded-pill px-4 ms-1 shadow-sm" style={{ height: 44, fontSize: '0.9rem' }}>
                Search
              </button>

              {/* Sort */}
              <select
                className="form-select rounded-pill d-none d-md-block ms-auto"
                style={{ width: 'auto', minWidth: 160, fontSize: '0.9rem', height: 44, fontWeight: 500, background: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }}
                name="sort" value={filters.sort}
                onChange={e => { const f = { ...filters, sort: e.target.value }; setFilters(f); fetchProperties(0, f) }}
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
                        onClick={() => { const f = { ...filters, type: t }; setFilters(f); fetchProperties(0, f) }}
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

                {/* Preset price ranges */}
                <div>
                  <label className="text-muted fw-bold d-block mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Gender preference</label>
                  <select className="form-select" style={{ maxWidth: 200, height: 40, background: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }}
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
                        onClick={() => { const f = { ...filters, minPrice: r.min, maxPrice: r.max }; setFilters(f); fetchProperties(0, f) }}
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
                    <select className="form-select" style={{ minWidth: 220, height: 40, background: 'var(--bg-elevated)', color: 'var(--text-main)', borderColor: 'var(--border-light)' }}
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
            
            {/* Active search chips (if filters are active but panel closed to still show them context) */}
            {!showFilters && hasFilters && (
              <div className="d-flex flex-wrap gap-2 mb-3">
                 {filters.city && <span className="badge rounded-pill px-3 py-2" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-sub)', fontSize: '0.82rem', fontWeight: 600 }}><i className="bi bi-geo-alt me-1"/>{filters.city}</span>}
                 {filters.type && <span className="badge rounded-pill px-3 py-2" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-sub)', fontSize: '0.82rem', fontWeight: 600 }}>{filters.type}</span>}
                 {filters.collegeId && (
                   <span className="badge rounded-pill px-3 py-2" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-sub)', fontSize: '0.82rem', fontWeight: 600 }}>
                     <i className="bi bi-mortarboard me-1" />
                     {colleges.find(c => String(c.id) === String(filters.collegeId))?.name || 'Near college'}
                   </span>
                 )}
                 {(filters.minPrice || filters.maxPrice) && <span className="badge rounded-pill px-3 py-2" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-sub)', fontSize: '0.82rem', fontWeight: 600 }}>Rs.{filters.minPrice || '0'} – {filters.maxPrice || '∞'}</span>}
              </div>
            )}

            {/* Result count + city heading */}
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <h4 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--text-main)', fontSize: '1.8rem', margin: '0 0 0.25rem' }}>
                  {filters.city ? `Rentals in ${filters.city}` : 'Explore Rentals'}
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
                  <strong className="d-block mb-1">Connection Error</strong>
                  <span style={{ fontSize: '0.9rem' }}>{error}</span>
                  <button className="btn btn-sm d-block mt-2"
                    onClick={() => fetchProperties(0, filters)}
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
                      No rentals within {filters.maxDistanceKm || 25} km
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
                  {properties.map((p, index) => (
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
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
            />

            {/* Fly to city when filter changes */}
            <MapController city={filters.city} colleges={colleges} collegeId={filters.collegeId} />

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

          {/* ── Map overlay: count badge ── */}
          <div className="position-absolute" style={{ top: 20, left: 20, zIndex: 1000 }}>
            <div className="px-3 py-2 rounded-lg shadow-sm fw-bold d-flex align-items-center gap-2"
              style={{ background: 'var(--bg-surface)', backdropFilter: 'blur(8px)', fontSize: '0.85rem', color: 'var(--text-main)', border: '1px solid var(--border-light)' }}>
              <span className="position-relative d-flex h-3 w-3">
                <span className="animate-ping position-absolute h-100 w-100 rounded-circle bg-primary opacity-75"></span>
                <span className="position-relative rounded-circle h-3 w-3 bg-primary"></span>
              </span>
              {loading ? 'Locating...' : `${mapped.length} visible`}
            </div>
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
