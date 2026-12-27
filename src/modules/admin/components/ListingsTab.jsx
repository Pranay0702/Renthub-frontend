import React from 'react'
import { useNavigate } from 'react-router-dom'
import Pager from './Pager'
import { rupees } from '@/shared/utils/format'
import { getListingStatusLabel } from '@/shared/utils/listingStatus'

export default function ListingsTab({ properties, processingId, onReject, onRestore, page, totalPages, onPage }) {
  const navigate = useNavigate()

  return (
    <div className="card border-0 p-4 animate-fade-up" >
      <h4 className="fw-bold mb-4" style={{ fontFamily: 'Outfit' }}>Listings</h4>
      <div className="table-responsive">
        <table className="table align-middle">
          <thead>
            <tr>
              <th>Property Details</th>
              <th>Landlord</th>
              <th>Rent amount</th>
              <th>Visibility</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {properties.map(p => (
              <tr key={p.id}>
                <td>
                  <div className="fw-bold">{p.title}</div>
                  <small className="text-muted"><i className="bi bi-geo-alt me-1" />{[p.city, p.district].filter(Boolean).join(', ') || 'No location'}</small>
                </td>
                <td>{p.landlordName || 'N/A'}</td>
                <td >{rupees(p.pricePerMonth)}</td>
                <td>
                  <span className={`badge rounded-pill px-3 py-1 fw-bold ${p.adminRejected || !p.active ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'}`}>
                    {p.adminRejected ? 'Rejected' : p.active ? getListingStatusLabel(p.status) : 'Hidden'}
                  </span>
                </td>
                <td>
                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-outline-secondary btn-sm px-3 fw-bold"
                      onClick={() => navigate(`/properties/${p.id}`)}
                    >
                      View
                    </button>
                    <button
                      className={`btn btn-sm px-3 fw-bold ${p.adminRejected ? 'btn-success' : 'btn-outline-danger'}`}
                      disabled={processingId === p.id}
                      onClick={() => (p.adminRejected ? onRestore(p) : onReject(p))}
                    >
                      {p.adminRejected ? 'Restore' : 'Reject'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pager page={page} totalPages={totalPages} onPage={onPage} />
    </div>
  )
}
