import React from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MAP_TILES } from '@/shared/utils/constants'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

const defaultPin = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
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
  const [lat, lng] = center || []
  // Compare the numbers: the array is new on every render and would restart the animation each time
  React.useEffect(() => {
    if (lat != null && lng != null) map.flyTo([lat, lng], zoom ?? map.getZoom(), { duration: 0.8 })
  }, [lat, lng, zoom, map])
  return null
}

/**
 * Unified RentHub map — same tiles as the Browse page.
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
      >
        <TileLayer {...MAP_TILES} />
        {interactive && onLocationSelect && <MapClickHandler onLocationSelect={onLocationSelect} />}
        <MapRecenter center={pos} zoom={zoom} />
        {pos?.[0] != null && pos?.[1] != null && (
          <Marker position={pos} icon={defaultPin} />
        )}
      </MapContainer>
    </div>
  )
}
