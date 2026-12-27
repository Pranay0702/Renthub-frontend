import React from 'react'
import { titleCase } from '@/shared/utils/format'

export default function VerificationsTab({ verifications, processingId, onOpenDocument, onApprove, onReject }) {
  return (
    <div className="card border-0 p-4 animate-fade-up" >
      <h4 className="fw-bold mb-4" style={{ fontFamily: 'Outfit' }}>Verification Queue</h4>
      {verifications.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-check-circle text-success fs-1 mb-3" />
          <h5 className="fw-bold">All clear!</h5>
          <p className="text-muted">There are no pending verification requests.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email & Phone</th>
                <th>Document</th>
                <th>Submitted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {verifications.map(v => (
                <tr key={v.requestId}>
                  <td>
                    <div className="fw-bold text-dark">{v.fullName}</div>
                    <small className="text-muted">{titleCase(v.role)}</small>
                  </td>
                  <td>
                    <div>{v.email}</div>
                    <small className="text-muted">{v.phone || 'No phone'}</small>
                  </td>
                  <td>
                    <div className="small mb-1">{titleCase(v.documentType)}</div>
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onOpenDocument(v)}>
                      View document
                    </button>
                  </td>
                  <td>
                    <small className="text-muted">{v.submittedAt ? new Date(v.submittedAt).toLocaleString() : '—'}</small>
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <button
                        className="btn btn-success btn-sm px-3 fw-bold"
                        disabled={processingId === v.userId}
                        onClick={() => onApprove(v)}
                      >
                        {processingId === v.userId ? '...' : 'Approve'}
                      </button>
                      <button
                        className="btn btn-outline-danger btn-sm px-3 fw-bold"
                        disabled={processingId === v.userId}
                        onClick={() => onReject(v)}
                      >
                        {processingId === v.userId ? '...' : 'Reject'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
