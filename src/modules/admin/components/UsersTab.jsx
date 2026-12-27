import React from 'react'
import Pager from './Pager'
import { titleCase } from '@/shared/utils/format'

export default function UsersTab({ users, myId, processingId, onToggle, page, totalPages, onPage }) {
  return (
    <div className="card border-0 p-4 animate-fade-up" >
      <h4 className="fw-bold mb-4" style={{ fontFamily: 'Outfit' }}>Accounts</h4>
      <div className="table-responsive">
        <table className="table align-middle">
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Verified</th>
              <th>Account Status</th>
              <th>Control</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>
                  <div className="fw-bold">{u.fullName}</div>
                </td>
                <td>{u.email}</td>
                <td>
                  {titleCase(u.role)}
                </td>
                <td>
                  {u.role === 'LANDLORD' ? (
                    <span className={`badge rounded-pill px-3 py-1 fw-bold ${u.verified ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'}`}>
                      {u.verified ? 'Verified' : (u.verificationStatus === 'REJECTED' ? 'Rejected' : 'Unverified')}
                    </span>
                  ) : (
                    <span className={`badge rounded-pill px-3 py-1 fw-bold ${u.verified ? 'bg-success-subtle text-success' : 'bg-light text-muted border'}`}>
                      {u.verified ? 'Verified' : 'No'}
                    </span>
                  )}
                </td>
                <td>
                  <span className={`badge rounded-pill px-3 py-1 fw-bold ${u.active ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                    {u.active ? 'Active' : 'Suspended'}
                  </span>
                </td>
                <td>
                  {String(u.id) === String(myId) ? (
                    <span className="badge rounded-pill bg-light text-muted border px-3 py-2">Your account</span>
                  ) : (
                    <button
                      className={`btn btn-sm px-3 fw-bold ${u.active ? 'btn-outline-danger' : 'btn-success text-white'}`}
                      disabled={processingId === u.id}
                      onClick={() => onToggle(u)}
                    >
                      {u.active ? 'Suspend' : 'Activate'}
                    </button>
                  )}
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
