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
    await api.put('/notifications/read-all')
    fetchNotifs()
  }

  const markRead = async (id) => {
    await api.put(`/notifications/${id}/read`)
    fetchNotifs()
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-border" /></div>

  return (
    <div className="container py-5" style={{ maxWidth: 700 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4 className="fw-bold mb-0">Notifications</h4>
        {notifications.some(n => !n.read) && (
          <button className="btn btn-sm btn-outline-primary" onClick={markAllRead}>
            Mark all as read
          </button>
        )}
      </div>
      {notifications.length === 0 ? (
        <div className="text-center text-muted py-5">
          <i className="bi bi-bell-slash fs-1 d-block mb-3" />
          No notifications yet
        </div>
      ) : notifications.map(n => (
        <div key={n.id}
          onClick={() => !n.read && markRead(n.id)}
          className="card border-0 shadow-sm mb-3 p-3"
          style={{
            borderRadius: 'var(--radius-xl)',
            background: n.read ? 'var(--bg-surface)' : 'var(--primary-light)',
            cursor: n.read ? 'default' : 'pointer',
            borderLeft: n.read ? 'none' : '4px solid var(--primary)'
          }}>
          <div className="d-flex justify-content-between">
            <strong>{n.title}</strong>
            {!n.read && <span className="badge bg-primary" style={{ fontSize: '0.65rem' }}>New</span>}
          </div>
          <p className="text-muted mb-1 mt-1" style={{ fontSize: '0.9rem' }}>{n.message}</p>
          <small className="text-muted">{new Date(n.createdAt).toLocaleString()}</small>
        </div>
      ))}
    </div>
  )
}