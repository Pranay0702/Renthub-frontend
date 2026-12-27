import React from 'react'

export default function PropertyCardSkeleton() {
  return (
    <div className="property-card" aria-hidden="true">
      <div className="skeleton property-card-img-wrapper" style={{ borderRadius: 0 }} />
      <div className="property-card-body">
        <div className="skeleton" style={{ height: 20, width: '70%', marginBottom: '0.7rem' }} />
        <div className="skeleton" style={{ height: 14, width: '50%', marginBottom: '1.4rem' }} />
        <div className="skeleton" style={{ height: 22, width: '45%' }} />
      </div>
    </div>
  )
}
