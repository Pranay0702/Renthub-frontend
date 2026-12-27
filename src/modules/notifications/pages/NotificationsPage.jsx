import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import {
  deleteAllNotifications, deleteNotification, getNotifications, markAllNotificationsRead, markNotificationRead,
} from '@/services/notificationService'
import { notificationRoute, notificationStyle } from '@/shared/utils/notifications'
import { timeAgo } from '@/shared/utils/dates'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useConfirm } from '@/shared/components/ConfirmProvider'

export default function NotificationsPage() {
  const confirm = useConfirm()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchNotifs = useCallback(() => getNotifications()
    .then(setNotifications)
    .catch(err => notifyError(errorMessage(err, 'Could not load notifications')))
    .finally(() => setLoading(false)), [])

  useEffect(() => { fetchNotifs() }, [fetchNotifs])

  const markRead = async (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    try { await markNotificationRead(id) } catch { fetchNotifs() }
  }

  const markAllRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    try { await markAllNotificationsRead() } catch { notifyError('Failed to mark all read'); fetchNotifs() }
  }

  const deleteOne = async (e, id) => {
    e.stopPropagation()
    try {
      await deleteNotification(id)
      setNotifications(prev => prev.filter(n => n.id !== id))
    } catch {
      notifyError('Failed to delete')
      fetchNotifs()
    }
  }

  const clearAll = async () => {
    if (!await confirm({ title: 'Delete all notifications?', message: 'This cannot be undone.', confirmLabel: 'Delete all', variant: 'danger' })) return
    try {
      await deleteAllNotifications()
      setNotifications([])
      notifySuccess('Notifications deleted')
    } catch {
      notifyError('Failed to clear notifications')
      fetchNotifs()
    }
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-border text-primary" /></div>

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <div className="container page" style={{ maxWidth: 860 }}>
      <header className="page-head">
        <div>
          <h1>Notifications</h1>
          <p>{unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up.'}</p>
        </div>
        <div className="d-flex gap-2">
          {unreadCount > 0 && <button type="button" className="btn-rh btn-rh-outline" onClick={markAllRead}>Mark all read</button>}
          {notifications.length > 0 && <button type="button" className="btn-rh btn-rh-ghost" onClick={clearAll}>Clear all</button>}
        </div>
      </header>

      {notifications.length === 0 ? (
        <div className="panel empty">
          <i className="bi bi-bell" />
          <h3>Nothing here yet</h3>
          <p>Answers to requests, messages and rent reminders will appear here.</p>
        </div>
      ) : (
        <div className="rows">
          {notifications.map(n => {
            const { icon, color, bg } = notificationStyle(n.type)
            const route = notificationRoute(n.type, user?.role)
            const open = () => { if (!n.read) markRead(n.id); if (route) navigate(route) }
            return (
              <div key={n.id} className={`notif-item${n.read ? '' : ' unread'}`} role="button" tabIndex={0} onClick={open} onKeyDown={e => e.key === 'Enter' && e.target === e.currentTarget && open()}>
                <span className="notif-icon" style={{ background: bg, color }}><i className={`bi ${icon}`} /></span>
                <div className="flex-grow-1">
                  <div className={n.read ? '' : 'fw-semibold'}>{n.title}</div>
                  <div style={{ color: 'var(--text-sub)' }}>{n.message}</div>
                  <span className="muted small" title={new Date(n.createdAt).toLocaleString()}>{timeAgo(n.createdAt)}</span>
                </div>
                <button type="button" className="icon-btn" onClick={e => deleteOne(e, n.id)} aria-label={`Delete notification: ${n.title}`}><i className="bi bi-x-lg" /></button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
