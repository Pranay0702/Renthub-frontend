import React, { memo, useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet'
import { smallImage } from '@/api/axios'
import { DEFAULT_CENTER, MAP_TILES } from '@/shared/utils/constants'
import { rupees } from '@/shared/utils/format'
import { parseBounds } from './filterState'

const getPropertyType = (property) =>
  (property?.propertyType || 'FLAT').toUpperCase()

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
function MapSync({ city, cities, colleges, collegeId, bounds, onView, onUserMove }) {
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
      const place = cities.find(c => c.name === city)
      map.flyTo(place ? [place.latitude, place.longitude] : DEFAULT_CENTER, place ? 13 : 12, { duration: 1.2 })
    }
  }, [city, cities, collegeId, colleges, bounds, map])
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
              {...smallImage((property.images?.find(i => i.cover) || property.images?.[0])?.imageUrl)}
              style={{ width: '100%', height: 120, objectFit: 'cover' }}
              loading="lazy"
              alt={property.title}
            />
            <div style={{ position: 'absolute', bottom: 8, left: 8, background: 'rgba(9,9,11,0.85)', backdropFilter: 'blur(4px)', color: 'white', padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
              {getPropertyType(property)}
            </div>
          </div>
          <div style={{ padding: '12px 16px' }}>
            <div style={{ fontWeight: 700, color: 'var(--primary)', fontSize: 16, marginBottom: 4, fontFamily: 'Outfit' }}>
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

/** The map beside the results: a price for each home, the colleges, and "Search this area". */
export default function SearchMap({ properties, cities, colleges, filters, loading, hoveredId, onHover, onSelect, onNavigate, onCollege, onSearchArea }) {
  const [mapBounds, setMapBounds] = useState(null)
  // Remembers which search the map was moved away from, so a new place hides the button again
  const [movedFrom, setMovedFrom] = useState(null)
  const place = `${filters.city}|${filters.collegeId}|${filters.bounds}`
  const mapped = properties.filter(p => p.latitude != null && p.longitude != null)
  const visibleCount = mapBounds ? mapped.filter(p => mapBounds.contains([p.latitude, p.longitude])).length : mapped.length

  return (
    <>
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={filters.city ? 14 : 12}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
      >
        <TileLayer {...MAP_TILES} />

        {/* Fly to city when filter changes */}
        <MapSync city={filters.city} cities={cities} colleges={colleges} collegeId={filters.collegeId} bounds={filters.bounds}
          onView={setMapBounds} onUserMove={() => setMovedFrom(place)} />

        {/* Render Memoized Markers */}
        {mapped.map(p => (
          <MemoizedMarker
            key={p.id}
            property={p}
            isHovered={hoveredId === p.id}
            onHover={onHover}
            onClick={onSelect}
            onNavigate={onNavigate}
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
                <div style={{ fontWeight: 700, fontFamily: 'Outfit', color: 'var(--primary)', fontSize: '0.95rem', marginBottom: '4px' }}>
                  <i className="bi bi-mortarboard-fill me-1" />
                  {c.name}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '8px' }}>{c.city}</div>
                <button
                  type="button"
                  className="btn btn-sm btn-primary w-100 px-3 fw-bold"
                  style={{ fontSize: '0.84rem' }}
                  onMouseDown={e => {
                    L.DomEvent.stopPropagation(e)
                    e.preventDefault()
                  }}
                  onClick={e => {
                    L.DomEvent.stopPropagation(e)
                    e.preventDefault()
                    onCollege(c.id)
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
        <div className="px-3 py-2 rounded-pill fw-bold"
          style={{ background: 'var(--bg-surface)', fontSize: '0.85rem', color: 'var(--text-main)', border: '1px solid var(--border-light)' }}>
          {loading ? 'Searching...' : visibleCount === mapped.length ? `${visibleCount} on map` : `${visibleCount} of ${mapped.length} on map`}
        </div>
        {movedFrom === place && mapBounds && (
          <button type="button" id="search-this-area" onClick={() => onSearchArea(boundsText(mapBounds))}
            className="btn btn-dark px-3 py-2 fw-bold" style={{ fontSize: '0.85rem' }}>
            <i className="bi bi-search me-2" />Search this area
          </button>
        )}
      </div>

      {/* ── Map overlay: no-coords notice ── */}
      {!loading && properties.length > 0 && mapped.length === 0 && (
        <div className="position-absolute top-50 start-50 translate-middle" style={{ zIndex: 1000 }}>
          <div className="px-4 py-3 rounded-xl text-center"
            style={{ background: 'var(--bg-surface)', backdropFilter: 'blur(10px)', border: '1px solid var(--border-light)', minWidth: 260 }}>
            <i className="bi bi-geo-alt text-muted d-block mb-2" style={{ fontSize: '2rem' }} />
            <div className="fw-bold text-main" style={{ fontFamily: 'Outfit', fontSize: '1.2rem' }}>No Coordinates Found</div>
            <div className="text-muted small mt-1">These properties are missing map data</div>
          </div>
        </div>
      )}
    </>
  )
}
