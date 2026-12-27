import React from 'react'
import { FURNISHING, PROPERTY_TYPES as TYPES } from '@/shared/utils/constants'
import { countFilters } from './filterState'

/** The bar above the results and the panel with every other filter. */
export default function SearchFilters({ filters, cities, colleges, amenityList, open, onToggleOpen, mapView, onToggleMap, onChange, onUpdate, onSubmit, onClear }) {
  const filterCount = countFilters(filters)
  const hasFilters = filterCount > 0
  const toggleAmenity = (id) => onUpdate({
    amenityIds: filters.amenityIds.includes(id) ? filters.amenityIds.filter(x => x !== id) : [...filters.amenityIds, id],
  })

  return (
    <div
      style={{ flexShrink: 0, zIndex: 100, background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-subtle)' }}
    >
      <div className="container-fluid px-3 px-md-4 py-2">
        <form onSubmit={onSubmit}>
          <div className="d-flex align-items-center gap-2 flex-wrap">

            {/* Keyword */}
            <div className="position-relative flex-grow-1" style={{ minWidth: 160, maxWidth: 320 }}>
              <i className="bi bi-search position-absolute"
                style={{ left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: '0.9rem', zIndex: 2, color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: '2.75rem' }}
                placeholder="City, area or keyword"
                name="keyword" value={filters.keyword} onChange={onChange}
              />
            </div>

            {/* City */}
            <select
              className="form-select form-select-bar"
              style={{ width: 'auto', minWidth: 140 }}
              name="city" value={filters.city} onChange={onChange}
            >
              <option value="">Any city</option>
              {[...new Set([...cities.map(c => c.name), filters.city])].filter(Boolean).map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            {/* Type */}
            <select
              className="form-select form-select-bar"
              style={{ width: 'auto', minWidth: 140 }}
              name="type" value={filters.type} onChange={onChange}
            >
              <option value="">Any type</option>
              {TYPES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
            </select>

            {/* More Filters toggle */}
            <button
              type="button"
              onClick={onToggleOpen}
              aria-expanded={open}
              className={`btn-rh ${hasFilters ? 'btn-rh-primary' : 'btn-rh-outline'}`}
            >
              <i className="bi bi-sliders2" />
              Filters
              {hasFilters && (
                <span className="badge bg-white text-primary rounded-pill ms-1" style={{ fontSize: '0.84rem' }}>
                  {filterCount}
                </span>
              )}
            </button>

            {/* Search */}
            <button type="submit" className="btn-rh btn-rh-primary">
              Search
            </button>

            {/* Sort */}
            <select
              className="form-select form-select-bar d-none d-md-block ms-auto"
              style={{ width: 'auto', minWidth: 160 }}
              name="sort" value={filters.sort}
              onChange={onChange}
            >
              <option value="newest">Newest first</option>
              <option value="price_asc">Lowest rent first</option>
              <option value="price_desc">Highest rent first</option>
            </select>

            {/* Mobile: toggle map/list */}
            <button
              type="button"
              onClick={onToggleMap}
              className="btn-rh btn-rh-outline d-lg-none ms-auto"
            >
              <i className={`bi bi-${mapView ? 'list-ul' : 'map-fill'} me-2`} />
              {mapView ? 'List' : 'Map'}
            </button>
          </div>
        </form>

        {/* ── Expanded Filters Panel ── */}
        {open && (
          <div className="border-top mt-3 pt-3 pb-2 animate-fade-up" style={{ borderColor: 'var(--border-subtle)', animationDuration: '0.2s' }}>
            <div className="d-flex flex-wrap gap-4 align-items-end">

              {/* Type quick-select pills */}
              <div>
                <label className="form-label d-block">Type</label>
                <div className="d-flex gap-2">
                  {['', ...TYPES].map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onUpdate({ type: t })}
                      className="chip" aria-pressed={filters.type === t}
                    >
                      {t === '' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price range */}
              <div>
                <label className="form-label d-block">Rent a month (Rs.)</label>
                <div className="d-flex align-items-center gap-2">
                  <input
                    type="number" className="form-control" min="0" placeholder="Min"
                    name="minPrice" value={filters.minPrice} onChange={onChange}
                    style={{ width: 110 }}
                  />
                  <span className="text-muted fw-bold">–</span>
                  <input
                    type="number" className="form-control" min="0" placeholder="Max"
                    name="maxPrice" value={filters.maxPrice} onChange={onChange}
                    style={{ width: 110 }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="filter-minBedrooms" className="form-label d-block">Bedrooms</label>
                <select id="filter-minBedrooms" className="form-select form-select-bar" style={{ maxWidth: 200 }} name="minBedrooms" value={filters.minBedrooms} onChange={onChange}>
                  <option value="">Any</option>
                  {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}+</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="filter-minBathrooms" className="form-label d-block">Bathrooms</label>
                <select id="filter-minBathrooms" className="form-select form-select-bar" style={{ maxWidth: 200 }} name="minBathrooms" value={filters.minBathrooms} onChange={onChange}>
                  <option value="">Any</option>
                  {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}+</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="filter-furnishing" className="form-label d-block">Furnishing</label>
                <select id="filter-furnishing" className="form-select form-select-bar" style={{ maxWidth: 200 }} name="furnishing" value={filters.furnishing} onChange={onChange}>
                  <option value="">Any</option>
                  {FURNISHING.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label d-block">Gender preference</label>
                <select className="form-select form-select-bar" style={{ maxWidth: 200 }}
                  name="gender" value={filters.gender} onChange={onChange}>
                  <option value="">Any</option>
                  <option value="ANY">Open to all</option>
                  <option value="MALE">Male only</option>
                  <option value="FEMALE">Female only</option>
                </select>
              </div>

              <div>
                <label className="form-label d-block">Common ranges</label>
                <div className="d-flex gap-2 flex-wrap">
                  {[
                    { label: 'Under 5k', min: '', max: '5000' },
                    { label: '5k–10k', min: '5000', max: '10000' },
                    { label: '10k–20k', min: '10000', max: '20000' },
                    { label: 'Over 20k', min: '20000', max: '' },
                  ].map(r => (
                    <button
                      key={r.label} type="button"
                      onClick={() => onUpdate({ minPrice: r.min, maxPrice: r.max })}
                      className="chip" aria-pressed={filters.minPrice === r.min && filters.maxPrice === r.max}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label d-block">Near college</label>
                <div className="d-flex gap-2 align-items-center flex-wrap">
                  <select className="form-select form-select-bar" style={{ minWidth: 220 }}
                    name="collegeId" value={filters.collegeId} onChange={onChange}>
                    <option value="">Any college</option>
                    {colleges.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
                  </select>
                  <input type="number" className="form-control" style={{ width: 90 }}
                    name="maxDistanceKm" value={filters.maxDistanceKm} onChange={onChange} min="1" max="50" title="Max km" />
                  <span className="text-muted small">km radius</span>
                </div>
              </div>

              {amenityList.length > 0 && (
                <div className="w-100">
                  <label className="form-label d-block">Amenities</label>
                  <div className="d-flex flex-wrap gap-2">
                    {amenityList.map(a => (
                      <button key={a.id} type="button" onClick={() => toggleAmenity(a.id)}
                        className="chip" aria-pressed={filters.amenityIds.includes(a.id)}
                      >
                        {a.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hasFilters && (
                <button type="button" onClick={onClear}
                  className="btn-rh btn-rh-ghost ms-auto">
                  <i className="bi bi-x-circle me-1" /> Clear filters
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
