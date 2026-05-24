import React, { useRef, useEffect, useState } from 'react'
import { getFullImageUrl } from '@/api/axios'

/**
 * Viewer360 — True equirectangular 360° panorama viewer using Pannellum.
 * ALL React hooks are at the TOP LEVEL unconditionally (Rules of Hooks compliant).
 */
export default function Viewer360({ images = [], isOpen, onClose }) {
  const viewerContainerRef = useRef(null)
  const viewerInstanceRef = useRef(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [scriptReady, setScriptReady] = useState(!!window.pannellum)
  const [loadError, setLoadError] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  // ── Load Pannellum script once ──────────────────────────────────
  useEffect(() => {
    if (window.pannellum) {
      setScriptReady(true)
      return
    }
    // Use local npm pannellum build
    const pannellumBuildUrl = '/node_modules/pannellum/build/pannellum.js'
    const cdnUrl = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js'

    // Inject CSS
    if (!document.getElementById('pannellum-css')) {
      const link = document.createElement('link')
      link.id = 'pannellum-css'
      link.rel = 'stylesheet'
      link.href = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css'
      document.head.appendChild(link)
    }

    // Inject JS (try CDN first, most reliable)
    const injectScript = (url) => {
      const script = document.createElement('script')
      script.id = 'pannellum-js'
      script.src = url
      script.async = true
      script.onload = () => setScriptReady(true)
      script.onerror = () => {
        // CDN failed — set ready anyway, will use fallback
        setScriptReady(true)
      }
      document.head.appendChild(script)
      return script
    }

    if (!document.getElementById('pannellum-js')) {
      injectScript(cdnUrl)
    }
  }, [])

  // ── Lock body scroll when open ──────────────────────────────────
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  // ── Init / re-init Pannellum when conditions change ─────────────
  useEffect(() => {
    // Destroy previous instance
    if (viewerInstanceRef.current) {
      try { viewerInstanceRef.current.destroy() } catch (_) {}
      viewerInstanceRef.current = null
    }

    if (!isOpen || !scriptReady || !viewerContainerRef.current) return
    const safeImages = Array.isArray(images) ? images : []
    if (safeImages.length === 0) return

    const img = safeImages[currentIdx] || safeImages[0]
    const rawUrl = img?.imageUrl || img?.tourUrl || (typeof img === 'string' ? img : null)
    const imageUrl = getFullImageUrl(rawUrl)

    if (!imageUrl || imageUrl.includes('placehold.co')) {
      setLoadError(true)
      setErrorMsg('No valid 360° image URL found.')
      return
    }

    setLoadError(false)
    setErrorMsg('')

    const pnl = window.pannellum
    if (!pnl || typeof pnl.viewer !== 'function') {
      // Pannellum not loaded — use fallback
      setLoadError(true)
      setErrorMsg('360° viewer loading...')
      return
    }

    try {
      viewerInstanceRef.current = pnl.viewer(viewerContainerRef.current, {
        type: 'equirectangular',
        panorama: imageUrl,
        autoLoad: true,
        autoRotate: -2,
        autoRotateInactivityDelay: 3000,
        showZoomCtrl: true,
        showFullscreenCtrl: false,
        compass: false,
        mouseZoom: true,
        hfov: 100,
        pitch: 0,
        yaw: 0,
        minHfov: 50,
        maxHfov: 120,
        backgroundColor: [14, 17, 36],
        hotSpots: [],
      })
    } catch (err) {
      console.error('Pannellum init error:', err)
      setLoadError(true)
      setErrorMsg('Could not initialize 360° viewer.')
    }

    return () => {
      if (viewerInstanceRef.current) {
        try { viewerInstanceRef.current.destroy() } catch (_) {}
        viewerInstanceRef.current = null
      }
    }
  }, [isOpen, scriptReady, currentIdx, images])

  // ── Cleanup on unmount ──────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (viewerInstanceRef.current) {
        try { viewerInstanceRef.current.destroy() } catch (_) {}
        viewerInstanceRef.current = null
      }
    }
  }, [])

  // ─────────────────────────────────────────────────────────────────
  // All hooks above — no conditional hooks below this line
  // ─────────────────────────────────────────────────────────────────

  if (!isOpen) return null

  const safeImages = Array.isArray(images) ? images : []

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
          {safeImages.length > 1 && safeImages.map((_, i) => (
            <button
              key={i}
              onClick={() => { setCurrentIdx(i); setLoadError(false) }}
              title={`View ${i + 1}`}
              style={{
                width: 9, height: 9, borderRadius: '50%', border: 'none', cursor: 'pointer', padding: 0,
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
        {/* Pannellum target div — always mounted, pannellum attaches here */}
        <div
          ref={viewerContainerRef}
          style={{ width: '100%', height: '100%', display: loadError ? 'none' : 'block' }}
        />

        {/* Fallback panoramic viewer */}
        {loadError && safeImages.length > 0 && (
          <FallbackPanorama
            images={safeImages}
            currentIdx={currentIdx}
            errorMsg={errorMsg}
          />
        )}

        {/* No images state */}
        {safeImages.length === 0 && (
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
      {safeImages.length > 0 && (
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
function FallbackPanorama({ images, currentIdx, errorMsg }) {
  const [offsetX, setOffsetX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const startXRef = useRef(0)
  const startOffRef = useRef(0)
  const imgRef = useRef(null)

  const img = images[currentIdx] || images[0]
  const rawUrl = img?.imageUrl || img?.tourUrl || (typeof img === 'string' ? img : null)
  const src = getFullImageUrl(rawUrl)

  // Reset pan when image changes
  useEffect(() => { setOffsetX(0) }, [currentIdx])

  const onStart = (clientX) => {
    setDragging(true)
    startXRef.current = clientX
    startOffRef.current = offsetX
  }
  const onMove = (clientX) => {
    if (!dragging) return
    const delta = clientX - startXRef.current
    const maxPan = imgRef.current ? (imgRef.current.naturalWidth / 2 || 600) : 600
    const clamped = Math.max(-maxPan, Math.min(maxPan, startOffRef.current + delta))
    setOffsetX(clamped)
  }
  const onEnd = () => setDragging(false)

  return (
    <div
      style={{ width: '100%', height: '100%', overflow: 'hidden', cursor: dragging ? 'grabbing' : 'ew-resize', position: 'relative', background: '#0e1124' }}
      onMouseDown={e => onStart(e.clientX)}
      onMouseMove={e => onMove(e.clientX)}
      onMouseUp={onEnd}
      onMouseLeave={onEnd}
      onTouchStart={e => onStart(e.touches[0].clientX)}
      onTouchMove={e => { e.preventDefault(); onMove(e.touches[0].clientX) }}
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
        onError={e => { e.target.src = 'https://placehold.co/1800x900/0e1124/666?text=360+Image+Error' }}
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