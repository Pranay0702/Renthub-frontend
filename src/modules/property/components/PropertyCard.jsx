import React from 'react'
import { Link } from 'react-router-dom'
import { getFullImageUrl } from '@/api/axios'

export default function PropertyCard({ property }) {
  // After backend fix: JSON has 'isPrimary'. Fallback to 'primary' for safety.
  const primaryImage = property.images?.find(i => i.isPrimary || i.primary) || property.images?.[0]
  const has360 = property.images?.some(i => i.is360 || i['360'])

  return (
    <Link to={`/properties/${property.id}`} className="property-card" style={{ textDecoration: 'none' }}>
      <div className="property-card-img-wrapper">
        <img
          src={getFullImageUrl(primaryImage?.imageUrl)}

          // src={primaryImage?.imageUrl || 'https://placehold.co/400x250?text=No+Image'}
          alt={property.title}
          className="property-card-img"
          onError={e => { e.target.src = 'https://placehold.co/400x250?text=No+Image' }}
        />
        <span className="badge-type">{property.type}</span>
        {has360 && (
          <span className="badge bg-dark text-white position-absolute shadow-sm d-flex align-items-center" style={{ top: '1rem', right: '1rem', zIndex: 10, padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-pill)', fontSize: '0.75rem', gap: '4px' }}>
            <i className="bi bi-badge-vr" /> 360°
          </span>
        )}
      </div>

      <div className="property-card-body">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div className="property-card-title text-truncate" title={property.title}>{property.title}</div>
        </div>

        <div className="d-flex align-items-center gap-2 text-muted mb-3" style={{ fontSize: '0.85rem' }}>
          <i className="bi bi-geo-alt-fill opacity-75" style={{ color: 'var(--primary)' }} />
          <span className="text-truncate">{property.address}, {property.city}</span>
        </div>

        <div className="d-flex justify-content-between mb-4 pb-3 border-bottom" style={{ borderColor: 'var(--border-light)' }}>
          {property.bedrooms != null && (
            <span className="text-muted d-flex align-items-center gap-2" style={{ fontSize: '0.85rem' }}>
              <i className="bi bi-door-open fs-6" style={{ color: 'var(--accent)' }} /> <span className="fw-bold text-dark">{property.bedrooms}</span> Bed
            </span>
          )}
          {property.bathrooms != null && (
            <span className="text-muted d-flex align-items-center gap-2" style={{ fontSize: '0.85rem' }}>
              <i className="bi bi-droplet fs-6" style={{ color: 'var(--accent)' }} /> <span className="fw-bold text-dark">{property.bathrooms}</span> Bath
            </span>
          )}
          {property.areaSqFt != null && (
            <span className="text-muted d-flex align-items-center gap-2" style={{ fontSize: '0.85rem' }}>
              <i className="bi bi-aspect-ratio fs-6" style={{ color: 'var(--accent)' }} /> <span className="fw-bold text-dark">{property.areaSqFt}</span> sqft
            </span>
          )}
        </div>

        <div className="mt-auto d-flex justify-content-between align-items-center">
          <div>
            <span className="text-muted d-block" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 700, marginBottom: '2px' }}>Monthly Rent</span>
            <span className="property-card-price">Rs. {Number(property.pricePerMonth).toLocaleString()}</span>
          </div>
          <div
            className={`badge rounded-pill px-3 py-2 fw-bold text-uppercase`}
            style={{
              fontSize: '0.7rem',
              letterSpacing: '0.5px',
              background: property.status === 'AVAILABLE' ? '#dcfce7' : property.status === 'RENTED' ? '#fef3c7' : '#f1f5f9',
              color: property.status === 'AVAILABLE' ? '#166534' : property.status === 'RENTED' ? '#92400e' : '#475569'
            }}
          >
            {property.status}
          </div>
        </div>
      </div>
    </Link>
  )
}
