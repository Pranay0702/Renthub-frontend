import React from 'react'

export default function PropertyCardSkeleton() {
  return (
    <div style={{ background: 'var(--bg-surface)', borderRadius: 'var(--r-xl)', border: '1px solid var(--border-subtle)', overflow: 'hidden', height: '100%' }}>
      <div className="skeleton" style={{ height: 220, borderRadius: 0 }} />
      <div style={{ padding: '1.25rem 1.5rem 1.5rem' }}>
        <div className="skeleton" style={{ height: 20, borderRadius: 'var(--r-sm)', marginBottom: '0.75rem', width: '75%' }} />
        <div className="skeleton" style={{ height: 14, borderRadius: 'var(--r-sm)', marginBottom: '1.25rem', width: '55%' }} />
        <div className="d-flex gap-3 mb-4 pb-3" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
          <div className="skeleton" style={{ height: 14, width: 55, borderRadius: 'var(--r-sm)' }} />
          <div className="skeleton" style={{ height: 14, width: 55, borderRadius: 'var(--r-sm)' }} />
          <div className="skeleton" style={{ height: 14, width: 65, borderRadius: 'var(--r-sm)' }} />
        </div>
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <div className="skeleton" style={{ height: 10, width: 70, borderRadius: 'var(--r-sm)', marginBottom: '0.4rem' }} />
            <div className="skeleton" style={{ height: 24, width: 110, borderRadius: 'var(--r-sm)' }} />
          </div>
          <div className="skeleton" style={{ height: 28, width: 80, borderRadius: 'var(--r-pill)' }} />
        </div>
      </div>
    </div>
  )
}
