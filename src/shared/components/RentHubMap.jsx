import React from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const LIGHT_TILE = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'

const defaultPin = L.icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
})

function MapClickHandler({ onLocationSelect }) {
  useMapEvents({
    click(e) {
      onLocationSelect?.({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

function MapRecenter({ center, zoom }) {
  const map = useMap()
  React.useEffect(() => {
    if (center?.[0] && center?.[1]) {
      map.flyTo(center, zoom ?? map.getZoom(), { duration: 0.8 })
    }
  }, [center, zoom, map])
  return null
}

/**
 * Unified RentHub map — light CARTO tiles (matches Browse page).
 * @param interactive — click map to pick location (add/edit property)
 */
export default function RentHubMap({
  center = [27.7172, 85.3240],
  zoom = 14,
  height = 400,
  markerPosition = null,
  interactive = false,
  onLocationSelect,
  scrollWheelZoom = false,
  className = '',
}) {
  const pos = markerPosition || center

  return (
    <div
      className={`rounded-4 overflow-hidden position-relative shadow-sm ${className}`}
      style={{ height, border: '1px solid var(--border-light)' }}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%', zIndex: 0 }}
        scrollWheelZoom={scrollWheelZoom}
        attributionControl={false}
      >
        <TileLayer url={LIGHT_TILE} attribution='&copy; CARTO' />
        {interactive && onLocationSelect && <MapClickHandler onLocationSelect={onLocationSelect} />}
        <MapRecenter center={pos} zoom={zoom} />
        {pos?.[0] != null && pos?.[1] != null && (
          <Marker position={pos} icon={defaultPin} />
        )}
      </MapContainer>
    </div>
  )
}
