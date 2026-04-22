import React, { useState, useEffect, useRef } from 'react'
import { toast } from 'react-toastify'
import { useAuth } from '@/modules/auth/context/AuthContext'
import api from '@/api/axios'

const statusColor = s => ({ APPROVED: '#059669', PENDING: '#d97706', REJECTED: '#dc2626', CANCELLED: '#94a3b8' }[s] || '#94a3b8')
const statusBg = s => ({ APPROVED: 'success', PENDING: 'warning', REJECTED: 'danger', CANCELLED: 'secondary' }[s] || 'secondary')

export default function QuickViewPanel({ booking, onClose, onApprove, onReject, updatingId }) {
  const { user } = useAuth()
  const [thread, setThread] = useState([])
  const [newMsg, setNewMsg] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef()

  useEffect(() => {
    if (!booking) { setThread([]); return }
    api.get('/messages/conversation', { params: { propertyId: booking.propertyId, otherUserId: booking.studentId } })
      .then(r => setThread(r.data.data || [])).catch(() => { })
  }, [booking?.id])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [thread])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!newMsg.trim() || !booking) return
    setSending(true)
    try {
      const r = await api.post('/messages', { receiverId: booking.studentId, propertyId: booking.propertyId, content: newMsg.trim() })
      setThread(p => [...p, r.data.data])
      setNewMsg('')
    } catch { toast.error('Failed to send') } finally { setSending(false) }
  }

  const open = !!booking
  const initials = (booking?.studentName || 'S').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0,
        background: 'rgba(15, 23, 42, 0.4)',
        backdropFilter: 'blur(5px)',
        WebkitBackdropFilter: 'blur(5px)',
        zIndex: 1040,
        opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none', transition: 'opacity 0.3s'
      }} />

      {/* Drawer */}
      <div style={{
        position: 'fixed', top: 0, right: 0, height: '100vh', width: 440, maxWidth: '95vw',
        background: 'white', zIndex: 1050, boxShadow: '-8px 0 40px rgba(0,0,0,0.15)',
        transform: open ? 'translateX(0)' : 'translateX(110%)', transition: 'transform 0.35s cubic-bezier(0.4,0,0.2,1)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden'
      }}>
        {booking && <>
          {/* Header */}
          <div className="px-4 py-3 border-bottom d-flex align-items-center justify-content-between" style={{ flexShrink: 0 }}>
            <div>
              <div className="fw-bolder" style={{ fontFamily: 'Outfit', color: 'var(--secondary)', fontSize: '1rem' }}>Quick View</div>
              <div className="text-muted" style={{ fontSize: '0.82rem' }}>{booking.propertyTitle}</div>
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#64748b', cursor: 'pointer' }}>
              <i className="bi bi-x-lg" />
            </button>
          </div>

          {/* Property block */}
          <div className="px-4 py-3 border-bottom" style={{ background: '#f8fafc', flexShrink: 0 }}>
            <span className={`badge bg-${statusBg(booking.status)} rounded-pill px-3 mb-2`}>{booking.status}</span>
            <h5 className="fw-bolder mb-3" style={{ fontFamily: 'Outfit', color: 'var(--secondary)', fontSize: '1.1rem' }}>{booking.propertyTitle}</h5>
            <div className="d-flex flex-column gap-2">
              <div>
                <div className="text-uppercase text-muted fw-bold" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>Location</div>
                <div className="fw-bold" style={{ fontSize: '0.95rem', color: 'var(--secondary)' }}>{booking.propertyAddress}</div>
              </div>
              <div>
                <div className="text-uppercase text-muted fw-bold" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>Move-in Date</div>
                <div className="fw-bold" style={{ fontSize: '0.95rem', color: 'var(--secondary)' }}>{booking.moveInDate}</div>
              </div>
              <div>
                <div className="text-uppercase text-muted fw-bold" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>Requested</div>
                <div className="fw-bold" style={{ fontSize: '0.95rem', color: 'var(--secondary)' }}>{new Date(booking.createdAt).toLocaleDateString()}</div>
              </div>
            </div>
            {booking.status === 'PENDING' && (
              <div className="d-flex gap-2 mt-3">
                <button className="btn btn-success rounded-pill fw-bold flex-fill" disabled={updatingId === booking.id}
                  onClick={() => onApprove(booking.id)}>
                  {updatingId === booking.id ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-check-lg me-1" />Approve</>}
                </button>
                <button className="btn btn-outline-danger rounded-pill fw-bold flex-fill" disabled={updatingId === booking.id}
                  onClick={() => onReject(booking.id)}>
                  <i className="bi bi-x-lg me-1" />Reject
                </button>
              </div>
            )}
          </div>

          {/* Student block */}
          <div className="px-4 py-3 border-bottom d-flex align-items-center gap-3" style={{ flexShrink: 0 }}>
            <div className="rounded-circle text-white fw-bolder d-flex align-items-center justify-content-center flex-shrink-0"
              style={{ width: 48, height: 48, background: 'linear-gradient(135deg,var(--primary),#6366f1)', fontFamily: 'Outfit', fontSize: '1rem' }}>
              {initials}
            </div>
            <div>
              <div className="fw-bold" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>{booking.studentName}</div>
              {booking.studentPhone && <div className="text-muted" style={{ fontSize: '0.83rem' }}><i className="bi bi-telephone-fill me-1 text-primary" />{booking.studentPhone}</div>}
              <div className="text-muted" style={{ fontSize: '0.8rem' }}>Student Applicant</div>
            </div>
          </div>

          {/* Message the student left */}
          {booking.message && (
            <div className="px-4 py-2 border-bottom" style={{ flexShrink: 0 }}>
              <div className="p-3 rounded-3" style={{ background: '#f8fafc', fontSize: '0.88rem', fontStyle: 'italic', color: '#64748b', borderLeft: '3px solid var(--primary)' }}>
                "{booking.message}"
              </div>
            </div>
          )}

          {/* Chat header */}
          <div className="px-4 py-2 border-bottom d-flex align-items-center gap-2" style={{ flexShrink: 0, background: 'var(--bg-main)' }}>
            <i className="bi bi-chat-dots-fill text-primary" />
            <span className="fw-bold" style={{ fontSize: '0.88rem', color: 'var(--secondary)' }}>Chat with Student</span>
          </div>

          {/* Thread */}
          <div className="overflow-auto px-4 py-3 flex-grow-1 custom-scrollbar">
            {thread.length === 0
              ? <div className="text-center text-muted py-4" style={{ fontSize: '0.88rem' }}>No messages yet. Start the conversation below.</div>
              : thread.map((m, i) => {
                const mine = m.senderId === user?.id
                return (
                  <div key={i} className={`d-flex mb-3 ${mine ? 'justify-content-end' : 'justify-content-start'}`}>
                    <div style={{
                      maxWidth: '80%', padding: '10px 14px', borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                      background: mine ? 'var(--primary)' : '#f1f5f9', color: mine ? 'white' : '#1e293b', fontSize: '0.88rem'
                    }}>
                      {m.content}
                      <div style={{ fontSize: '0.7rem', opacity: 0.7, marginTop: 4 }}>
                        {new Date(m.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                )
              })
            }
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="px-4 py-3 border-top d-flex gap-2 align-items-center" style={{ flexShrink: 0 }}>
            <input
              className="form-control rounded-pill border"
              placeholder="Type a message..."
              value={newMsg}
              onChange={e => setNewMsg(e.target.value)}
              style={{ fontSize: '0.9rem' }}
            />
            <button type="submit" className="btn btn-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
              style={{ width: 40, height: 40 }} disabled={sending || !newMsg.trim()}>
              {sending ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-send-fill" style={{ fontSize: '0.85rem' }} />}
            </button>
          </form>
        </>}
      </div>
    </>
  )
}
