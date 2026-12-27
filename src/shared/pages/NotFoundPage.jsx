import React from 'react'
import { Link } from 'react-router-dom'
import Skyline from '@/modules/property/components/Skyline'

export default function NotFoundPage() {
  return (
    <div className="d-flex flex-column justify-content-between" style={{ background: 'var(--ink)', minHeight: 'calc(100vh - 65px)' }}>
      <div className="container page">
        <h1 style={{ color: '#fff', fontSize: 'clamp(2.3rem, 5vw, 3.8rem)', maxWidth: '16ch' }}>Nobody lives at this address.</h1>
        <p style={{ color: '#c3dcd8', fontSize: '1.1rem', maxWidth: '46ch' }}>Page not found. It may have moved, or the link has a typo.</p>
        <div className="d-flex flex-wrap gap-2 mt-4">
          <Link to="/" className="btn-rh btn-rh-accent">Back to Home</Link>
          <Link to="/search" className="btn-rh btn-rh-outline">Browse homes</Link>
        </div>
      </div>
      <Skyline />
    </div>
  )
}
