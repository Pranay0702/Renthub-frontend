import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '@/api/axios'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import { mapFavorite } from '@/shared/utils/favorites'

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/favorites')
      .then(res => setFavorites((res.data.data || []).map(mapFavorite).filter(Boolean)))
      .catch(() => notifyError('Could not load saved properties'))
      .finally(() => setLoading(false))
  }, [])

  const remove = async (propertyId) => {
    if (!window.confirm("Are you sure you want to remove this property from your favorites?")) return;
    
    try {
      await api.post(`/favorites/${propertyId}`)
      setFavorites(f => f.filter(fav => fav.propertyId !== propertyId))
      notifySuccess('Removed from favorites')
    } catch (err) {
      notifyError('Failed to remove from favorites')
    }
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-border text-primary" /></div>

  return (
    <div className="container py-5 animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 className="fw-bold mb-0" style={{ color: 'var(--secondary)' }}>Saved Properties</h3>
        <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2">
          {favorites.length} {favorites.length === 1 ? 'Saved' : 'Saved'}
        </span>
      </div>

      {favorites.length === 0 ? (
        <div className="text-center py-5 empty-state animate-scale-in" style={{ background: 'var(--bg-surface)', borderRadius: 'var(--radius-xl)', border: '1px solid var(--border-light)' }}>
          <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary-subtle mb-3" style={{ width: 80, height: 80 }}>
            <i className="bi bi-heart text-primary fs-1" />
          </div>
          <h4 className="fw-bold" style={{ color: 'var(--secondary)' }}>No saved properties yet</h4>
          <p className="text-muted mb-4">Start exploring and save your favorite places to view them later.</p>
          <Link to="/search" className="btn-rh btn-rh-primary px-4 py-2">
            <i className="bi bi-search me-2" />Browse Properties
          </Link>
        </div>
      ) : (
        <div className="row g-4">
          {favorites.map(f => (
            <div key={f.id} className="col-md-6 col-lg-4 animate-fade-up">
              <div className="property-card h-100 position-relative">
                <div className="position-relative">
                  <img src={f.primaryImageUrl || 'https://placehold.co/400x250?text=No+Image'}
                    className="property-card-img" 
                    loading="lazy"
                    alt={f.propertyTitle} />
                  
                  {/* Overlaid Remove Button */}
                  <button 
                    onClick={() => remove(f.propertyId)} 
                    className="position-absolute btn btn-light border-0 shadow-sm rounded-circle d-flex align-items-center justify-content-center"
                    style={{ top: 12, right: 12, width: 36, height: 36, zIndex: 2 }}
                    title="Remove from favorites"
                  >
                    <i className="bi bi-heart-fill text-danger" />
                  </button>
                </div>
                
                <div className="property-card-body d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h5 className="property-card-title mb-0">{f.propertyTitle}</h5>
                  </div>
                  
                  <p className="property-card-location mb-3">
                    <i className="bi bi-geo-alt me-2 text-primary" />
                    {f.propertyAddress}, {f.propertyCity}
                  </p>
                  
                  <div className="mt-auto d-flex justify-content-between align-items-center pt-3 border-top">
                    <div>
                      <span className="property-card-price fs-5 fw-bold">Rs. {Number(f.pricePerMonth).toLocaleString()}</span>
                      <span className="text-muted small">/month</span>
                    </div>
                    <Link to={`/properties/${f.propertyId}`} className="btn-rh btn-rh-outline-primary px-4 py-2 rounded-pill">
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}