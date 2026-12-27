import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { notifyError } from '@/shared/utils/toast'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { errorMessage } from '@/api/axios'
import { findThread, sendMessage } from '@/services/messageService'
import { bookingStatus } from '@/shared/utils/bookingStatus'
import { formatDay } from '@/shared/utils/dates'
import Avatar from '@/shared/components/Avatar'

export default function QuickViewPanel({ booking, landlord, onClose, onApprove, onReject, onVacateNotice, updatingId }) {
  const { user } = useAuth()
  const [thread, setThread] = useState([])
  const [newMsg, setNewMsg] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef()

  const otherUserId = landlord ? booking?.studentId : booking?.landlordId
  const otherName = landlord ? booking?.studentName : booking?.landlordName
  const propertyId = booking?.propertyId

  // The parent gives this panel a new key per booking, so the thread always starts empty.
  useEffect(() => {
    if (!propertyId || !otherUserId) return
    let current = true
    findThread(otherUserId, propertyId)
      .then(messages => { if (current) setThread(messages) })
      .catch(() => {})
    return () => { current = false }
  }, [propertyId, otherUserId])

  useEffect(() => { if (thread.length) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [thread])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!newMsg.trim() || !booking) return
    setSending(true)
    try {
      const sent = await sendMessage(otherUserId, propertyId, newMsg.trim())
      setThread(p => [...p, sent])
      setNewMsg('')
    } catch (err) { notifyError(errorMessage(err, 'Failed to send')) } finally { setSending(false) }
  }

  if (!booking) return null

  const status = bookingStatus(booking.status)
  const busy = updatingId === booking.id

  // Rendered on the body: inside the animated page, "fixed" would follow the page instead of the screen
  return createPortal(
    <>
      <div className="drawer-back" onClick={onClose} />
      <aside className="drawer drawer-in" role="dialog" aria-modal="true" aria-label="Booking details">
        <div className="drawer-top">
          <div className="d-flex justify-content-between align-items-start">
            <span className="badge-rh" style={{ background: status.bg, color: status.color }}>{status.label}</span>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><i className="bi bi-x-lg" /></button>
          </div>
          <h2>{booking.propertyTitle}</h2>
          <span className="muted">{booking.propertyAddress}</span>
          <dl className="booking-facts mb-0">
            {booking.roomLabel && <div><dt>Room</dt><dd>{booking.roomLabel}</dd></div>}
            <div><dt>Move in</dt><dd>{formatDay(booking.moveInDate)}</dd></div>
            {booking.leaseEndDate && <div><dt>Lease ends</dt><dd>{formatDay(booking.leaseEndDate)}</dd></div>}
          </dl>
          {booking.activeNotice && <p className="notice mt-3 mb-0">Vacate by <strong>{formatDay(booking.activeNotice.vacateDate)}</strong>. {booking.activeNotice.message}</p>}
          {landlord && booking.status === 'CONFIRMED' && !booking.activeNotice && (
            <button type="button" className="btn-rh btn-rh-outline w-100 mt-3" onClick={() => onVacateNotice(booking)}>Issue vacate notice</button>
          )}
          {landlord && booking.status === 'PENDING' && (
            <div className="d-flex gap-2 mt-3">
              <button type="button" className="btn-rh btn-rh-primary flex-fill" disabled={busy} onClick={() => onApprove(booking.id)}>Approve</button>
              <button type="button" className="btn-rh btn-rh-danger-outline flex-fill" disabled={busy} onClick={() => onReject(booking.id)}>Reject</button>
            </div>
          )}
        </div>

        <div className="drawer-chat">
          <div className="d-flex align-items-center gap-3 mb-3">
            <Avatar name={otherName} image={landlord ? booking.studentImage : null} />
            <div>
              <strong>{otherName}</strong>
              <div className="muted">{landlord && booking.studentPhone ? booking.studentPhone : landlord ? 'Student' : 'Landlord'}</div>
            </div>
          </div>
          {booking.message && <p style={{ color: 'var(--text-sub)' }}>“{booking.message}”</p>}
          {thread.length === 0 && <p className="muted">No messages yet.</p>}
          {thread.map((m, i) => {
            const mine = m.senderId === user?.id
            return (
              <div key={m.id || i} className={`d-flex flex-column mb-3 ${mine ? 'align-items-end' : 'align-items-start'}`}>
                <div className={`msg-bubble ${mine ? 'mine' : 'theirs'}`} style={{ maxWidth: '85%' }}>{m.content}</div>
                <span className="muted small mt-1">{new Date(m.sentAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend}>
          <input className="form-control" aria-label="Message" placeholder={`Write to ${otherName?.split(' ')[0] || 'them'}`} value={newMsg} onChange={e => setNewMsg(e.target.value)} />
          <button type="submit" className="btn-rh btn-rh-primary px-3" aria-label="Send" disabled={sending || !newMsg.trim()}><i className="bi bi-send" /></button>
        </form>
      </aside>
    </>,
    document.body
  )
}
