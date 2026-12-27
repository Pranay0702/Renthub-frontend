import { useEffect, useState } from 'react'
import { getCities } from '@/services/propertyService'

let request = null

/** Cities that have a college or an open listing: [{ name, latitude, longitude }]. Loaded once per visit. */
export function useCities() {
  const [cities, setCities] = useState([])
  useEffect(() => {
    let current = true
    request ??= getCities().catch(() => { request = null; return [] })
    request.then(list => { if (current) setCities(list) })
    return () => { current = false }
  }, [])
  return cities
}
