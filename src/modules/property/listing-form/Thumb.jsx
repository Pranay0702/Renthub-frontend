import React from 'react'
import { showFallbackImage } from '@/api/axios'

export default function Thumb({ src, label, onRemove, onCover, isCover }) {
  return (
    <div className="position-relative" style={{ width: 120, height: 100, borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      <img src={src} alt={label} className="w-100 h-100 object-fit-cover" onError={showFallbackImage} />
      <button type="button" onClick={onRemove} aria-label={`Remove ${label}`} title="Remove"
        className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 rounded-circle p-0" style={{ width: 24, height: 24, lineHeight: 1 }}>
        <i className="bi bi-x" />
      </button>
      {isCover && <span className="badge bg-primary position-absolute bottom-0 start-0 m-1">Cover</span>}
      {onCover && !isCover && (
        <button type="button" onClick={onCover} className="btn btn-light btn-sm position-absolute bottom-0 start-0 m-1 py-0 px-2" style={{ fontSize: '0.84rem' }}>
          Make cover
        </button>
      )}
    </div>
  )
}
