import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend
} from 'recharts'
import { errorMessage } from '@/api/axios'
import * as adminService from '@/services/adminService'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { getListingStatusLabel } from '@/shared/utils/listingStatus'
import { titleCase } from '@/shared/utils/format'
import ConfirmDialog from '@/shared/components/ConfirmDialog'

export default function AdminDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  // State
  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [properties, setProperties] = useState([])
  const [reports, setReports] = useState([])
  const [verifications, setVerifications] = useState([])
  const [bookings, setBookings] = useState([])
  const [bookingPage, setBookingPage] = useState(0)
  const [bookingTotalPages, setBookingTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  // Pagination states
  const [userPage, setUserPage] = useState(0)
  const [userTotalPages, setUserTotalPages] = useState(1)
  const [propertyPage, setPropertyPage] = useState(0)
  const [propertyTotalPages, setPropertyTotalPages] = useState(1)

  // Action loading states
  const [processingId, setProcessingId] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [rejectNote, setRejectNote] = useState('')

  const roleChartData = useMemo(() => {
    if (!stats) return []
    return [
      { name: 'Students', value: stats.totalStudents || 0, color: '#6366f1' },
      { name: 'Landlords', value: stats.totalLandlords || 0, color: '#10b981' },
    ].filter(d => d.value > 0)
  }, [stats])

  const platformChartData = useMemo(() => {
    if (!stats) return []
    return [
      { name: 'Listings', value: stats.totalProperties || 0 },
      { name: 'Bookings', value: stats.totalBookings || 0 },
      { name: 'Open reports', value: stats.pendingReports || 0 },
      { name: 'Pending verify', value: stats.pendingVerifications || verifications.length || 0 },
    ]
  }, [stats, verifications.length])

  const guard = useCallback((promise, what) =>
    promise.catch(err => notifyError(errorMessage(err, `Failed to load ${what}`))), [])

  const fetchStats = useCallback(() => guard(adminService.getStats().then(setStats), 'stats'), [guard])
  const fetchReports = useCallback(() => guard(adminService.getReports().then(setReports), 'reports'), [guard])
  const fetchVerifications = useCallback(() =>
    guard(adminService.getVerificationRequests().then(setVerifications), 'verification requests'), [guard])

  const fetchUsers = useCallback((page = 0) => guard(adminService.getUsers(page).then(result => {
    setUsers(result.items)
    setUserTotalPages(result.totalPages)
    setUserPage(page)
  }), 'users'), [guard])

  const fetchProperties = useCallback((page = 0) => guard(adminService.getProperties(page).then(result => {
    setProperties(result.items)
    setPropertyTotalPages(result.totalPages)
    setPropertyPage(page)
  }), 'properties'), [guard])

  const fetchBookings = useCallback((page = 0) => guard(adminService.getBookings(page).then(result => {
    setBookings(result.items)
    setBookingTotalPages(result.totalPages)
    setBookingPage(page)
  }), 'bookings'), [guard])

  useEffect(() => {
    Promise.all([fetchStats(), fetchVerifications(), fetchUsers(), fetchProperties(), fetchReports(), fetchBookings()])
      .finally(() => setLoading(false))
  }, [fetchStats, fetchVerifications, fetchUsers, fetchProperties, fetchReports, fetchBookings])

  // The tab is opened before the download, because browsers block tabs opened after a wait
  const openDocument = async (request) => {
    const tab = window.open('', '_blank')
    try {
      const url = URL.createObjectURL(await adminService.getVerificationDocument(request.documentUrl))
      if (tab) tab.location = url
      else window.location.assign(url)
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (err) {
      tab?.close()
      notifyError(errorMessage(err, 'Could not open this document'))
    }
  }

  const runConfirmAction = async () => {
    if (!confirm) return
    const { type, id, status } = confirm
    const note = rejectNote.trim() || undefined
    setProcessingId(id)
    try {
      if (type === 'VERIFY_LANDLORD') {
        await adminService.approveVerification(id)
        notifySuccess('Account verified')
        fetchUsers(userPage)
        fetchVerifications()
      } else if (type === 'REJECT_LANDLORD') {
        await adminService.rejectVerification(id, note)
        notifyInfo('Verification rejected. The user has been notified.')
        fetchUsers(userPage)
        fetchVerifications()
      } else if (type === 'TOGGLE_USER') {
        const updated = await adminService.toggleUserActive(id)
        notifySuccess(updated.active ? 'Account activated' : 'Account suspended')
        fetchUsers(userPage)
      } else if (type === 'REJECT_PROPERTY') {
        await adminService.rejectProperty(id, note)
        notifyInfo('Listing rejected. The landlord has been notified.')
        fetchProperties(propertyPage)
      } else if (type === 'RESTORE_PROPERTY') {
        await adminService.restoreProperty(id)
        notifySuccess('Listing is visible again')
        fetchProperties(propertyPage)
      } else if (type === 'REPORT_STATUS') {
        await adminService.resolveReport(id, status)
        notifySuccess(status === 'APPROVED' ? 'Report upheld. The listing is hidden.' : 'Report dismissed')
        fetchReports()
        fetchProperties(propertyPage)
      }
      fetchStats()
      setConfirm(null)
      setRejectNote('')
    } catch (err) {
      notifyError(errorMessage(err, 'Action failed'))
    } finally {
      setProcessingId(null)
    }
  }

  const landlordUserId = (u) => u.userId || u.id

  const openVerifyLandlord = (u) => setConfirm({
    type: 'VERIFY_LANDLORD',
    id: landlordUserId(u),
    title: 'Approve verification?',
    message: `Confirm verification for ${u.fullName}. They will receive a RentHub Team notification.`,
    confirmLabel: 'Approve',
    variant: 'primary',
  })

  const openRejectLandlord = (u) => {
    setRejectNote('')
    setConfirm({
    type: 'REJECT_LANDLORD',
    id: landlordUserId(u),
    title: 'Reject verification?',
    message: `Reject ${u.fullName}'s verification? They will be notified by RentHub Team.`,
    confirmLabel: 'Reject',
    variant: 'danger',
    })
  }

  const openToggleUser = (u) => {
    if (String(u.id) === String(user?.id)) {
      notifyError('You cannot suspend your own admin account')
      return
    }
    setConfirm({
      type: 'TOGGLE_USER',
      id: u.id,
      title: u.active ? 'Suspend account?' : 'Reactivate account?',
      message: u.active
        ? `Suspend ${u.fullName}? They will be notified by RentHub Team and cannot sign in.`
        : `Reactivate ${u.fullName}? They will be notified by RentHub Team.`,
      confirmLabel: u.active ? 'Suspend' : 'Activate',
      variant: u.active ? 'danger' : 'primary',
      targetUser: u,
    })
  }

  const openRejectProperty = (p) => {
    setRejectNote('')
    setConfirm({
      type: 'REJECT_PROPERTY',
      id: p.id,
      title: 'Reject this listing?',
      message: `"${p.title}" will be hidden from students and shown to the landlord as rejected.`,
      confirmLabel: 'Reject listing',
      variant: 'danger',
    })
  }

  const openRestoreProperty = (p) => setConfirm({
    type: 'RESTORE_PROPERTY',
    id: p.id,
    title: 'Restore this listing?',
    message: `"${p.title}" will be visible to students again.`,
    confirmLabel: 'Restore listing',
    variant: 'primary',
  })

  const openReportStatus = (r, status) => setConfirm({
    type: 'REPORT_STATUS',
    id: r.id,
    status,
    title: status === 'APPROVED' ? 'Uphold this report?' : 'Dismiss this report?',
    message: status === 'APPROVED'
      ? `"${r.propertyTitle}" will be hidden from students and the landlord will be told.`
      : `"${r.propertyTitle}" stays visible.`,
    confirmLabel: status === 'APPROVED' ? 'Hide listing' : 'Dismiss',
    variant: status === 'APPROVED' ? 'danger' : 'primary',
  })

  if (loading) {
    return (
      <div className="spinner-overlay" style={{ background: 'var(--bg-main)' }}>
        <div className="spinner-border" style={{ color: 'var(--primary)', width: '3rem', height: '3rem' }} />
      </div>
    )
  }

  return (
    <div className="container-fluid py-5 px-md-5">
      {/* HEADER */}
      <div className="d-flex align-items-center gap-3 mb-5">
        <div className="rounded-circle d-flex align-items-center justify-content-center bg-danger text-white shadow" style={{ width: 56, height: 56 }}>
          <i className="bi bi-shield-lock-fill fs-4" />
        </div>
        <div>
          <h2 className="fw-bolder text-dark mb-1" style={{ fontFamily: 'Outfit', letterSpacing: '-0.5px' }}>
            System Administration Panel
          </h2>
          <p className="text-muted mb-0">Platform stats, user control, property moderation, and compliance management.</p>
        </div>
      </div>

      <div className="row g-4">
        {/* SIDEBAR TABS */}
        <div className="col-lg-3">
          <div className="card border-0 shadow-sm p-3 mb-4" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
            <div className="nav flex-column nav-pills gap-2">
              <button
                className={`nav-link text-start py-3 px-4 rounded-3 d-flex align-items-center gap-3 fw-bold ${activeTab === 'overview' ? 'active bg-primary text-white shadow' : 'text-secondary hover-bg-light'}`}
                onClick={() => setActiveTab('overview')}
              >
                <i className="bi bi-grid-1x2-fill" /> System Overview
              </button>
              <button
                className={`nav-link text-start py-3 px-4 rounded-3 d-flex align-items-center gap-3 fw-bold position-relative ${activeTab === 'verifications' ? 'active bg-primary text-white shadow' : 'text-secondary hover-bg-light'}`}
                onClick={() => setActiveTab('verifications')}
              >
                <i className="bi bi-patch-check-fill" /> Verifications
                {verifications.length > 0 && (
                  <span className="position-absolute end-0 me-3 badge rounded-pill bg-danger shadow-sm">
                    {verifications.length}
                  </span>
                )}
              </button>
              <button
                className={`nav-link text-start py-3 px-4 rounded-3 d-flex align-items-center gap-3 fw-bold ${activeTab === 'users' ? 'active bg-primary text-white shadow' : 'text-secondary hover-bg-light'}`}
                onClick={() => setActiveTab('users')}
              >
                <i className="bi bi-people-fill" /> User Accounts
              </button>
              <button
                className={`nav-link text-start py-3 px-4 rounded-3 d-flex align-items-center gap-3 fw-bold ${activeTab === 'properties' ? 'active bg-primary text-white shadow' : 'text-secondary hover-bg-light'}`}
                onClick={() => setActiveTab('properties')}
              >
                <i className="bi bi-building-fill" /> Property Listings
              </button>
              <button
                className={`nav-link text-start py-3 px-4 rounded-3 d-flex align-items-center gap-3 fw-bold ${activeTab === 'bookings' ? 'active bg-primary text-white shadow' : 'text-secondary hover-bg-light'}`}
                onClick={() => setActiveTab('bookings')}
              >
                <i className="bi bi-calendar-check-fill" /> All Bookings
              </button>
              <button
                className={`nav-link text-start py-3 px-4 rounded-3 d-flex align-items-center gap-3 fw-bold position-relative ${activeTab === 'reports' ? 'active bg-primary text-white shadow' : 'text-secondary hover-bg-light'}`}
                onClick={() => setActiveTab('reports')}
              >
                <i className="bi bi-exclamation-triangle-fill" /> Complaint Tickets
                {reports.length > 0 && (
                  <span className="position-absolute end-0 me-3 badge rounded-pill bg-warning text-dark shadow-sm">
                    {reports.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* TAB CONTENTS */}
        <div className="col-lg-9">
          {/* TAB: SYSTEM OVERVIEW */}
          {activeTab === 'overview' && stats && (
            <div className="animate-fade-up">
              <div className="row g-4 mb-4">
                {[
                  { title: 'Total Registered Users', value: stats.totalUsers, desc: `${stats.totalStudents} Students, ${stats.totalLandlords} Landlords`, icon: 'bi-people', bg: 'var(--primary-light)', color: 'var(--primary)' },
                  { title: 'Properties Listed', value: stats.totalProperties, desc: 'All platform listings', icon: 'bi-houses', bg: '#d1fae5', color: '#059669' },
                  { title: 'Total Bookings placed', value: stats.totalBookings, desc: 'All booking requests', icon: 'bi-calendar-check', bg: '#e0e7ff', color: '#4f46e5' },
                  { title: 'Unresolved Complaints', value: stats.pendingReports, desc: 'Awaiting moderation review', icon: 'bi-exclamation-triangle', bg: '#fee2e2', color: '#dc2626' }
                ].map((kpi, idx) => (
                  <div className="col-md-6" key={idx}>
                    <div className="card border-0 p-4 shadow-sm h-100 hover-lift" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
                      <div className="d-flex align-items-center gap-3 mb-3">
                        <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 56, height: 56, background: kpi.bg, color: kpi.color }}>
                          <i className={`bi ${kpi.icon} fs-4`}></i>
                        </div>
                        <div>
                          <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>{kpi.title}</div>
                          <h3 className="fw-bolder mb-0 mt-1" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>{kpi.value}</h3>
                        </div>
                      </div>
                      <div className="text-muted small mt-2">{kpi.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="row g-4 mb-4">
                <div className="col-md-6">
                  <div className="card border-0 p-4 shadow-sm h-100" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
                    <h5 className="fw-bold mb-1" style={{ fontFamily: 'Outfit' }}>Users by role</h5>
                    <p className="text-muted small mb-3">Student vs landlord distribution</p>
                    <div style={{ height: 240 }}>
                      {roleChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={roleChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}>
                              {roleChartData.map((entry, i) => (
                                <Cell key={i} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ borderRadius: 12, fontFamily: 'Outfit' }} />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-muted text-center py-5">No user data yet</div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="card border-0 p-4 shadow-sm h-100" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
                    <h5 className="fw-bold mb-1" style={{ fontFamily: 'Outfit' }}>Platform activity</h5>
                    <p className="text-muted small mb-3">Listings, bookings, and moderation queue</p>
                    <div style={{ height: 240 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={platformChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ borderRadius: 12, fontFamily: 'Outfit' }} />
                          <Bar dataKey="value" fill="var(--primary)" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>

              {/* ACTION QUICK LINKS */}
              <div className="card border-0 p-4 shadow-sm mb-4" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
                <h5 className="fw-bold mb-3" style={{ fontFamily: 'Outfit' }}>Admin Quick Links</h5>
                <div className="d-flex flex-wrap gap-2">
                  <button className="btn btn-outline-primary rounded-pill px-4" onClick={() => setActiveTab('verifications')}>
                    <i className="bi bi-patch-check-fill me-2" /> Pending Verifications ({verifications.length})
                  </button>
                  <button className="btn btn-outline-danger rounded-pill px-4" onClick={() => setActiveTab('reports')}>
                    <i className="bi bi-exclamation-triangle-fill me-2" /> Open Complaints ({reports.length})
                  </button>
                  <button className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setActiveTab('users')}>
                    <i className="bi bi-people-fill me-2" /> Manage All User Accounts
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: VERIFICATIONS */}
          {activeTab === 'verifications' && (
            <div className="card border-0 p-4 shadow-sm animate-fade-up" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
              <h4 className="fw-bolder mb-4" style={{ fontFamily: 'Outfit' }}>Verification Queue</h4>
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
                            <button type="button" className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => openDocument(v)}>
                              View document
                            </button>
                          </td>
                          <td>
                            <small className="text-muted">{v.submittedAt ? new Date(v.submittedAt).toLocaleString() : '—'}</small>
                          </td>
                          <td>
                            <div className="d-flex gap-2">
                              <button
                                className="btn btn-success btn-sm rounded-pill px-3 fw-bold"
                                disabled={processingId === v.userId}
                                onClick={() => openVerifyLandlord(v)}
                              >
                                {processingId === v.userId ? '...' : 'Approve'}
                              </button>
                              <button
                                className="btn btn-outline-danger btn-sm rounded-pill px-3 fw-bold"
                                disabled={processingId === v.userId}
                                onClick={() => openRejectLandlord(v)}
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
          )}

          {/* TAB: USER ACCOUNTS */}
          {activeTab === 'users' && (
            <div className="card border-0 p-4 shadow-sm animate-fade-up" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
              <h4 className="fw-bolder mb-4" style={{ fontFamily: 'Outfit' }}>User Account Moderation</h4>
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
                          <span className="badge rounded-pill bg-light text-secondary border px-3 py-1 text-uppercase fw-bold" style={{ fontSize: '0.75rem' }}>
                            {u.role}
                          </span>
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
                          {String(u.id) === String(user?.id) ? (
                            <span className="badge rounded-pill bg-light text-muted border px-3 py-2">Your account</span>
                          ) : (
                            <button
                              className={`btn btn-sm rounded-pill px-3 fw-bold ${u.active ? 'btn-outline-danger' : 'btn-success text-white'}`}
                              disabled={processingId === u.id}
                              onClick={() => openToggleUser(u)}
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

              {/* Pagination */}
              {userTotalPages > 1 && (
                <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
                  <button className="btn btn-outline-secondary rounded-circle" disabled={userPage === 0} onClick={() => fetchUsers(userPage - 1)} style={{ width: 36, height: 36 }}>
                    <i className="bi bi-chevron-left" />
                  </button>
                  <div className="fw-bold text-muted">
                    Page {userPage + 1} of {userTotalPages}
                  </div>
                  <button className="btn btn-outline-secondary rounded-circle" disabled={userPage === userTotalPages - 1} onClick={() => fetchUsers(userPage + 1)} style={{ width: 36, height: 36 }}>
                    <i className="bi bi-chevron-right" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB: PROPERTY LISTINGS */}
          {activeTab === 'properties' && (
            <div className="card border-0 p-4 shadow-sm animate-fade-up" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
              <h4 className="fw-bolder mb-4" style={{ fontFamily: 'Outfit' }}>Properties Listing Moderation</h4>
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
                          <small className="text-muted"><i className="bi bi-geo-alt me-1" />{[p.city, p.area].filter(Boolean).join(', ') || 'No location'}</small>
                        </td>
                        <td>{p.landlordName || 'N/A'}</td>
                        <td className="fw-bold text-primary">Rs. {Number(p.pricePerMonth).toLocaleString()}</td>
                        <td>
                          <span className={`badge rounded-pill px-3 py-1 fw-bold ${p.adminRejected || !p.active ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'}`}>
                            {p.adminRejected ? 'Rejected' : p.active ? getListingStatusLabel(p.status) : 'Hidden'}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex gap-2">
                            <button
                              className="btn btn-outline-secondary btn-sm rounded-pill px-3 fw-bold"
                              onClick={() => navigate(`/properties/${p.id}`)}
                            >
                              View
                            </button>
                            <button
                              className={`btn btn-sm rounded-pill px-3 fw-bold ${p.adminRejected ? 'btn-success' : 'btn-outline-danger'}`}
                              disabled={processingId === p.id}
                              onClick={() => (p.adminRejected ? openRestoreProperty(p) : openRejectProperty(p))}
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

              {/* Pagination */}
              {propertyTotalPages > 1 && (
                <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
                  <button className="btn btn-outline-secondary rounded-circle" disabled={propertyPage === 0} onClick={() => fetchProperties(propertyPage - 1)} style={{ width: 36, height: 36 }}>
                    <i className="bi bi-chevron-left" />
                  </button>
                  <div className="fw-bold text-muted">
                    Page {propertyPage + 1} of {propertyTotalPages}
                  </div>
                  <button className="btn btn-outline-secondary rounded-circle" disabled={propertyPage === propertyTotalPages - 1} onClick={() => fetchProperties(propertyPage + 1)} style={{ width: 36, height: 36 }}>
                    <i className="bi bi-chevron-right" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB: ALL BOOKINGS */}
          {activeTab === 'bookings' && (
            <div className="card border-0 p-4 shadow-sm animate-fade-up" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
              <h4 className="fw-bolder mb-4" style={{ fontFamily: 'Outfit' }}>Platform Bookings</h4>
              {bookings.length === 0 ? (
                <div className="text-center py-5 text-muted">No bookings found.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle">
                    <thead>
                      <tr>
                        <th>Property</th>
                        <th>Student</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Move-in</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map(b => (
                        <tr key={b.id}>
                          <td>
                            <div className="fw-bold">{b.propertyTitle}</div>
                            <small className="text-muted">{b.roomLabel || 'Whole property'}</small>
                          </td>
                          <td>{b.studentName}</td>
                          <td className="fw-bold text-primary">Rs. {Number(b.bookingAmount || b.totalAmount || 0).toLocaleString()}</td>
                          <td>
                            <span className="badge rounded-pill bg-light text-dark border px-3 py-1 fw-bold">
                              {b.bookingStatus || b.status}
                            </span>
                          </td>
                          <td className="text-muted small">
                            {b.moveInDate ? new Date(b.moveInDate).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {bookingTotalPages > 1 && (
                <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
                  <button className="btn btn-outline-secondary rounded-circle" disabled={bookingPage === 0} onClick={() => fetchBookings(bookingPage - 1)} style={{ width: 36, height: 36 }}>
                    <i className="bi bi-chevron-left" />
                  </button>
                  <div className="fw-bold text-muted">Page {bookingPage + 1} of {bookingTotalPages}</div>
                  <button className="btn btn-outline-secondary rounded-circle" disabled={bookingPage >= bookingTotalPages - 1} onClick={() => fetchBookings(bookingPage + 1)} style={{ width: 36, height: 36 }}>
                    <i className="bi bi-chevron-right" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB: COMPLAINT TICKETS */}
          {activeTab === 'reports' && (
            <div className="card border-0 p-4 shadow-sm animate-fade-up" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
              <h4 className="fw-bolder mb-4" style={{ fontFamily: 'Outfit' }}>Complaint & Reporting Tickets</h4>
              {reports.length === 0 ? (
                <div className="text-center py-5">
                  <i className="bi bi-shield-fill-check text-success fs-1 mb-3" />
                  <h5 className="fw-bold">No complaints pending</h5>
                  <p className="text-muted">Students have not filed any unresolved reports.</p>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {reports.map(r => (
                    <div key={r.id} className="card border p-4 shadow-sm rounded-4" style={{ background: '#f8fafc' }}>
                      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                        <div>
                          <div className="fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                            Report Ticket #{r.id.substring(0, 8)}
                          </div>
                          <h5 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit' }}>{r.reason}</h5>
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
                          <span className="badge rounded-pill bg-warning-subtle text-warning px-3 py-2 fw-bold text-uppercase" style={{ fontSize: '0.75rem' }}>
                            {r.status}
                          </span>
                          <button
                            className="btn btn-success btn-sm rounded-pill px-3 fw-bold"
                            disabled={processingId === r.id}
                            onClick={() => openReportStatus(r, 'APPROVED')}
                          >
                            Uphold
                          </button>
                          <button
                            className="btn btn-outline-secondary btn-sm rounded-pill px-3 fw-bold"
                            disabled={processingId === r.id}
                            onClick={() => openReportStatus(r, 'REJECTED')}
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
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel}
        variant={confirm?.variant}
        loading={!!processingId}
        onCancel={() => { if (!processingId) { setConfirm(null); setRejectNote('') } }}
        onConfirm={runConfirmAction}
      >
        {(confirm?.type === 'REJECT_PROPERTY' || confirm?.type === 'REJECT_LANDLORD') && (
          <div>
            <label className="form-label small fw-bold text-muted text-uppercase">Rejection note (optional)</label>
            <textarea
              className="form-control rounded-3"
              rows={3}
              placeholder="This reason is shown to the user"
              value={rejectNote}
              onChange={e => setRejectNote(e.target.value)}
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  )
}
