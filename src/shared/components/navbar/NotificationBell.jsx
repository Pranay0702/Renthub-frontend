import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNotifications, markNotificationRead } from '@/services/notificationService'
import { notificationRoute, notificationStyle } from '@/shared/utils/notifications'

export default function NotificationBell({ role, unreadCount, onRead }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const boxRef = useRef(null)

  useEffect(() => {
    if (open) getNotifications().then(setNotifications).catch(() => {})
  }, [open])

  useEffect(() => {
    const closeOutside = e => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', closeOutside)
    return () => document.removeEventListener('mousedown', closeOutside)
  }, [])

  const openNotification = (n) => {
    setOpen(false)
    if (!n.read) markNotificationRead(n.id).then(onRead).catch(() => {})
    navigate(notificationRoute(n.type, role) || '/notifications')
  }

  return (
    <div className="position-relative" ref={boxRef}>
      <button
        id="nav-notifications"
        className="position-relative d-flex align-items-center justify-content-center border-0 rounded-circle"
        style={{ width: 40, height: 40, background: 'var(--bg-elevated)', color: 'var(--text-sub)', cursor: 'pointer', flexShrink: 0, transition: 'var(--t-fast)' }}
        onClick={() => setOpen(p => !p)}
        aria-label="Notifications"
        onMouseOver={e => e.currentTarget.style.color = 'var(--text-main)'}
        onMouseOut={e => e.currentTarget.style.color = 'var(--text-sub)'}
      >
        <i className="bi bi-bell-fill" style={{ fontSize: '1rem' }} />
        {unreadCount > 0 && (
          <>
            <span className="position-absolute" style={{ top: 8, right: 8, width: 8, height: 8, background: 'var(--danger)', borderRadius: '50%', border: '1.5px solid var(--bg-base)' }} />
            <span className="position-absolute" style={{ top: 8, right: 8, width: 8, height: 8, background: 'var(--danger)', borderRadius: '50%', opacity: 0.6, animation: 'ping 1.2s infinite' }} />
          </>
        )}
      </button>

      {/* Notif popup */}
      {open && (
        <div className="position-absolute end-0 animate-fade-up" style={{ top: '52px', width: 360, background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: 'var(--r-xl)', boxShadow: 'var(--shadow-xl)', zIndex: 1050, overflow: 'hidden' }}>
          <div className="d-flex justify-content-between align-items-center px-4 py-3" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
            <span style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
              Notifications
              {unreadCount > 0 && <span className="badge-rh badge-rh-danger ms-2" style={{ padding: '2px 8px', fontSize: '0.84rem' }}>{unreadCount}</span>}
            </span>
            <button className="btn-rh btn-rh-ghost" style={{ padding: '0.2rem 0.6rem', fontSize: '0.84rem' }} onClick={() => { setOpen(false); navigate('/notifications') }}>View all</button>
          </div>
          <div style={{ maxHeight: 320, overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div className="text-center py-5" style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                <i className="bi bi-bell-slash d-block mb-2" style={{ fontSize: '2rem', opacity: 0.4 }} />
                No notifications yet
              </div>
            ) : notifications.slice(0, 5).map(n => {
              const ic = notificationStyle(n.type)
              return (
                <div
                  key={n.id}
                  className={`notif-item${n.read ? '' : ' unread'}`}
                  onClick={() => openNotification(n)}
                  style={{ padding: '0.85rem 1.25rem' }}
                >
                  <div className="notif-icon" style={{ background: ic.bg, color: ic.color, width: 36, height: 36, fontSize: '0.9rem' }}>
                    <i className={`bi ${ic.icon}`} />
                  </div>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div style={{ fontSize: '0.83rem', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.title}</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.message}</div>
                  </div>
                  {!n.read && <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: 4 }} />}
                </div>
              )
            })}
          </div>
          <div style={{ padding: '0.75rem 1.25rem', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
            <button className="btn-rh btn-rh-primary w-100" style={{ fontSize: '0.85rem', padding: '0.55rem' }} onClick={() => { setOpen(false); navigate('/notifications') }}>
              <i className="bi bi-bell me-2" />All Notifications
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
