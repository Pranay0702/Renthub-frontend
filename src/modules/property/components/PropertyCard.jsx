import React from 'react'
import { addressLine } from '@/shared/utils/format'
import { Link, useNavigate } from 'react-router-dom'
import { getFullImageUrl, showFallbackImage } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useFavorites } from '@/modules/favorites/FavoritesContext'
import { getListingStatusLabel, getListingStatusStyle } from '@/shared/utils/listingStatus'

export default function PropertyCard({ property }) {
  const { user } = useAuth()
  const { isSaved, toggle, canSave } = useFavorites()
  const navigate = useNavigate()
  const saved = isSaved(property.id)

  const handleHeart = (e) => {
    e.preventDefault() // the whole card is a link
    if (user) toggle(property.id)
    else navigate('/login')
  }
  const primaryImage   = property.images?.find(i => i.isPrimary || i.primary || i.cover) || property.images?.[0]
  const has360         = property.tours360?.length > 0 || property.images?.some(i => i.is360)
  const isVerified     = property.landlordVerified === true
  const ss = getListingStatusStyle(property.status)

  return (
    <Link to={`/properties/${property.id}`} className="property-card" style={{ textDecoration: 'none' }}>
      <div className="property-card-img-wrapper">
        <img
          src={getFullImageUrl(primaryImage?.imageUrl)}
          alt={property.title}
          className="property-card-img"
          onError={showFallbackImage}
          loading="lazy"
        />
        <span className="badge-type">{(property.propertyType || property.type)?.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}</span>
        {has360 && (
          <span className="badge-360">
            <i className="bi bi-badge-vr" />360°
          </span>
        )}
        {canSave && (
          <button type="button" onClick={handleHeart} aria-pressed={saved} aria-label={saved ? 'Remove from favorites' : 'Save to favorites'}
            className="btn btn-light rounded-circle shadow-sm position-absolute d-flex align-items-center justify-content-center p-0"
            style={{ right: '0.9rem', bottom: '0.9rem', width: 38, height: 38, zIndex: 10 }}>
            <i className={`bi ${saved ? 'bi-heart-fill text-danger' : 'bi-heart'}`} />
          </button>
        )}
        {isVerified && (
          <span style={{ position: 'absolute', bottom: '0.9rem', left: '0.9rem', zIndex: 10 }}>
            <span className="badge-verified" style={{ background: 'rgba(16,185,129,0.9)', backdropFilter: 'blur(4px)' }}>
              <i className="bi bi-shield-fill-check" />Verified
            </span>
          </span>
        )}
      </div>

      <div className="property-card-body">
        <div className="property-card-title" title={property.title}>{property.title}</div>
        {property.recommendationReason && (
          <div className="small fw-semibold mb-2" style={{ color: 'var(--primary)' }}><i className="bi bi-stars me-1" />{property.recommendationReason}</div>
        )}

        <div className="d-flex align-items-center gap-2 mb-3" style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
          <i className="bi bi-geo-alt-fill" style={{ color: 'var(--primary)', flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {addressLine(property.address || property.area, property.city)}
          </span>
        </div>

        <div className="d-flex gap-3 mb-4 pb-3" style={{ borderBottom: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
          {property.bedrooms != null && (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <i className="bi bi-door-open" style={{ color: 'var(--accent)' }} />
              <strong style={{ color: 'var(--text-main)' }}>{property.bedrooms}</strong> Bed
            </span>
          )}
          {(property.bathrooms ?? property.bathroomCount) != null && (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <i className="bi bi-droplet" style={{ color: 'var(--accent)' }} />
              <strong style={{ color: 'var(--text-main)' }}>{property.bathrooms ?? property.bathroomCount}</strong> Bath
            </span>
          )}
          {property.areaSqFt != null && (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <i className="bi bi-aspect-ratio" style={{ color: 'var(--accent)' }} />
              <strong style={{ color: 'var(--text-main)' }}>{property.areaSqFt}</strong> sqft
            </span>
          )}
        </div>

        <div className="d-flex justify-content-between align-items-center mt-auto">
          <div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700, marginBottom: '2px' }}>
              {property.totalRoomCount > 0 ? `${property.availableRoomCount || 0} of ${property.totalRoomCount} rooms` : 'Monthly rent'}
            </div>
            <div className="property-card-price">
              Rs. {Number(property.pricePerMonth).toLocaleString()}
            </div>
          </div>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.3rem 0.8rem', borderRadius: 'var(--r-pill)', background: ss.bg, color: ss.color, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {getListingStatusLabel(property.status)}
          </span>
        </div>
      </div>
    </Link>
  )
}
