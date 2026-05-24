import React from 'react'
import { Link, useNavigate } from 'react-router-dom'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div style={{ minHeight: 'calc(100vh - 65px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem', background: 'var(--bg-main)', textAlign: 'center' }}>
      <div>
        {/* Big 404 */}
        <div style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 'clamp(6rem, 20vw, 12rem)', lineHeight: 1, background: 'linear-gradient(135deg, var(--primary), var(--accent))', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '0.5rem' }}>
          404
        </div>
        <div style={{ width: 60, height: 3, background: 'linear-gradient(135deg, var(--primary), var(--accent))', borderRadius: 'var(--r-pill)', margin: '0 auto 2rem' }} />
        <h1 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '2rem', color: 'var(--text-main)', marginBottom: '0.75rem' }}>
          Page Not Found
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1rem', maxWidth: 400, margin: '0 auto 2.5rem', lineHeight: 1.7 }}>
          Oops! The page you're looking for doesn't exist or may have been moved.
        </p>
        <div className="d-flex flex-wrap gap-3 justify-content-center">
          <button
            id="notfound-home"
            onClick={() => navigate('/')}
            className="btn-rh btn-rh-primary"
            style={{ padding: '0.85rem 2rem' }}
          >
            <i className="bi bi-house-fill me-2" />Back to Home
          </button>
          <button
            id="notfound-search"
            onClick={() => navigate('/search')}
            className="btn-rh btn-rh-outline"
            style={{ padding: '0.85rem 2rem' }}
          >
            <i className="bi bi-search me-2" />Browse Properties
          </button>
        </div>
      </div>
    </div>
  )
}