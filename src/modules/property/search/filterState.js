import { FURNISHING } from '@/shared/utils/constants'
import { rupees, titleCase } from '@/shared/utils/format'

export const EMPTY_FILTERS = {
  city: '', type: '', minPrice: '', maxPrice: '', keyword: '', sort: 'newest',
  collegeId: '', maxDistanceKm: '25', amenityIds: [], gender: '',
  minBedrooms: '', minBathrooms: '', furnishing: '',
  bounds: '', // map area as "south,west,north,east"
}

/** "south,west,north,east" as numbers, or null when the text is not a valid area. */
export function parseBounds(text) {
  const sides = (text || '').split(',').map(Number)
  return text && sides.length === 4 && sides.every(Number.isFinite) ? sides : null
}

export function parseFiltersFromSearch(search) {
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
export function toSearch(filters, page = 0) {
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

export const toRequest = (f, page) => ({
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

/** Filters in the form the server stores: only the ones in use, without paging or sorting. */
export const toSavedFilters = (filters) => {
  const { page: _page, size: _size, sort: _sort, amenityIds: _ids, ...used } = toRequest(filters, 0)
  return { ...used, ...(filters.amenityIds.length && { amenityIds: filters.amenityIds }) }
}

/** The way back: stored filters as the search page uses them. */
export const fromSavedFilters = ({ south, west, north, east, ...saved }) => ({
  ...EMPTY_FILTERS,
  ...Object.fromEntries(Object.entries(saved).map(([key, value]) => [key, Array.isArray(value) ? value : String(value)])),
  bounds: south == null ? '' : [south, west, north, east].join(','),
})

export const countFilters = (filters) => [filters.city, filters.type, filters.minPrice || filters.maxPrice, filters.keyword, filters.collegeId,
  filters.gender, filters.minBedrooms, filters.minBathrooms, filters.furnishing, filters.bounds].filter(Boolean).length + filters.amenityIds.length

/** One removable chip per filter in use. `clear` holds the values that switch it off. */
export function filterChips(filters, colleges, amenityList) {
  return [
    filters.keyword && { text: `"${filters.keyword}"`, icon: 'bi-search', clear: { keyword: '' } },
    filters.city && { text: filters.city, icon: 'bi-geo-alt', clear: { city: '' } },
    filters.bounds && { text: 'Map area', icon: 'bi-map', clear: { bounds: '' } },
    filters.type && { text: titleCase(filters.type), clear: { type: '' } },
    filters.collegeId && {
      text: colleges.find(c => String(c.id) === String(filters.collegeId))?.name || 'Near college',
      icon: 'bi-mortarboard', clear: { collegeId: '' },
    },
    (filters.minPrice || filters.maxPrice) && {
      text: !filters.maxPrice ? `From ${rupees(filters.minPrice)}` : !filters.minPrice ? `Up to ${rupees(filters.maxPrice)}` : `${rupees(filters.minPrice)} to ${rupees(filters.maxPrice)}`,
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
}
