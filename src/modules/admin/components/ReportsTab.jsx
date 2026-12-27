import React from 'react'
import { Link } from 'react-router-dom'

export default function ReportsTab({ reports, processingId, onDecide }) {
  return (
    <div className="card border-0 p-4 animate-fade-up" >
      <h4 className="fw-bold mb-4" style={{ fontFamily: 'Outfit' }}>Complaints</h4>
      {reports.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-shield-fill-check text-success fs-1 mb-3" />
          <h5 className="fw-bold">No complaints pending</h5>
          <p className="text-muted">Students have not filed any unresolved reports.</p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {reports.map(r => (
            <div key={r.id} className="card border p-4 rounded-4" style={{ background: 'var(--bg-elevated)' }}>
              <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                <div>
                  <div className="fw-bold text-secondary mb-1" style={{ fontSize: '0.84rem' }}>
                    Report Ticket #{r.id.substring(0, 8)}
                  </div>
                  <h5 className="fw-bold text-dark mb-2" style={{ fontFamily: 'Outfit' }}>{r.reason}</h5>
                  <div className="d-flex flex-wrap gap-3" style={{ fontSize: '0.82rem' }}>
                    <span className="text-muted">
                      <i className="bi bi-person me-1" /> Reported By: <strong>{r.reporterName}</strong>
                    </span>
                    <span className="text-muted">
                      <i className="bi bi-building me-1" /> Listing: <Link to={`/properties/${r.propertyId}`} className="fw-bold">{r.propertyTitle}</Link>
                    </span>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span className="badge rounded-pill bg-warning-subtle text-warning px-3 py-2 fw-bold" style={{ fontSize: '0.84rem' }}>
                    {r.status}
                  </span>
                  <button
                    className="btn btn-success btn-sm px-3 fw-bold"
                    disabled={processingId === r.id}
                    onClick={() => onDecide(r, 'APPROVED')}
                  >
                    Uphold
                  </button>
                  <button
                    className="btn btn-outline-secondary btn-sm px-3 fw-bold"
                    disabled={processingId === r.id}
                    onClick={() => onDecide(r, 'REJECTED')}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
