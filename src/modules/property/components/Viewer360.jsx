import React, { useRef, useState } from 'react'

export default function Viewer360({ images }) {
  const containerRef = useRef(null)
  const isDragging   = useRef(false)
  const startX       = useRef(0)
  const offsetX      = useRef(0)
  const [currentX, setCurrentX] = useState(0)

  const onMouseDown = (e) => {
    isDragging.current = true
    startX.current = e.clientX - offsetX.current
  }
  const onMouseMove = (e) => {
    if (!isDragging.current) return
    const x = e.clientX - startX.current
    offsetX.current = x
    setCurrentX(x)
  }
  const onMouseUp = () => { isDragging.current = false }

  const totalWidth = images.length * 100
  const translateX = ((currentX % totalWidth) + totalWidth) % totalWidth

  return (
    <div
      ref={containerRef}
      className="viewer-360-container"
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      <div
        className="viewer-360-strip"
        style={{ transform: `translateX(-${translateX}px)` }}
      >
        {[...images, ...images].map((img, i) => (
          <img key={i} src={img.imageUrl} alt={`360-${i}`} draggable={false} />
        ))}
      </div>
      <div className="viewer-360-hint">
        <i className="bi bi-arrow-left-right me-1" />
        Drag to explore 360° view
      </div>
    </div>
  )
}
