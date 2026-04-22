import React, { useRef, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getFullImageUrl } from '@/api/axios'

export default function Viewer360({ images, isOpen, onClose }) {
  const containerRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const startX = useRef(0)
  const offsetX = useRef(0)
  const [currentX, setCurrentX] = useState(0)

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = 'unset'
    return () => { document.body.style.overflow = 'unset' }
  }, [isOpen])

  if (!isOpen || !images || images.length === 0) return null

  const onMouseDown = (e) => {
    setIsDragging(true)
    startX.current = e.clientX - offsetX.current
  }
  const onMouseMove = (e) => {
    if (!isDragging) return
    const x = e.clientX - startX.current
    offsetX.current = x
    setCurrentX(x)
  }
  const onMouseUp = () => { setIsDragging(false) }

  const totalWidth = images.length * 100 // Adjust based on your image width assumptions
  const translateX = ((currentX % totalWidth) + totalWidth) % totalWidth

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="position-fixed top-0 start-0 w-100 h-100 z-3 d-flex align-items-center justify-content-center"
        style={{ background: 'rgba(0, 0, 0, 0.95)', backdropFilter: 'blur(10px)', zIndex: 9999 }}
      >
        {/* Header / Close Button */}
        <div className="position-absolute w-100 top-0 start-0 p-4 d-flex justify-content-between align-items-center" style={{ zIndex: 10000 }}>
          <h4 className="text-white fw-bold m-0" style={{ fontFamily: 'Outfit' }}>
            <i className="bi bi-badge-vr me-2 text-primary"></i>
            Virtual Walkthrough
          </h4>
          <button
            onClick={onClose}
            className="btn btn-outline-light rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: '45px', height: '45px' }}
          >
            <i className="bi bi-x-lg fs-5"></i>
          </button>
        </div>

        {/* 360 Viewer Canvas */}
        <div
          ref={containerRef}
          className="viewer-360-container w-100 h-100 overflow-hidden position-relative"
          style={{ cursor: 'grab' }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          <div
            className="viewer-360-strip h-100 d-flex align-items-center"
            style={{ transform: `translateX(-${translateX}px)`, transition: isDragging ? 'none' : 'transform 0.1s ease-out' }}
          >
            {/* Seamless loop by duplicating images */}
            {[...images, ...images].map((img, i) => (
              <img
                key={i}

                src={getFullImageUrl(img.imageUrl)}
                alt={`360-view-${i}`}
                draggable={false}
                style={{ height: '70vh', objectFit: 'contain', pointerEvents: 'none', userSelect: 'none' }}
              />
            ))}
          </div>

          {/* Helper Hint */}
          <div className="position-absolute bottom-0 start-50 translate-middle-x mb-5 text-white-50 text-center animate-pulse">
            <i className="bi bi-arrows-expand fs-3 d-block mb-1"></i>
            <small className="fw-bold" style={{ letterSpacing: '2px', textTransform: 'uppercase' }}>Click & Drag to Rotate</small>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}