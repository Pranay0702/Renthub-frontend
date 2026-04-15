import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '@/api/axios'
import { toast } from 'react-toastify'

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/favorites')
      .then(res => setFavorites(res.data.data))
      .catch(() => toast.error('Could not load saved properties'))
      .finally(() => setLoading(false))
  }, [])

  const remove = async (propertyId) => {
    await api.post(`/favorites/toggle/${propertyId}`)
    setFavorites(f => f.filter(fav => fav.propertyId !== propertyId))
    toast.success('Removed from favorites')
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-border" /></div>

  return (
    <div className="container py-5">
      <h4 className="fw-bold mb-4">Saved Properties</h4>
      {favorites.length === 0 ? (
        <div className="text-center text-muted py-5">
          <i className="bi bi-heart fs-1 d-block mb-3" />
          <p>No saved properties yet.</p>
          <Link to="/" className="btn btn-primary">Browse Properties</Link>
        </div>
      ) : (
        <div className="row g-4">
          {favorites.map(f => (
            <div key={f.id} className="col-md-4">
              <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 'var(--radius-xl)' }}>
                <img src={f.primaryImageUrl || 'https://placehold.co/400x250?text=No+Image'}
                  className="card-img-top" style={{ height: 180, objectFit: 'cover', borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0' }}
                  alt={f.propertyTitle} />
                <div className="card-body">
                  <h6 className="fw-bold">{f.propertyTitle}</h6>
                  <p className="text-muted mb-1" style={{ fontSize: '0.85rem' }}>
                    <i className="bi bi-geo-alt-fill me-1" style={{ color: 'var(--primary)' }} />
                    {f.propertyAddress}, {f.propertyCity}
                  </p>
                  <p className="fw-bold" style={{ color: 'var(--primary)' }}>Rs. {Number(f.pricePerMonth).toLocaleString()}/mo</p>
                  <div className="d-flex gap-2 mt-3">
                    <Link to={`/properties/${f.propertyId}`} className="btn btn-sm btn-primary flex-grow-1">View</Link>
                    <button onClick={() => remove(f.propertyId)} className="btn btn-sm btn-outline-danger">
                      <i className="bi bi-heart-fill" />
                    </button>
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