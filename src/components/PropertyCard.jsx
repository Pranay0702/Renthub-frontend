import React from 'react'
import { Link } from 'react-router-dom'

export default function PropertyCard({ property }) {
  // After backend fix: JSON has 'isPrimary'. Fallback to 'primary' for safety.
  const primaryImage = property.images?.find(i => i.isPrimary || i.primary) || property.images?.[0]
  const has360 = property.images?.some(i => i.is360 || i['360'])

  return (
    <Link to={`/properties/${property.id}`} className="property-card" style={{ textDecoration: 'none' }}>
      <div className="property-card-img-wrapper">
        <img
          src={primaryImage?.imageUrl || 'https://placehold.co/400x250?text=No+Image'}
          alt={property.title}
          className="property-card-img"
          onError={e => { e.target.src = 'https://placehold.co/400x250?text=No+Image' }}
        />
        <span className="badge-type">{property.type}</span>
        {has360 && (
          <span className="badge bg-dark text-white position-absolute shadow-sm" style={{ top: '1rem', right: '1rem', zIndex: 10, padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-pill)', fontSize: '0.75rem' }}>
            <i className="bi bi-badge-vr me-1" /> 360°
          </span>
        )}
      </div>

      <div className="property-card-body">
        <div className="property-card-title" title={property.title}>{property.title}</div>

        <div className="d-flex align-items-center gap-2 text-muted mb-3" style={{ fontSize: '0.9rem' }}>
          <i className="bi bi-geo-alt-fill" style={{ color: 'var(--primary)' }} />
          <span className="text-truncate">{property.address}, {property.city}</span>
        </div>

        <div className="d-flex justify-content-between mb-3 pb-3 border-bottom" style={{ borderColor: 'var(--border-light)' }}>
          {property.bedrooms != null && (
            <span className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.85rem' }}>
              <i className="bi bi-door-open fs-6" style={{ color: 'var(--accent)' }} /> <strong>{property.bedrooms}</strong> Bed
            </span>
          )}
          {property.bathrooms != null && (
            <span className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.85rem' }}>
              <i className="bi bi-droplet fs-6" style={{ color: 'var(--accent)' }} /> <strong>{property.bathrooms}</strong> Bath
            </span>
          )}
          {property.areaSqFt != null && (
            <span className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.85rem' }}>
              <i className="bi bi-aspect-ratio fs-6" style={{ color: 'var(--accent)' }} /> <strong>{property.areaSqFt}</strong> sqft
            </span>
          )}
        </div>

        <div className="mt-auto d-flex justify-content-between align-items-end">
          <div>
            <span className="text-muted d-block mb-1" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Monthly Rent</span>
            <span className="property-card-price">Rs. {Number(property.pricePerMonth).toLocaleString()}</span>
          </div>
          <span className={`badge rounded-pill bg-${property.status === 'AVAILABLE' ? 'success' : property.status === 'RENTED' ? 'warning' : 'secondary'}`} style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}>
            {property.status}
          </span>
        </div>
      </div>
    </Link>
  )
}
