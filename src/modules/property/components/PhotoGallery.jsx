import React, { useCallback, useEffect, useRef, useState } from 'react'
import { getFullImageUrl, NO_IMAGE, showFallbackImage } from '@/api/axios'

function Lightbox({ photos, start, onClose }) {
  const [index, setIndex] = useState(start)
  const box = useRef(null)
  const step = useCallback((by) => setIndex(i => (i + by + photos.length) % photos.length), [photos.length])

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    box.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose, step])

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photos" tabIndex={-1} ref={box}>
      <div className="lightbox-bar">
        <span>{index + 1} of {photos.length}</span>
        <button type="button" onClick={onClose} aria-label="Close photos"><i className="bi bi-x-lg" /></button>
      </div>
      <img key={index} src={getFullImageUrl(photos[index].imageUrl)} onError={showFallbackImage} alt={`${index + 1} of ${photos.length}`} />
      {photos.length > 1 && (
        <>
          <button type="button" className="lightbox-step prev" onClick={() => step(-1)} aria-label="Previous photo"><i className="bi bi-chevron-left" /></button>
          <button type="button" className="lightbox-step next" onClick={() => step(1)} aria-label="Next photo"><i className="bi bi-chevron-right" /></button>
        </>
      )}
    </div>
  )
}

/** The layout follows the number of photos, so there is never an empty tile. */
export default function PhotoGallery({ photos, title, onOpenTour }) {
  const [open, setOpen] = useState(null)
  const close = useCallback(() => setOpen(null), [])
  const shown = photos.slice(0, photos.length === 4 ? 3 : 5)

  return (
    <div className="gallery-wrap">
      <div className={`gallery n${shown.length}`}>
        {shown.length === 0 && <img src={NO_IMAGE} alt="No photo yet" />}
        {shown.map((photo, i) => (
          <button type="button" key={photo.id || i} onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${photos.length}`}>
            <img src={getFullImageUrl(photo.imageUrl)} onError={showFallbackImage} alt={i === 0 ? title : ''} />
          </button>
        ))}
      </div>
      <div className="gallery-actions">
        {onOpenTour && <button type="button" className="btn-rh btn-rh-accent" onClick={onOpenTour}><i className="bi bi-badge-vr" />Start the 360° tour</button>}
        {photos.length > 1 && <button type="button" className="btn-rh btn-rh-outline" onClick={() => setOpen(0)}><i className="bi bi-images" />All {photos.length} photos</button>}
      </div>
      {open !== null && <Lightbox photos={photos} start={open} onClose={close} />}
    </div>
  )
}
