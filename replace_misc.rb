require 'fileutils'

card_content = <<~REACT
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
REACT
File.write('/Users/pranay/Documents/Year3/sem2/RentHub/Renthub-frontend/src/modules/property/components/PropertyCard.jsx', card_content)


skeleton_content = <<~REACT
import React from 'react';

export default function PropertyCardSkeleton() {
  return (
    <div className="card shadow-sm overflow-hidden" style={{ borderRadius: 'var(--radius-xl)', border: '1px solid var(--border-light)', height: '100%' }} aria-hidden="true">
      <div className="placeholder-glow">
        <div className="placeholder w-100" style={{ height: '230px', backgroundColor: '#e2e8f0', opacity: 0.6 }}></div>
      </div>
      <div className="card-body p-4 placeholder-glow d-flex flex-column">
        <div className="placeholder col-9 rounded mb-3" style={{ height: '1.25rem', backgroundColor: '#e2e8f0', opacity: 0.6 }}></div>
        <div className="mb-4">
          <span className="placeholder col-6 me-2 rounded" style={{ height: '0.85rem', backgroundColor: '#e2e8f0', opacity: 0.5 }}></span>
        </div>
        
        <div className="d-flex justify-content-between align-items-center mb-4 pb-3 border-bottom">
          <span className="placeholder col-3 rounded" style={{ height: '1.2rem', backgroundColor: '#e2e8f0', opacity: 0.5 }}></span>
          <span className="placeholder col-3 rounded" style={{ height: '1.2rem', backgroundColor: '#e2e8f0', opacity: 0.5 }}></span>
          <span className="placeholder col-3 rounded" style={{ height: '1.2rem', backgroundColor: '#e2e8f0', opacity: 0.5 }}></span>
        </div>
        
        <div className="mt-auto d-flex justify-content-between align-items-end">
          <div className="w-50">
             <span className="placeholder col-5 rounded d-block mb-2" style={{ height: '0.6rem', backgroundColor: '#e2e8f0', opacity: 0.6 }}></span>
             <span className="placeholder col-8 rounded d-block" style={{ height: '1.8rem', backgroundColor: '#e2e8f0', opacity: 0.6 }}></span>
          </div>
          <span className="placeholder col-3" style={{ height: '2rem', borderRadius: 'var(--radius-pill)', backgroundColor: '#e2e8f0', opacity: 0.5 }}></span>
        </div>
      </div>
    </div>
  );
}
REACT
File.write('/Users/pranay/Documents/Year3/sem2/RentHub/Renthub-frontend/src/shared/components/PropertyCardSkeleton.jsx', skeleton_content)
