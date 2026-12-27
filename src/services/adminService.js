import { get, getBlob, patch, toPage } from './http'

export const getStats = () => get('/admin/stats')
export const getUsers = (page) => get('/admin/users', { page, size: 10 }).then(toPage)
export const getProperties = (page) => get('/admin/properties', { page, size: 10 }).then(toPage)
export const getBookings = (page) => get('/admin/bookings', { page, size: 15 }).then(toPage)
export const getReports = () => get('/admin/reports').then((r) => r || [])
export const getVerificationRequests = () => get('/admin/verification-requests').then((r) => r || [])
/** Identity documents are private, so they are fetched with the admin's token and never linked directly. */
export const getVerificationDocument = (documentUrl) => getBlob(documentUrl)

export const approveVerification = (userId) => patch(`/admin/users/${userId}/verify`)
export const rejectVerification = (userId, note) => patch(`/admin/users/${userId}/reject`, { note })
export const toggleUserActive = (userId) => patch(`/admin/users/${userId}/toggle-active`)
export const rejectProperty = (id, note) => patch(`/admin/properties/${id}/reject`, { note })
export const restoreProperty = (id) => patch(`/admin/properties/${id}/restore`)
export const resolveReport = (id, status) => patch(`/admin/reports/${id}`, null, { params: { status } })
