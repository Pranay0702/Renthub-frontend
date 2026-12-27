import { useEffect, useRef, useState } from 'react'

const GEOCODER = 'https://nominatim.openstreetmap.org'

/** The map service says "Kathmandu Metropolitan City"; listings and search use "Kathmandu". */
const cityName = (addr, cities, fallback) => {
  const found = addr.city || addr.town || addr.village
  return cities.find(c => found?.toLowerCase().includes(c.toLowerCase())) || found || fallback
}

/** Suggests addresses while typing and looks up the address of a clicked spot, using OpenStreetMap. */
export function useAddressSearch({ cities, onAddress, onLocation }) {
  const [suggestions, setSuggestions] = useState([])
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)
  const searchTimer = useRef(null)

  useEffect(() => {
    const closeOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', closeOutside)
    return () => {
      document.removeEventListener('mousedown', closeOutside)
      clearTimeout(searchTimer.current)
    }
  }, [])

  const fill = (name, addr) => onAddress(prev => ({
    ...prev,
    address: name || addr.road || addr.suburb || prev.address,
    city: cityName(addr, cities, prev.city),
    district: addr.suburb || addr.neighbourhood || addr.county || addr.state_district || prev.district,
  }))

  const search = (query) => {
    clearTimeout(searchTimer.current)
    if (query.trim().length < 4) {
      setSuggestions([])
      return
    }
    // Wait until typing pauses: the free map service allows one request per second
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${GEOCODER}/search?format=json&accept-language=en&countrycodes=np&addressdetails=1&limit=5&q=${encodeURIComponent(query)}`)
        const found = await res.json()
        if (searchTimer.current !== timer) return // a newer search has started
        setSuggestions(found)
        setOpen(true)
      } catch { /* suggestions are optional; the address can still be typed by hand */ }
    }, 1000)
    searchTimer.current = timer
  }

  const select = (suggestion) => {
    onLocation({ lat: parseFloat(suggestion.lat), lng: parseFloat(suggestion.lon) })
    fill(suggestion.name || suggestion.display_name.split(',')[0], suggestion.address || {})
    setSuggestions([])
    setOpen(false)
  }

  const pickOnMap = async ({ lat, lng }) => {
    onLocation({ lat, lng })
    try {
      const res = await fetch(`${GEOCODER}/reverse?format=json&accept-language=en&lat=${lat}&lon=${lng}&addressdetails=1`)
      const data = await res.json()
      if (data?.address) fill(data.name, data.address)
    } catch { /* the pin is set; the address can still be typed by hand */ }
  }

  return { boxRef, suggestions: open ? suggestions : [], reopen: () => setOpen(true), search, select, pickOnMap }
}
