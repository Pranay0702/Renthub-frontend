import React, { useState, useEffect, useRef, useCallback } from 'react'
import { notifyError } from '@/shared/utils/toast'
import { useNavigate, useLocation } from 'react-router-dom'
import { errorMessage, getFullImageUrl } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { getConversations, getThread, markConversationRead, sendMessage } from '@/services/messageService'
import { initials as getInitials } from '@/shared/utils/format'

const POLL_MS = 5000

const toRow = (c) => ({
  conversationId: c.id,
  propertyId: c.propertyId || null,
  propertyTitle: c.propertyTitle || 'Direct message',
  otherUserId: c.otherUserId,
  otherName: c.otherUserName,
  otherImage: c.otherUserImage,
  lastMessage: c.lastMessage?.content || '',
  unreadCount: c.unreadCount || 0,
})

const sameChat = (a, b) => a && b && a.otherUserId === b.otherUserId && (a.propertyId || null) === (b.propertyId || null)

export default function MessagesPage() {
  const { user }   = useAuth()
  const navigate   = useNavigate()
  const location   = useLocation()
  // Another page can open a chat with someone, even one that has no messages yet.
  const [selected, setSelected]           = useState(location.state?.chat || null)
  const [conversations, setConversations] = useState([])
  const [thread, setThread]               = useState([])
  const [newMsg, setNewMsg]               = useState('')
  const [loading, setLoading]             = useState(true)
  const [sending, setSending]             = useState(false)
  const bottomRef  = useRef(null)
  const menuRef    = useRef(null)
  const inputRef   = useRef(null)
  const [showMenu, setShowMenu]           = useState(false)

  const loadConversations = useCallback(() => getConversations().then(list => {
    const rows = list.map(toRow)
    setConversations(rows)
    // Give an opened chat its conversation id once the server knows about it
    setSelected(prev => (prev && !prev.conversationId && rows.find(r => sameChat(r, prev))) || prev)
  }), [])

  // New messages are fetched every few seconds while this tab is visible
  useEffect(() => {
    loadConversations()
      .catch(err => notifyError(errorMessage(err, 'Failed to load messages')))
      .finally(() => setLoading(false))
    const timer = setInterval(() => { if (!document.hidden) loadConversations().catch(() => {}) }, POLL_MS)
    return () => clearInterval(timer)
  }, [loadConversations])

  const conversationId = selected?.conversationId
  useEffect(() => {
    if (!conversationId) return
    let current = true
    const load = () => getThread(conversationId).then(messages => {
      if (!current) return
      // Keep the same array when nothing changed, so the page does not scroll by itself
      setThread(prev => (prev.length === messages.length && prev.at(-1)?.id === messages.at(-1)?.id ? prev : messages))
      if (messages.some(m => m.receiverId === user.id && !m.read)) {
        markConversationRead(conversationId).then(loadConversations).catch(() => {})
      }
    })
    load().catch(err => { if (current) notifyError(errorMessage(err, 'Failed to load conversation')) })
    const timer = setInterval(() => { if (!document.hidden) load().catch(() => {}) }, POLL_MS)
    return () => { current = false; clearInterval(timer) }
  }, [conversationId, user.id, loadConversations])

  const openChat = (conv) => {
    if (sameChat(conv, selected)) return
    setThread([])
    setShowMenu(false)
    setSelected(conv)
  }

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [thread])

  useEffect(() => {
    const h = e => { if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const handleSend = async e => {
    e.preventDefault()
    if (!newMsg.trim() || !selected) return
    setSending(true)
    try {
      const msg = await sendMessage(selected.otherUserId, selected.propertyId, newMsg.trim())
      setThread(prev => [...prev, msg])
      if (!selected.conversationId && msg.conversationId)
        setSelected(prev => ({ ...prev, conversationId: msg.conversationId }))
      setNewMsg('')
      loadConversations().catch(() => {})
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to send message'))
    } finally { setSending(false) }
  }

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  return (
    <div style={{ background: 'var(--bg-main)', height: 'calc(100vh - 65px)', display: 'flex', flexDirection: 'column' }}>
      {/* Header bar */}
      <div style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-subtle)', padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--text-main)', margin: 0, fontSize: '1.4rem' }}>Messages</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.85rem' }}>{conversations.length} conversation{conversations.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Layout */}
      <div className="messages-layout" style={{ flex: 1, overflow: 'hidden' }}>
        {/* Sidebar */}
        <div className="convo-sidebar custom-scrollbar" id="messages-sidebar">
          {/* Sidebar header */}
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <i className="bi bi-inbox-fill" style={{ color: 'var(--primary)', fontSize: '1rem' }} />
            <span style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>
              Inbox
            </span>
            <span className="badge-rh badge-rh-primary" style={{ marginLeft: 'auto', fontSize: '0.72rem', padding: '2px 8px' }}>
              {conversations.length}
            </span>
          </div>

          {conversations.length === 0 ? (
            <div className="text-center py-5 px-3" style={{ color: 'var(--text-muted)' }}>
              <i className="bi bi-chat-dots d-block mb-3" style={{ fontSize: '2.5rem', opacity: 0.3 }} />
              <p style={{ fontSize: '0.875rem', margin: 0 }}>No conversations yet. {user.role === 'LANDLORD' ? 'Students who write to you will appear here.' : 'Start a chat from any property page.'}</p>
            </div>
          ) : conversations.map(conv => {
            const key = conv.conversationId || `${conv.propertyId}_${conv.otherUserId}`
            const isActive = sameChat(selected, conv)
            return (
              <div
                key={key}
                id={`conv-${key}`}
                className={`convo-item${isActive ? ' active' : ''}`}
                onClick={() => openChat(conv)}
                onKeyDown={e => { if (e.key === 'Enter') openChat(conv) }}
                role="button"
                tabIndex={0}
              >
                <div className="convo-avatar">{conv.otherImage
                  ? <img src={getFullImageUrl(conv.otherImage)} alt={conv.otherName} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                  : getInitials(conv.otherName)}
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{conv.otherName}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{conv.propertyTitle}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{conv.lastMessage || 'No messages yet'}</div>
                </div>
                {conv.unreadCount > 0 && !isActive && (
                  <span className="badge rounded-pill bg-danger align-self-center" aria-label={`${conv.unreadCount} unread`}>{conv.unreadCount}</span>
                )}
              </div>
            )
          })}
        </div>

        {/* Thread area */}
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: 'var(--bg-main)' }}>
          {!selected ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--bg-surface)', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                <i className="bi bi-chat-dots-fill" style={{ fontSize: '1.75rem', color: 'var(--border-medium)' }} />
              </div>
              <p style={{ fontSize: '0.92rem' }}>Select a conversation to start messaging</p>
            </div>
          ) : (
            <>
              {/* Thread header */}
              <div style={{ background: 'var(--bg-surface)', padding: '1rem 1.5rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div className="convo-avatar" style={{ width: 40, height: 40, fontSize: '0.85rem' }}>
                    {selected.otherImage
                      ? <img src={getFullImageUrl(selected.otherImage)} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                      : getInitials(selected.otherName)}
                  </div>
                  <div>
                    <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>{selected.otherName}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <i className={`bi ${selected.propertyId ? 'bi-building' : 'bi-chat-dots'}`} />
                      {selected.propertyTitle || 'Direct message'}
                    </div>
                  </div>
                </div>
                <div ref={menuRef} style={{ position: 'relative' }}>
                  <button
                    className="d-flex align-items-center justify-content-center border-0 rounded-circle"
                    style={{ width: 36, height: 36, background: 'var(--bg-elevated)', color: 'var(--text-muted)', cursor: 'pointer' }}
                    onClick={() => setShowMenu(v => !v)}
                    id="msg-menu-toggle"
                  >
                    <i className="bi bi-three-dots-vertical" style={{ fontSize: '0.9rem' }} />
                  </button>
                  {showMenu && (
                    <div style={{ position: 'absolute', right: 0, top: 44, background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: 'var(--r-lg)', boxShadow: 'var(--shadow-lg)', zIndex: 10, overflow: 'hidden', minWidth: 180 }}>
                      {selected.propertyId && (
                        <button className="dropdown-item d-flex gap-2" onClick={() => navigate(`/properties/${selected.propertyId}`)} id="msg-view-property">
                          <i className="bi bi-house" style={{ color: 'var(--primary)' }} />View property
                        </button>
                      )}
                      <button className="dropdown-item d-flex gap-2" onClick={() => navigate(`/users/${selected.otherUserId}/profile`)}>
                        <i className="bi bi-person" style={{ color: 'var(--primary)' }} />View profile
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', background: 'var(--bg-main)' }} id="messages-thread">
                {thread.length === 0 ? (
                  <div className="text-center my-auto" style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    <i className="bi bi-chat-heart d-block mb-2" style={{ fontSize: '2rem', opacity: 0.3 }} />
                    Say hello! Start the conversation.
                  </div>
                ) : thread.map((msg, i) => {
                  const isMine = msg.senderId === user.id
                  return (
                    <div key={msg.id || i} style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start' }}>
                      {!isMine && (
                        <div className="convo-avatar" style={{ width: 32, height: 32, fontSize: '0.75rem', marginRight: '0.5rem', flexShrink: 0 }}>
                          {getInitials(selected.otherName)}
                        </div>
                      )}
                      <div>
                        <div className={`msg-bubble ${isMine ? 'mine' : 'theirs'}`}>
                          {msg.content || msg.message}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem', textAlign: isMine ? 'right' : 'left', padding: '0 0.25rem' }}>
                          {msg.sentAt ? new Date(msg.sentAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div ref={bottomRef} />
              </div>

              {/* Compose bar */}
              <form onSubmit={handleSend} id="message-compose-form" style={{ padding: '1rem 1.25rem', background: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)', flexShrink: 0, display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <input
                  ref={inputRef}
                  id="message-input"
                  className="form-control"
                  value={newMsg}
                  onChange={e => setNewMsg(e.target.value)}
                  placeholder="Type a message..."
                  maxLength={2000}
                  style={{ borderRadius: 'var(--r-pill)', fontSize: '0.92rem', flex: 1 }}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e) } }}
                />
                <button
                  id="message-send-btn"
                  type="submit"
                  className="btn-rh btn-rh-primary"
                  style={{ padding: '0.6rem 1.1rem', flexShrink: 0, borderRadius: 'var(--r-pill)' }}
                  disabled={sending || !newMsg.trim()}
                >
                  {sending ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-send-fill" />}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
