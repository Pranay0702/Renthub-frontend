import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import { sendMessage } from '@/services/messageService'
import Avatar from '@/shared/components/Avatar'
import { notifyError, notifySuccess } from '@/shared/utils/toast'

const MAX_INITIAL = 2

/** A student can send two messages before the landlord answers. */
export default function MessageLandlord({ property, thread, setThread, userId, onClose }) {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const replied = thread.some(m => m.senderId === property.landlordId)
  const count = replied ? 0 : thread.filter(m => m.senderId === userId).length

  const send = async () => {
    if (!text.trim() || count >= MAX_INITIAL) return
    setSending(true)
    try {
      const sent = await sendMessage(property.landlordId, property.id, text.trim())
      setThread(prev => [...prev, sent])
      setText('')
      notifySuccess('Message sent!')
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to send message'))
    } finally { setSending(false) }
  }

  return (
    <div className="dialog-back" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label="Message the landlord">
        <div className="dialog-head">
          <div className="d-flex align-items-center gap-3">
            <Avatar name={property.landlordName} />
            <div>
              <h2>{property.landlordName || 'Landlord'}</h2>
              <span className="muted">{property.title}</span>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><i className="bi bi-x-lg" /></button>
        </div>
        {count >= MAX_INITIAL ? (
          <>
            <p>You have sent {MAX_INITIAL} messages (2/2 sent). You can write again once the landlord replies.</p>
            <button type="button" className="btn-rh btn-rh-primary w-100" onClick={() => navigate('/messages')}>Open messages</button>
          </>
        ) : (
          <>
            <textarea className="form-control" rows={4} maxLength={300} value={text} onChange={e => setText(e.target.value)} autoFocus
              placeholder={count === 0 ? 'Hi! I\'m interested in this property…' : 'One more message before the landlord replies…'}
              onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send() }} />
            <div className="d-flex justify-content-between align-items-center mt-3">
              <span className="muted">{replied ? `${text.length}/300` : `${count}/2 sent before a reply`}</span>
              <button id="btn-send-message" type="button" className="btn-rh btn-rh-primary" onClick={send} disabled={sending || !text.trim()}>
                <i className="bi bi-send" />{sending ? 'Sending...' : 'Send'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
