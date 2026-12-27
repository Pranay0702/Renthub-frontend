import React, { memo } from 'react'
import PropertyCard from '@/modules/property/components/PropertyCard'
import PropertyCardSkeleton from '@/shared/components/PropertyCardSkeleton'
import { countFilters } from './filterState'

function paginationPages(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i)
  const start = Math.max(0, Math.min(current - 3, total - 7))
  return Array.from({ length: 7 }, (_, i) => start + i)
}

const MemoizedPropertyCardWrapper = memo(({ property, isHovered, onHover, cardRefCallback }) => {
  return (
    <div
      className="col-12 col-sm-6"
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

/** Filters in use, the number of homes, and one page of cards. */
export default function SearchResults({ properties, filters, colleges, chips, loading, error, totalElements, page, totalPages, hoveredId, onHover, cardRefs, onUpdate, onClear, onRetry, onPage, onSave }) {
  return (
    <>
      {/* Active filters, shown while the filter panel is closed */}
      {chips.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mb-3">
          {chips.map((chip, i) => (
            <button key={i} type="button" onClick={() => onUpdate(chip.clear)} aria-label={`Remove filter ${chip.text}`}
              className="badge rounded-pill px-3 py-2"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', color: 'var(--text-sub)', fontSize: '0.82rem', fontWeight: 600 }}>
              {chip.icon && <i className={`bi ${chip.icon} me-1`} />}{chip.text}<i className="bi bi-x-lg ms-2" style={{ fontSize: '0.84rem' }} />
            </button>
          ))}
        </div>
      )}

      {/* Result count + city heading */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', fontSize: '1.7rem', margin: '0 0 0.15rem' }}>
            {filters.city ? `Homes in ${filters.city}` : filters.bounds ? 'Homes in this area' : 'Homes to rent'}
          </h4>
          <p style={{ color: 'var(--text-muted)', margin: 0, fontWeight: 500, fontSize: '0.92rem' }}>
            {loading ? 'Searching...' : error ? '' : `${totalElements || properties.length} home${(totalElements || properties.length) !== 1 ? 's' : ''} found`}
          </p>
        </div>
        {countFilters(filters) > 0 && (
          <button type="button" id="save-search" className="btn-rh btn-rh-outline" onClick={onSave}><i className="bi bi-bell" />Save this search</button>
        )}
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
              onClick={onRetry}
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
              <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)' }}>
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
              <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)' }}>No matches found</h4>
              <p className="text-muted mb-4" style={{ fontSize: '1.1rem' }}>We couldn't find any properties matching your current filters.</p>
            </>
          )}
          <button className="btn-rh btn-rh-outline px-4" onClick={onClear}>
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
                onHover={onHover}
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
                      style={{ width: 44, height: 44, color: 'var(--text-main)' }} onClick={() => onPage(page - 1)}>
                      <i className="bi bi-chevron-left" />
                    </button>
                  </li>
                  {paginationPages(page, totalPages).map(i => (
                    <li key={i} className={`page-item ${page === i ? 'active' : ''}`}>
                      <button
                        className={`page-link rounded-circle border d-flex align-items-center justify-content-center ${page === i ? 'bg-primary text-white border-primary' : 'text-dark hover-bg-light'}`}
                        style={{ width: 44, height: 44, fontWeight: 700 }}
                        onClick={() => onPage(i)}
                      >
                        {i + 1}
                      </button>
                    </li>
                  ))}
                  <li className={`page-item ${page === totalPages - 1 ? 'disabled' : ''}`}>
                    <button className="page-link rounded-circle border d-flex align-items-center justify-content-center"
                      style={{ width: 44, height: 44, color: 'var(--text-main)' }} onClick={() => onPage(page + 1)}>
                      <i className="bi bi-chevron-right" />
                    </button>
                  </li>
                </ul>
              </nav>
            </div>
          )}
        </>
      ) : null}
    </>
  )
}
