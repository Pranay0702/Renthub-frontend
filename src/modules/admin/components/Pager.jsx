import React from 'react'

export default function Pager({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null
  return (
    <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
      <button type="button" aria-label="Previous page" className="btn btn-outline-secondary rounded-circle" disabled={page === 0} onClick={() => onPage(page - 1)} style={{ width: 36, height: 36 }}>
        <i className="bi bi-chevron-left" />
      </button>
      <div className="fw-bold text-muted">Page {page + 1} of {totalPages}</div>
      <button type="button" aria-label="Next page" className="btn btn-outline-secondary rounded-circle" disabled={page >= totalPages - 1} onClick={() => onPage(page + 1)} style={{ width: 36, height: 36 }}>
        <i className="bi bi-chevron-right" />
      </button>
    </div>
  )
}
