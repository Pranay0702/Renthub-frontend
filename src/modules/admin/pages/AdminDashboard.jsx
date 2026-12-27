import React, { useState, useEffect, useCallback } from 'react'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import { errorMessage } from '@/api/axios'
import * as adminService from '@/services/adminService'
import { useAuth } from '@/modules/auth/context/AuthContext'
import ConfirmDialog from '@/shared/components/ConfirmDialog'
import BookingsTab from '../components/BookingsTab'
import ListingsTab from '../components/ListingsTab'
import OverviewTab from '../components/OverviewTab'
import ReportsTab from '../components/ReportsTab'
import UsersTab from '../components/UsersTab'
import VerificationsTab from '../components/VerificationsTab'

export default function AdminDashboard() {
  const { user } = useAuth()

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
    <div className="container page">
      <header className="page-head">
        <div>
          <h1>System Administration</h1>
          <p>Check identities, listings, accounts and complaints.</p>
        </div>
      </header>

      <div>
        <div className="tabs" role="tablist">
          {[['overview', 'System Overview'], ['verifications', 'Verifications', verifications.length], ['users', 'User Accounts'], ['properties', 'Property Listings'], ['bookings', 'All Bookings'], ['reports', 'Complaint Tickets', reports.length]].map(([key, label, count]) => (
            <button key={key} type="button" role="tab" aria-selected={activeTab === key} onClick={() => setActiveTab(key)}>
              {label}{count > 0 && <span className="badge-rh badge-rh-warning ms-2 py-0">{count}</span>}
            </button>
          ))}
        </div>

        {/* TAB CONTENTS */}
        <div>
          {activeTab === 'overview' && stats && (
            <OverviewTab stats={stats} verificationCount={verifications.length} onOpen={setActiveTab} />
          )}
          {activeTab === 'verifications' && (
            <VerificationsTab verifications={verifications} processingId={processingId} onOpenDocument={openDocument}
              onApprove={openVerifyLandlord} onReject={openRejectLandlord} />
          )}
          {activeTab === 'users' && (
            <UsersTab users={users} myId={user?.id} processingId={processingId} onToggle={openToggleUser}
              page={userPage} totalPages={userTotalPages} onPage={fetchUsers} />
          )}
          {activeTab === 'properties' && (
            <ListingsTab properties={properties} processingId={processingId} onReject={openRejectProperty} onRestore={openRestoreProperty}
              page={propertyPage} totalPages={propertyTotalPages} onPage={fetchProperties} />
          )}
          {activeTab === 'bookings' && (
            <BookingsTab bookings={bookings} page={bookingPage} totalPages={bookingTotalPages} onPage={fetchBookings} />
          )}
          {activeTab === 'reports' && <ReportsTab reports={reports} processingId={processingId} onDecide={openReportStatus} />}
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
            <label className="form-label small fw-bold text-muted">Rejection note (optional)</label>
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
