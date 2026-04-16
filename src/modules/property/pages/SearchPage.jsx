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

const CITIES = ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Pokhara', 'Chitwan', 'Biratnagar']
const TYPES = ['ROOM', 'FLAT', 'APARTMENT', 'HOSTEL']

// City center coordinates for map initial view
const CITY_COORDS = {
  Kathmandu: [27.7172, 85.3240],
  Lalitpur: [27.6644, 85.3188],
  Bhaktapur: [27.6710, 85.4298],
  Pokhara: [28.2096, 83.9856],
  Chitwan: [27.5291, 84.3542],
  Biratnagar: [26.4525, 87.2718],
  default: [27.7172, 85.3240],
}

// Custom price marker icon using CSS for hover
function makePriceIcon(price, isHovered) {
  const label = price >= 100000
    ? `${(price / 100000).toFixed(1)}L`
    : price >= 1000
      ? `${Math.round(price / 1000)}k`
      : `${price}`

  return L.divIcon({
    className: 'custom-leaflet-marker',
    iconSize: null,
    iconAnchor: [35, 42],
    popupAnchor: [0, -42],
    html: `
      <div class="price-marker-bubble ${isHovered ? 'is-hovered' : ''}">
        Rs.${label}
        <div class="price-marker-tail"></div>
      </div>`,
  })
}

// Moves the map center when the city filter changes
function MapController({ city }) {
  const map = useMap()
  useEffect(() => {
    const coords = CITY_COORDS[city] || CITY_COORDS.default
    map.flyTo(coords, city ? 14 : 12, { duration: 1.2 })
  }, [city, map])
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
              src={property.images?.[0]?.imageUrl || 'https://placehold.co/220x120?text=No+Image'}
              style={{ width: '100%', height: 120, objectFit: 'cover' }}
              loading="lazy"
              alt={property.title}
              onError={e => { e.target.src = 'https://placehold.co/220x120?text=No+Image' }}
            />
            <div style={{ position: 'absolute', bottom: 8, left: 8, background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(4px)', color: 'white', padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
              {property.type}
            </div>
          </div>
          <div style={{ padding: '12px 16px' }}>
            <div style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 16, marginBottom: 4, fontFamily: 'Outfit' }}>
              Rs. {Number(property.pricePerMonth).toLocaleString()}
              <span style={{ fontWeight: 500, color: '#64748b', fontSize: 12 }}>/mo</span>
            </div>
            <div style={{ fontWeight: 600, fontSize: 14, color: '#0f172a', marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {property.title}
            </div>
            <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4 }}>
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

  const [filters, setFilters] = useState({
    city: '', type: '', minPrice: '', maxPrice: '', keyword: '', sort: 'newest',
  })

  // read ?keyword= from homepage hero search
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const kw = params.get('keyword')
    if (kw) setFilters(f => ({ ...f, keyword: kw }))
  }, [location.search])

  const fetchProperties = useCallback(async (p = 0, f = filters) => {
    setLoading(true)
    setError(null)
    try {
      const params = { page: p, size: 20 }
      if (f.city) params.city = f.city
      if (f.type) params.type = f.type
      if (f.minPrice) params.minPrice = f.minPrice
      if (f.maxPrice) params.maxPrice = f.maxPrice
      if (f.keyword) params.keyword = f.keyword
      if (f.sort === 'price_asc') params.sort = 'pricePerMonth,asc'
      if (f.sort === 'price_desc') params.sort = 'pricePerMonth,desc'

      const res = await api.get('/properties', { params })
      let data = res.data.data || res.data;
      let fetchedProps = data.content || (Array.isArray(data) ? data : []);
      
      if (f.sort === 'price_asc') fetchedProps.sort((a,b) => a.pricePerMonth - b.pricePerMonth);
      if (f.sort === 'price_desc') fetchedProps.sort((a,b) => b.pricePerMonth - a.pricePerMonth);
      if (f.sort === 'newest') fetchedProps.sort((a,b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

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

  useEffect(() => { fetchProperties(0, filters) }, [fetchProperties])

  const handleSearch = (e) => { e.preventDefault(); fetchProperties(0, filters) }
  const handleChange = (e) => setFilters(f => ({ ...f, [e.target.name]: e.target.value }))
  const clearFilters = () => {
    const empty = { city: '', type: '', minPrice: '', maxPrice: '', keyword: '', sort: 'newest' }
    setFilters(empty)
    fetchProperties(0, empty)
    setShowFilters(false)
  }

  const mapped = properties.filter(p => p.latitude && p.longitude)
  const hasFilters = filters.city || filters.type || filters.minPrice || filters.maxPrice || filters.keyword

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
        className="bg-white border-bottom"
        style={{ flexShrink: 0, zIndex: 100, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}
      >
        <div className="container-fluid px-3 px-md-4 py-2">
          <form onSubmit={handleSearch}>
            <div className="d-flex align-items-center gap-2 flex-wrap">

              {/* Keyword */}
              <div className="position-relative flex-grow-1" style={{ minWidth: 160, maxWidth: 320 }}>
                <i className="bi bi-search position-absolute text-muted"
                  style={{ left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: '0.9rem', zIndex: 2 }} />
                <input
                  type="text"
                  className="form-control rounded-pill border-0 bg-light px-5"
                  style={{ fontSize: '0.9rem', height: 44, fontWeight: 500 }}
                  placeholder="Address, neighborhood, zip..."
                  name="keyword" value={filters.keyword} onChange={handleChange}
                />
              </div>

              {/* City */}
              <select
                className="form-select rounded-pill border-0 bg-light"
                style={{ width: 'auto', minWidth: 140, fontSize: '0.9rem', height: 44, fontWeight: 500 }}
                name="city" value={filters.city} onChange={e => { handleChange(e); fetchProperties(0, { ...filters, city: e.target.value }) }}
              >
                <option value="">Any City</option>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              {/* Type */}
              <select
                className="form-select rounded-pill border-0 bg-light"
                style={{ width: 'auto', minWidth: 140, fontSize: '0.9rem', height: 44, fontWeight: 500 }}
                name="type" value={filters.type} onChange={e => { handleChange(e); fetchProperties(0, { ...filters, type: e.target.value }) }}
              >
                <option value="">Any Type</option>
                {TYPES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
              </select>

              {/* More Filters toggle */}
              <button
                type="button"
                onClick={() => setShowFilters(s => !s)}
                className={`btn rounded-pill d-flex align-items-center gap-2 ${showFilters || hasFilters ? 'btn-primary' : 'btn-light border text-dark px-4'}`}
                style={{ height: 44, fontSize: '0.9rem', fontWeight: 600, whiteSpace: 'nowrap' }}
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
                className="form-select rounded-pill border-0 bg-light d-none d-md-block ms-auto"
                style={{ width: 'auto', minWidth: 160, fontSize: '0.9rem', height: 44, fontWeight: 500 }}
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
                className="btn btn-outline-secondary border-0 bg-light rounded-pill d-lg-none ms-auto"
                style={{ height: 44, fontSize: '0.9rem', fontWeight: 600, padding: '0 1rem' }}
              >
                <i className={`bi bi-${mapView ? 'list-ul' : 'map-fill'} me-2`} />
                {mapView ? 'List' : 'Map'}
              </button>
            </div>
          </form>

          {/* ── Expanded Filters Panel ── */}
          {showFilters && (
            <div className="border-top mt-3 pt-3 pb-2 animate-fade-up" style={{ animationDuration: '0.2s' }}>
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
                        className={`btn btn-sm rounded-pill fw-bold ${filters.type === t ? 'btn-primary' : 'btn-light border-0 bg-light'}`}
                        style={{ fontSize: '0.85rem', padding: '0.4rem 1rem' }}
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
                      type="number" className="form-control bg-light border-0" min="0" placeholder="Min"
                      name="minPrice" value={filters.minPrice} onChange={handleChange}
                      style={{ width: 110, fontSize: '0.9rem', height: 40 }}
                    />
                    <span className="text-muted fw-bold">–</span>
                    <input
                      type="number" className="form-control bg-light border-0" min="0" placeholder="Max"
                      name="maxPrice" value={filters.maxPrice} onChange={handleChange}
                      style={{ width: 110, fontSize: '0.9rem', height: 40 }}
                    />
                  </div>
                </div>

                {/* Preset price ranges */}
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
                        className={`btn btn-sm rounded-pill fw-bold ${filters.minPrice === r.min && filters.maxPrice === r.max ? 'btn-primary' : 'btn-light border-0 bg-light'}`}
                        style={{ fontSize: '0.85rem', padding: '0.4rem 1rem' }}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Clear all */}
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
                 {filters.city && <span className="badge rounded-pill bg-white border text-secondary px-3 py-2"><i className="bi bi-geo-alt me-1"/>{filters.city}</span>}
                 {filters.type && <span className="badge rounded-pill bg-white border text-secondary px-3 py-2">{filters.type}</span>}
                 {(filters.minPrice || filters.maxPrice) && <span className="badge rounded-pill bg-white border text-secondary px-3 py-2">Rs.{filters.minPrice || '0'} – {filters.maxPrice || '∞'}</span>}
              </div>
            )}

            {/* Result count + city heading */}
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <h4 className="fw-bolder text-dark mb-0" style={{ fontFamily: 'Outfit', fontSize: '1.8rem' }}>
                  {filters.city ? `Rentals in ${filters.city}` : 'Explore Rentals'}
                </h4>
                <p className="text-muted mb-0 mt-1 fw-medium">
                  {loading ? 'Searching...' : error ? '' : `${totalElements || properties.length} propert${(totalElements || properties.length) !== 1 ? 'ies' : 'y'} mapped`}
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
                  <i className="bi bi-search" />
                </div>
                <h4 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)' }}>No matches found</h4>
                <p className="text-muted mb-4" style={{ fontSize: '1.1rem' }}>We couldn't find any properties matching your current filters.</p>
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
                        {[...Array(Math.min(totalPages, 7))].map((_, i) => (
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
            {/* Sleek CARTO Voyager Basemap instead of standard light for more premium feel */}
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
            />

            {/* Fly to city when filter changes */}
            <MapController city={filters.city} />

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
          </MapContainer>

          {/* ── Map overlay: count badge ── */}
          <div className="position-absolute" style={{ top: 20, left: 20, zIndex: 1000 }}>
            <div className="px-3 py-2 rounded-lg shadow-sm fw-bold d-flex align-items-center gap-2"
              style={{ background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(8px)', fontSize: '0.85rem', color: 'var(--secondary)', border: '1px solid var(--border-light)' }}>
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
                style={{ background: 'rgba(255,255,255,0.98)', backdropFilter: 'blur(10px)', border: '1px solid var(--border-light)', minWidth: 260 }}>
                <i className="bi bi-geo-alt text-muted d-block mb-2" style={{ fontSize: '2rem' }} />
                <div className="fw-bolder text-dark" style={{ fontFamily: 'Outfit', fontSize: '1.2rem' }}>No Coordinates Found</div>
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
