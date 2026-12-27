import { del, get, patch } from './http'

export const getNotifications = () => get('/notifications').then((r) => r || [])
export const getUnreadNotificationCount = () => get('/notifications/unread-count').then((n) => n || 0)
export const markNotificationRead = (id) => patch(`/notifications/${id}/read`)
export const markAllNotificationsRead = () => patch('/notifications/read-all')
export const deleteNotification = (id) => del(`/notifications/${id}`)
export const deleteAllNotifications = () => del('/notifications')
