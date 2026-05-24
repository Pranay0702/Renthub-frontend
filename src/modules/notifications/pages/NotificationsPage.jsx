import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '@/api/axios'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import { useAuth } from '@/modules/auth/context/AuthContext'

export default function NotificationsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchNotifs = () => {
    api.get('/notifications')
      .then(res => setNotifications(res.data.data || []))
      .catch(() => notifyError('Could not load notifications'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchNotifs() }, [])

  const markRead = async (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    try { await api.patch(`/notifications/${id}/read`) } catch { fetchNotifs() }
  }

  const markAllRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    try { await api.patch('/notifications/read-all') } catch { notifyError('Failed to mark all read'); fetchNotifs() }
  }

  const deleteOne = async (e, id) => {
    e.stopPropagation()
    try {
      await api.delete(`/notifications/${id}`)
      setNotifications(prev => prev.filter(n => n.id !== id))
    } catch {
      notifyError('Failed to delete')
      fetchNotifs()
    }
  }

  const clearAll = async () => {
    if (!window.confirm('Delete all notifications permanently?')) return
    try {
      await api.delete('/notifications')
      setNotifications([])
      notifySuccess('Notifications deleted')
    } catch {
      notifyError('Failed to clear notifications')
      fetchNotifs()
    }
  }

  const getRoute = (type) => {
    if (!type) return null
    if (type.startsWith('BOOKING')) return user?.role === 'LANDLORD' ? '/landlord/bookings' : '/student/bookings'
    if (type === 'NEW_MESSAGE') return '/messages'
    return null
  }

  const getIconData = (type, title, message) => {
    const map = {
      BOOKING_REQUEST:   { icon: 'bi-calendar-plus-fill',   color: '#4f46e5', bg: '#e0e7ff' },
      BOOKING_APPROVED:  { icon: 'bi-check-circle-fill',    color: '#059669', bg: '#d1fae5' },
      BOOKING_REJECTED:  { icon: 'bi-x-circle-fill',        color: '#dc2626', bg: '#fee2e2' },
      BOOKING_CANCELLED: { icon: 'bi-dash-circle-fill',     color: '#d97706', bg: '#fef3c7' },
      NEW_MESSAGE:       { icon: 'bi-chat-dots-fill',       color: '#6366f1', bg: '#ede9fe' },
    }
    if (map[type]) return map[type]
    // Fallback by text
    const text = ((title || '') + ' ' + (message || '')).toLowerCase()
    if (text.includes('approv')) return { icon: 'bi-check-circle-fill', color: '#059669', bg: '#d1fae5' }
    if (text.includes('reject') || text.includes('cancel')) return { icon: 'bi-x-circle-fill', color: '#dc2626', bg: '#fee2e2' }
    if (text.includes('message')) return { icon: 'bi-chat-dots-fill', color: '#6366f1', bg: '#ede9fe' }
    return { icon: 'bi-bell-fill', color: '#4f46e5', bg: '#e0e7ff' }
  }

  const formatDate = (d) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

  if (loading) return <div className="spinner-overlay"><div className="spinner-border text-primary" /></div>

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <div className="container py-5 animate-fade-in" style={{ maxWidth: 800 }}>
      {/* Header */}
      <div className="d-flex justify-content-between align-items-start mb-5">
        <div>
          <h2 className="fw-bolder mb-1" style={{ fontFamily: 'Outfit', letterSpacing: '-0.5px', color: 'var(--secondary)' }}>
            <i className="bi bi-bell-fill me-3" style={{ color: 'var(--primary)' }} />Notifications
          </h2>
          <p className="text-muted mb-0">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}` : 'All caught up!'}
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap justify-content-end">
          {unreadCount > 0 && (
            <button className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold" onClick={markAllRead}>
              <i className="bi bi-check2-all me-1" />Mark all read
            </button>
          )}
          {notifications.length > 0 && (
            <button className="btn btn-sm btn-outline-danger rounded-pill px-3 fw-bold" onClick={clearAll}>
              <i className="bi bi-trash me-1" />Clear all
            </button>
          )}
        </div>
      </div>

      <div className="panel p-0 overflow-hidden">
        {notifications.length === 0 ? (
          <div className="text-center py-5">
            <div className="d-inline-flex align-items-center justify-content-center rounded-circle mb-4" style={{ width: 90, height: 90, background: 'var(--primary-light)' }}>
              <i className="bi bi-bell fs-1" style={{ color: 'var(--primary)' }} />
            </div>
            <h5 className="fw-bold mb-2" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>All caught up!</h5>
            <p className="text-muted">You have no notifications right now.</p>
          </div>
        ) : (
          <div className="list-group list-group-flush">
            {notifications.map(n => {
              const { icon, color, bg } = getIconData(n.type, n.title, n.message)
              const route = getRoute(n.type)
              const isClickable = !!route
              return (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.read) markRead(n.id)
                    if (route) navigate(route)
                  }}
                  className="list-group-item p-4 border-bottom d-flex gap-3 align-items-start"
                  style={{
                    cursor: isClickable ? 'pointer' : n.read ? 'default' : 'pointer',
                    background: n.read ? 'transparent' : 'var(--primary-light)',
                    transition: 'background 0.2s',
                    borderColor: 'var(--border-light)',
                  }}
                  onMouseOver={e => { if (isClickable || !n.read) e.currentTarget.style.background = n.read ? '#f8fafc' : '#dbeafe' }}
                  onMouseOut={e => { e.currentTarget.style.background = n.read ? 'transparent' : 'var(--primary-light)' }}
                >
                  <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 48, height: 48, background: bg, color }}>
                    <i className={`bi ${icon} fs-5`} />
                  </div>

                  <div className="flex-grow-1">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <h6 className={`mb-0 fw-bold ${!n.read ? 'text-dark' : 'text-secondary'}`}>{n.title}</h6>
                      <small className="text-muted fw-medium ms-3" style={{ whiteSpace: 'nowrap' }}>{formatDate(n.createdAt)}</small>
                    </div>
                    <p className={`mb-0 ${!n.read ? 'text-dark' : 'text-muted'}`} style={{ fontSize: '0.95rem' }}>{n.message}</p>
                    {isClickable && (
                      <div className="mt-2">
                        <span style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600 }}>
                          <i className="bi bi-arrow-right me-1" />View details
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="d-flex flex-column align-items-end gap-2 flex-shrink-0">
                    {!n.read && <span className="bg-primary rounded-circle" style={{ width: 10, height: 10 }} />}
                    <button type="button" className="btn btn-sm btn-link text-danger p-0" onClick={e => deleteOne(e, n.id)} title="Delete">
                      <i className="bi bi-trash" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

