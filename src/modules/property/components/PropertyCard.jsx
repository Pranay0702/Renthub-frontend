import React from 'react'
import { addressLine, rupees } from '@/shared/utils/format'
import { Link, useNavigate } from 'react-router-dom'
import { smallImage } from '@/api/axios'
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
  const bathrooms = property.bathrooms ?? property.bathroomCount
  const facts = [
    property.bedrooms != null && `${property.bedrooms} bed`,
    bathrooms != null && `${bathrooms} bath`,
    property.areaSqFt != null && `${Number(property.areaSqFt).toLocaleString()} sq ft`,
  ].filter(Boolean)

  return (
    <Link to={`/properties/${property.id}`} className="property-card" style={{ textDecoration: 'none' }}>
      <div className="property-card-img-wrapper">
        <img
          {...smallImage(primaryImage?.imageUrl)}
          alt={property.title}
          className="property-card-img"
          loading="lazy"
        />
        <span className="badge-type">{(property.propertyType || property.type)?.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}</span>
        {has360 && (
          <span className="badge-360">
            360° tour
          </span>
        )}
        {canSave && (
          <button type="button" onClick={handleHeart} aria-pressed={saved} aria-label={saved ? 'Remove from favorites' : 'Save to favorites'}
            className="btn btn-light rounded-circle position-absolute d-flex align-items-center justify-content-center p-0"
            style={{ right: '0.9rem', bottom: '0.9rem', width: 38, height: 38, zIndex: 10 }}>
            <i className={`bi ${saved ? 'bi-heart-fill text-danger' : 'bi-heart'}`} />
          </button>
        )}
        {isVerified && (
          <span style={{ position: 'absolute', bottom: '0.9rem', left: '0.9rem', zIndex: 10 }}>
            <span className="badge-verified">
              <i className="bi bi-patch-check-fill" />Verified
            </span>
          </span>
        )}
      </div>

      <div className="property-card-body">
        <div className="property-card-title" title={property.title}>{property.title}</div>
        <div className="property-card-place">{addressLine(property.address || property.area, property.city)}</div>
        <div className="property-card-facts">{facts.join(' · ')}</div>
        {property.recommendationReason && <div className="property-card-facts" style={{ color: 'var(--primary)' }}>{property.recommendationReason}</div>}
        <div className="property-card-foot">
          <span className="property-card-price">{rupees(property.pricePerMonth)} <small>a month</small></span>
          <span className="status-text" style={{ color: getListingStatusStyle(property.status).color }}>
            {property.totalRoomCount > 1 && property.availableRoomCount > 0 ? `${property.availableRoomCount} of ${property.totalRoomCount} rooms` : getListingStatusLabel(property.status)}
          </span>
        </div>
      </div>
    </Link>
  )
}
