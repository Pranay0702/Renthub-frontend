import React, { useState, useEffect, useCallback } from 'react'
import api from '@/api/axios'
import PropertyCard from '@/modules/property/components/PropertyCard'

const CITIES = ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Pokhara', 'Chitwan', 'Biratnagar']
const TYPES = ['ROOM', 'FLAT', 'APARTMENT', 'HOSTEL']

export default function HomePage() {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(0)
  const [filters, setFilters] = useState({
    city: '', type: '', minPrice: '', maxPrice: '', keyword: ''
  })

  const fetchProperties = useCallback(async (p = 0, f = filters) => {
    setLoading(true)
    setError(null)
    try {
      const params = { page: p, size: 12 }
      if (f.city) params.city = f.city
      if (f.type) params.type = f.type
      if (f.minPrice) params.minPrice = f.minPrice
      if (f.maxPrice) params.maxPrice = f.maxPrice
      if (f.keyword) params.keyword = f.keyword
      const res = await api.get('/properties', { params })
      setProperties(res.data.data.content)
      setTotalPages(res.data.data.totalPages)
      setPage(p)
    } catch (err) {
      setError('Unable to connect to server. Make sure the backend is running on port 8080.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProperties(0, { city: '', type: '', minPrice: '', maxPrice: '', keyword: '' })
  }, [fetchProperties])

  const handleSearch = (e) => { e.preventDefault(); fetchProperties(0, filters) }
  const handleChange = (e) => setFilters(p => ({ ...p, [e.target.name]: e.target.value }))
  const clearFilters = () => {
    const empty = { city: '', type: '', minPrice: '', maxPrice: '', keyword: '' }
    setFilters(empty)
    fetchProperties(0, empty)
  }

  return (
    <>
      {/* Hero */}
      <div className="hero-section">
        <div className="container hero-content text-center">
          <h1 className="animate-fade-up">Find Your Perfect <span>Space</span> in Nepal</h1>
          <p className="hero-sub mt-3 animate-fade-up delay-100">
            Discover verified rooms, flats, apartments and hostels curated for an exceptional living experience.
          </p>

          <div className="hero-search-box animate-fade-up delay-200 mx-auto" style={{ maxWidth: '1000px' }}>
            <form onSubmit={handleSearch} className="w-100">
              <div className="row g-2 align-items-center">
                <div className="col-md-3">
                  <div className="position-relative">
                    <i className="bi bi-search position-absolute"
                      style={{ left: 15, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', zIndex: 2 }} />
                    <input
                      type="text" className="form-control ps-5"
                      placeholder="Keyword or Area..."
                      name="keyword" value={filters.keyword} onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="col-md-2">
                  <select className="form-select border-0 bg-transparent text-muted" name="city" value={filters.city} onChange={handleChange}>
                    <option value="">Any City</option>
                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="col-md-2">
                  <select className="form-select border-0 bg-transparent text-muted" name="type" value={filters.type} onChange={handleChange}>
                    <option value="">Property Type</option>
                    {TYPES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
                <div className="col-md-3">
                  <div className="d-flex align-items-center gap-2">
                    <input type="number" className="form-control border-0 bg-transparent text-muted px-1" placeholder="Min Rs."
                      name="minPrice" value={filters.minPrice} onChange={handleChange} min="0" />
                    <span className="text-muted">-</span>
                    <input type="number" className="form-control border-0 bg-transparent text-muted px-1" placeholder="Max Rs."
                      name="maxPrice" value={filters.maxPrice} onChange={handleChange} min="0" />
                  </div>
                </div>
                <div className="col-md-2 d-flex gap-2">
                  <button type="submit" className="btn-rh btn-rh-primary flex-fill rounded-pill" style={{ padding: '0.8rem' }}>
                    Search
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="container py-5">

        {/* Error banner */}
        {error && (
          <div className="alert d-flex align-items-center gap-3 mb-5 shadow-sm"
            style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 'var(--radius-lg)', color: 'var(--danger)' }}>
            <i className="bi bi-exclamation-triangle-fill fs-4" />
            <div>
              <strong className="d-block mb-1" style={{ fontFamily: 'Outfit' }}>Connection Error</strong>
              <span style={{ fontSize: '0.95rem' }}>{error}</span>
              <button className="btn btn-sm mt-2" onClick={() => fetchProperties(0, filters)}
                style={{ color: 'var(--danger)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-pill)', padding: '0.2rem 1rem', fontSize: '0.85rem' }}>
                Retry Connection
              </button>
            </div>
          </div>
        )}

        <div className="d-flex justify-content-between align-items-end mb-4 border-bottom pb-3">
          <div>
            <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)', marginBottom: '0.5rem' }}>
              Explore Properties
            </h2>
            <p className="text-muted mb-0" style={{ fontSize: '1.05rem' }}>
              {loading ? 'Finding the best matches...' : error ? '' : `${properties.map(x => x).length} stunning properties available`}
            </p>
          </div>

          {Object.values(filters).some(v => v) && !loading && (
            <button className="btn-rh btn-rh-ghost rounded-pill" onClick={clearFilters}
              style={{ fontSize: '0.9rem', padding: '0.5rem 1rem', background: 'white', border: '1px solid var(--border-light)' }}>
              <i className="bi bi-x-circle me-1" /> Clear Filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="spinner-overlay">
            <div className="spinner-border" style={{ color: 'var(--primary)', width: '3rem', height: '3rem' }} />
          </div>
        ) : !error && properties.length === 0 ? (
          <div className="empty-state py-5 my-5 text-center">
            <div className="empty-icon mx-auto mb-4" style={{ width: 80, height: 80, background: 'var(--primary-light)', color: 'var(--primary)', borderRadius: 'var(--radius-circle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem' }}>
              <i className="bi bi-houses" />
            </div>
            <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)' }}>No matches found</h3>
            <p className="text-muted" style={{ fontSize: '1.1rem' }}>We couldn't find any properties matching your exact criteria.</p>
            <button className="btn-rh btn-rh-primary mt-3" onClick={clearFilters}>
              View All Properties
            </button>
          </div>
        ) : !error ? (
          <>
            <div className="row g-4">
              {properties.map((p, index) => (
                <div className={`col-sm-6 col-lg-4 col-xl-3 animate-fade-up`} style={{ animationDelay: `${(index % 12) * 50}ms` }} key={p.id}>
                  <PropertyCard property={p} />
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="d-flex justify-content-center mt-5 pt-3">
                <nav>
                  <ul className="pagination gap-2">
                    <li className={`page-item ${page === 0 ? 'disabled' : ''}`}>
                      <button className="page-link rounded-circle d-flex align-items-center justify-content-center border-0 shadow-sm" style={{ width: 40, height: 40 }} onClick={() => fetchProperties(page - 1, filters)}>
                        <i className="bi bi-chevron-left" />
                      </button>
                    </li>
                    {[...Array(totalPages)].map((_, i) => (
                      <li key={i} className={`page-item ${page === i ? 'active' : ''}`}>
                        <button className={`page-link rounded-circle d-flex align-items-center justify-content-center border-0 ${page === i ? 'shadow-md' : 'shadow-sm text-muted'}`} style={{ width: 40, height: 40, fontWeight: 600 }} onClick={() => fetchProperties(i, filters)}>{i + 1}</button>
                      </li>
                    ))}
                    <li className={`page-item ${page === totalPages - 1 ? 'disabled' : ''}`}>
                      <button className="page-link rounded-circle d-flex align-items-center justify-content-center border-0 shadow-sm" style={{ width: 40, height: 40 }} onClick={() => fetchProperties(page + 1, filters)}>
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
    </>
  )
}
