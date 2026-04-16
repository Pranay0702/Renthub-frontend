import React from 'react'
import { useNavigate } from 'react-router-dom'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div className="d-flex flex-column align-items-center justify-content-center text-center py-5" style={{ minHeight: '70vh' }}>
      <div style={{ fontSize: '6rem', fontFamily: 'Outfit', fontWeight: 800, color: 'var(--primary)', lineHeight: 1 }}>404</div>
      <h2 className="fw-bold mt-3 mb-2" style={{ fontFamily: 'Outfit' }}>Page Not Found</h2>
      <p className="text-muted mb-4">The page you're looking for doesn't exist or has been moved.</p>
      <button className="btn-rh btn-rh-primary rounded-pill px-5 py-3" onClick={() => navigate('/')}>
        <i className="bi bi-house me-2"/>Go Home
      </button>
    </div>
  )
}