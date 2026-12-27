import React, { useRef, useEffect, useState } from 'react'
import 'pannellum/build/pannellum.css'
import { getFullImageUrl, showFallbackImage } from '@/api/axios'

const autoRotate = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : -2

/** One panorama. The parent gives it a new key per image, so each starts from a clean state. */
function Panorama({ url }) {
  const containerRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let viewer = null
    let closed = false
    // Pannellum is large and rarely needed, so it is only downloaded when a tour is opened
    import('pannellum/build/pannellum.js')
      .then(() => {
        if (closed) return
        viewer = window.pannellum.viewer(containerRef.current, {
          type: 'equirectangular',
          panorama: url,
          autoLoad: true,
          autoRotate,
          autoRotateInactivityDelay: 3000,
          showFullscreenCtrl: false,
          hfov: 100,
          minHfov: 50,
          maxHfov: 120,
          backgroundColor: [0.055, 0.067, 0.141],
        })
        viewer.on('error', () => setFailed(true)) // for example when the device has no WebGL
      })
      .catch(() => { if (!closed) setFailed(true) })
    return () => {
      closed = true
      viewer?.destroy()
    }
  }, [url])

  return failed ? <FallbackPanorama src={url} /> : <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}

/** Full-screen 360° tour. `images` are { imageUrl } rows. */
export default function Viewer360({ images = [], isOpen, onClose }) {
  const [currentIdx, setCurrentIdx] = useState(0)

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const current = images[currentIdx] || images[0]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="360° Virtual Walkthrough"
      style={{
        position: 'fixed', inset: 0, zIndex: 10000,
        background: '#0e1124',
        display: 'flex', flexDirection: 'column',
      }}
    >
      {/* ── Header ─────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '0.9rem 1.5rem', flexShrink: 0,
        background: 'rgba(0,0,0,0.5)', borderBottom: '1px solid rgba(255,255,255,0.07)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'white', fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.15rem' }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'linear-gradient(135deg, #0f766e, #7c3aed)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <i className="bi bi-badge-vr" style={{ color: 'white', fontSize: '0.95rem' }} />
          </div>
          Virtual Walkthrough
          <span style={{
            background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.65)',
            fontSize: '0.68rem', padding: '2px 10px', borderRadius: 999, fontWeight: 700, letterSpacing: '0.8px',
          }}>360° PANORAMA</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Image index dots */}
          {images.length > 1 && images.map((_, i) => (
            <button
              key={i}
              onClick={() => { setCurrentIdx(i) }}
              aria-label={`Panorama ${i + 1} of ${images.length}`}
              style={{
                width: 14, height: 14, borderRadius: '50%', border: 'none', cursor: 'pointer', padding: 0,
                background: currentIdx === i ? '#0f766e' : 'rgba(255,255,255,0.3)',
                transition: 'background 0.2s, transform 0.2s',
                transform: currentIdx === i ? 'scale(1.3)' : 'scale(1)',
              }}
            />
          ))}

          <button
            onClick={onClose}
            style={{
              marginLeft: 12, width: 38, height: 38, borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.18)',
              background: 'rgba(255,255,255,0.07)',
              color: 'white', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1rem', transition: 'background 0.2s',
            }}
            onMouseOver={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.18)' }}
            onMouseOut={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.07)' }}
            aria-label="Close 360 viewer"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>
      </div>

      {/* ── Main Viewer ─────────────────────────────────────────── */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {current && <Panorama key={current.id || current.imageUrl} url={getFullImageUrl(current.imageUrl)} />}

        {/* No images state */}
        {images.length === 0 && (
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexDirection: 'column', gap: 20, color: 'rgba(255,255,255,0.5)',
            background: '#0e1124',
          }}>
            <i className="bi bi-badge-vr" style={{ fontSize: '4.5rem', color: '#0f766e' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'white', marginBottom: 8 }}>No 360° Images Available</div>
              <div style={{ fontSize: '0.9rem', opacity: 0.5 }}>This property has no virtual walkthrough uploaded yet.</div>
            </div>
          </div>
        )}
      </div>

      {/* ── Controls hint ───────────────────────────────────────── */}
      {images.length > 0 && (
        <div style={{
          display: 'flex', justifyContent: 'center', gap: 28, padding: '0.6rem 1rem',
          borderTop: '1px solid rgba(255,255,255,0.05)', flexShrink: 0,
          background: 'rgba(0,0,0,0.3)',
        }}>
          {[
            { icon: 'bi-mouse2', text: 'Drag to look around' },
            { icon: 'bi-zoom-in', text: 'Scroll to zoom' },
            { icon: 'bi-arrows-fullscreen', text: '360° immersive view' },
          ].map((hint, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'rgba(255,255,255,0.38)', fontSize: '0.75rem', fontWeight: 500 }}>
              <i className={`bi ${hint.icon}`} />
              {hint.text}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Fallback: simple horizontal-pan panorama viewer ────────────────
function FallbackPanorama({ src }) {
  const [offsetX, setOffsetX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const startXRef = useRef(0)
  const startOffRef = useRef(0)
  const imgRef = useRef(null)

  const onStart = (clientX) => {
    setDragging(true)
    startXRef.current = clientX
    startOffRef.current = offsetX
  }
  const onMove = (clientX) => {
    if (!dragging) return
    const delta = clientX - startXRef.current
    const maxPan = Math.max(0, ((imgRef.current?.offsetWidth || 0) - window.innerWidth) / 2)
    const clamped = Math.max(-maxPan, Math.min(maxPan, startOffRef.current + delta))
    setOffsetX(clamped)
  }
  const onEnd = () => setDragging(false)

  return (
    <div
      style={{ width: '100%', height: '100%', overflow: 'hidden', cursor: dragging ? 'grabbing' : 'ew-resize', position: 'relative', background: '#0e1124', touchAction: 'none' }}
      onMouseDown={e => onStart(e.clientX)}
      onMouseMove={e => onMove(e.clientX)}
      onMouseUp={onEnd}
      onMouseLeave={onEnd}
      onTouchStart={e => onStart(e.touches[0].clientX)}
      onTouchMove={e => onMove(e.touches[0].clientX)}
      onTouchEnd={onEnd}
    >
      <img
        ref={imgRef}
        src={src}
        alt="360° panoramic view"
        draggable={false}
        style={{
          height: '100%',
          width: 'auto',
          maxWidth: 'none',
          position: 'absolute',
          left: '50%',
          transform: `translateX(calc(-50% + ${offsetX}px))`,
          transition: dragging ? 'none' : 'transform 0.12s ease-out',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
        onError={showFallbackImage}
      />

      {/* Hint overlay */}
      <div style={{
        position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)',
        background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(10px)',
        color: 'rgba(255,255,255,0.85)', padding: '7px 20px', borderRadius: 999,
        fontSize: '0.78rem', fontWeight: 600, pointerEvents: 'none',
        display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap',
      }}>
        <i className="bi bi-arrows-expand" /> Drag left & right to explore
      </div>

      {/* VR badge */}
      <div style={{
        position: 'absolute', top: 16, left: 16,
        background: 'linear-gradient(135deg, #0f766e, #7c3aed)',
        color: 'white', padding: '4px 14px', borderRadius: 999,
        fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.8px',
        display: 'flex', alignItems: 'center', gap: 6, pointerEvents: 'none',
      }}>
        <i className="bi bi-badge-vr" /> 360° VIEW
      </div>
    </div>
  )
}