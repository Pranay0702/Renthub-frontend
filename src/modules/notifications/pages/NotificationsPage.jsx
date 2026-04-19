import React, { useState, useEffect } from 'react'
import api from '@/api/axios'
import { toast } from 'react-toastify'

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchNotifs = () => {
    api.get('/notifications')
      .then(res => setNotifications(res.data.data))
      .catch(() => toast.error('Could not load notifications'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchNotifs() }, [])

  const markAllRead = async () => {
    // Optimistic update
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    try {
      await api.put('/notifications/read-all')
    } catch (err) {
      toast.error('Failed to mark all as read')
      fetchNotifs() // Revert on failure
    }
  }

  const markRead = async (id) => {
    // Optimistic update
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    try {
      await api.put(`/notifications/${id}/read`)
    } catch (err) {
      fetchNotifs() // Revert on failure
    }
  }

  // Helper to format date to "Apr 16, 9:30 AM"
  const formatDate = (dateString) => {
    const d = new Date(dateString)
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  }

  // Helper to get correct icon and color based on content (assuming basic matching since notification type field might not exist)
  const getIconData = (title, message) => {
    const text = (title + " " + message).toLowerCase()
    if (text.includes('approv')) return { icon: 'bi-check-circle-fill', color: 'text-success', bg: 'bg-success-subtle' }
    if (text.includes('reject') || text.includes('decline') || text.includes('cancel')) return { icon: 'bi-x-circle-fill', color: 'text-danger', bg: 'bg-danger-subtle' }
    if (text.includes('message') || text.includes('chat')) return { icon: 'bi-chat-dots-fill', color: 'text-primary', bg: 'bg-primary-subtle' }
    return { icon: 'bi-bell-fill', color: 'text-primary', bg: 'bg-primary-subtle' } // Default
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-border text-primary" /></div>

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <div className="container py-5 animate-fade-in" style={{ maxWidth: 800 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1" style={{ color: 'var(--secondary)' }}>Notifications</h3>
          <p className="text-muted mb-0">You have {unreadCount} unread notification{unreadCount !== 1 && 's'}</p>
        </div>
        {unreadCount > 0 && (
          <button className="btn-rh btn-rh-outline-primary px-3 py-2 rounded-pill" onClick={markAllRead}>
            <i className="bi bi-check2-all me-2" />
            Mark all as read
          </button>
        )}
      </div>

      <div className="panel p-0 overflow-hidden">
        {notifications.length === 0 ? (
          <div className="text-center py-5 animate-scale-in">
            <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-light mb-3" style={{ width: 80, height: 80 }}>
              <i className="bi bi-bell text-muted fs-1 position-relative" style={{ animation: 'ring 2s infinite ease-in-out' }} />
            </div>
            <h5 className="fw-bold" style={{ color: 'var(--secondary)' }}>All caught up!</h5>
            <p className="text-muted mb-0">You have no new notifications right now.</p>
          </div>
        ) : (
          <div className="list-group list-group-flush">
            {notifications.map(n => {
              const { icon, color, bg } = getIconData(n.title, n.message)
              return (
                <div 
                  key={n.id}
                  onClick={() => !n.read && markRead(n.id)}
                  className={`list-group-item p-4 border-bottom d-flex gap-3 align-items-start ${n.read ? 'bg-transparent' : ''}`}
                  style={{
                    cursor: n.read ? 'default' : 'pointer',
                    background: n.read ? 'transparent' : 'var(--primary-light)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div className={`rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 ${bg} ${color}`} style={{ width: 48, height: 48 }}>
                    <i className={`bi ${icon} fs-5`} />
                  </div>
                  
                  <div className="flex-grow-1">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <h6 className={`mb-0 fw-bold ${!n.read ? 'text-dark' : 'text-secondary'}`}>
                        {n.title}
                      </h6>
                      <small className="text-muted fw-medium ms-3 whitespace-nowrap">
                        {formatDate(n.createdAt)}
                      </small>
                    </div>
                    <p className={`mb-0 ${!n.read ? 'text-dark' : 'text-muted'}`} style={{ fontSize: '0.95rem' }}>
                      {n.message}
                    </p>
                  </div>
                  
                  {!n.read && (
                    <div className="ms-2 d-flex align-items-center mt-2">
                      <span className="bg-primary rounded-circle" style={{ width: 10, height: 10 }} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}