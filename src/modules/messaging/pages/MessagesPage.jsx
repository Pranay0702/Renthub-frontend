import React, { useState, useEffect, useRef } from 'react'
import { toast } from 'react-toastify'
import { useNavigate, useLocation } from 'react-router-dom'
import api, { getFullImageUrl } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'

export default function MessagesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [messages, setMessages] = useState([])
  const [conversations, setConversations] = useState([])
  const [selected, setSelected] = useState(null)
  const [thread, setThread] = useState([])
  const [newMsg, setNewMsg] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)
  const menuRef = useRef(null)
  const [showMenu, setShowMenu] = useState(false)

  useEffect(() => {
    api.get('/messages')
      .then(res => {
        const msgs = res.data.data
        setMessages(msgs)
        const convMap = new Map()
        msgs.forEach(m => {
          const otherId = m.senderId === user.id ? m.receiverId : m.senderId
          const otherName = m.senderId === user.id ? m.receiverName : m.senderName
          const otherImage = m.senderId === user.id ? m.receiverImage : m.senderImage
          const key = `${m.propertyId}_${otherId}`
          if (!convMap.has(key)) {
            convMap.set(key, {
              propertyId: m.propertyId,
              propertyTitle: m.propertyTitle,
              otherUserId: otherId,
              otherName,
              otherImage,
              lastMessage: m.content,
              lastTime: m.sentAt,
            })
          }
        })
        let convos = Array.from(convMap.values())
        
        // Inject new conversation from state if needed
        const newConv = location.state?.newConversation
        if (newConv) {
          const key = `${newConv.propertyId}_${newConv.otherUserId}`
          if (!convMap.has(key)) {
            convos = [newConv, ...convos]
          }
          setSelected(newConv)
          // clear state so refresh doesn't keep injecting it if we don't want to, though harmless
          window.history.replaceState({}, document.title)
        }

        setConversations(convos)
      })
      .catch(() => toast.error('Failed to load messages'))
      .finally(() => setLoading(false))
  }, [user.id, location.state])

  useEffect(() => {
    if (!selected) return
    api.get('/messages/conversation', {
      params: { propertyId: selected.propertyId, otherUserId: selected.otherUserId },
    })
      .then(res => setThread(res.data.data))
      .catch(() => toast.error('Failed to load conversation'))
  }, [selected])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [thread])

  // Close 3-dots menu on outside click
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!newMsg.trim() || !selected) return
    setSending(true)
    try {
      const res = await api.post('/messages', {
        receiverId: selected.otherUserId,
        propertyId: selected.propertyId,
        content: newMsg.trim(),
      })
      setThread(prev => [...prev, res.data.data])
      setNewMsg('')
    } catch {
      toast.error('Failed to send message')
    } finally {
      setSending(false)
    }
  }

  if (loading) return (
    <div className="spinner-overlay"><div className="spinner-border" style={{ color: 'var(--primary)', width: '3rem', height: '3rem' }} /></div>
  )

  return (
    <div className="container py-4 animate-fade-up">
      <div className="d-flex justify-content-between align-items-end mb-4">
        <div>
          <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)', marginBottom: '0.2rem' }}>
            Messages
          </h2>
          <p className="text-muted mb-0" style={{ fontSize: '1.05rem' }}>Your active conversations</p>
        </div>
      </div>

      <div className="panel d-flex border-light shadow-md" style={{ borderRadius: 'var(--radius-xl)', overflow: 'hidden', height: '75vh', minHeight: 600 }}>
        {/* Sidebar */}
        <div className="border-end d-flex flex-column bg-light" style={{ width: 340, minWidth: 320, borderColor: 'var(--border-light)' }}>
          <div className="px-4 py-3 bg-white border-bottom" style={{ borderColor: 'var(--border-light)' }}>
            <h5 className="mb-0 fw-bold" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>
              Inbox <span className="badge bg-primary rounded-pill ms-2 shadow-sm">{conversations.length}</span>
            </h5>
          </div>

          <div className="overflow-auto flex-1 h-100 bg-white custom-scrollbar">
            {conversations.length === 0 ? (
              <div className="text-center p-4 py-5 text-muted">
                <div className="mb-3">
                  <i className="bi bi-chat-dots opacity-50" style={{ fontSize: '3rem' }} />
                </div>
                <h6 style={{ fontFamily: 'Outfit', fontWeight: 700 }}>No Conversations</h6>
                <p style={{ fontSize: '0.85rem' }}>Message owners from the property pages.</p>
              </div>
            ) : conversations.map(conv => {
              const key = `${conv.propertyId}_${conv.otherUserId}`
              const isActive = selected?.propertyId === conv.propertyId && selected?.otherUserId === conv.otherUserId
              return (
                <button
                  key={key}
                  className="w-100 text-start border-0 border-bottom"
                  style={{
                    background: isActive ? 'var(--primary-light)' : 'transparent',
                    padding: '1.25rem 1.25rem',
                    transition: 'var(--transition-fast)',
                    borderLeft: isActive ? '4px solid var(--primary)' : '4px solid transparent',
                    borderColor: 'var(--border-light)'
                  }}
                  onClick={() => setSelected(conv)}
                  onMouseOver={e => !isActive && (e.currentTarget.style.background = '#f8fafc')}
                  onMouseOut={e => !isActive && (e.currentTarget.style.background = 'transparent')}
                >
                  <div className="d-flex align-items-center gap-3">
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-sm overflow-hidden"
                      style={{ width: 44, height: 44, background: isActive ? 'linear-gradient(135deg, var(--primary), var(--accent))' : 'var(--secondary)', fontSize: '1.1rem', flexShrink: 0 }}
                    >
                      {conv.otherImage ? <img src={getFullImageUrl(conv.otherImage)} className="w-100 h-100 object-fit-cover" /> : conv.otherName?.charAt(0)}
                    </div>
                    <div className="w-100" style={{ overflow: 'hidden' }}>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <div className="fw-bold text-truncate" style={{ fontSize: '0.95rem', color: isActive ? 'var(--primary-dark)' : 'var(--secondary)' }}>{conv.otherName}</div>
                        <small className="text-muted" style={{ fontSize: '0.75rem' }}>{new Date(conv.lastTime).toLocaleDateString()}</small>
                      </div>
                      <div className="text-truncate" style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600, marginBottom: '2px' }}>
                        <i className="bi bi-building me-1" />{conv.propertyTitle}
                      </div>
                      <div className="text-truncate text-muted" style={{ fontSize: '0.85rem' }}>{conv.lastMessage}</div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Chat window */}
        <div className="d-flex flex-column bg-white h-100" style={{ flex: 1, position: 'relative' }}>
          <div className="position-absolute w-100 h-100 pointer-events-none" style={{ background: 'url("https://www.transparenttextures.com/patterns/cubes.png")', opacity: 0.03, pointerEvents: 'none' }} />

          {!selected ? (
            <div className="flex-fill d-flex align-items-center justify-content-center" style={{ flex: 1 }}>
              <div className="text-center px-4" style={{ maxWidth: 400 }}>
                <div className="mb-4 d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: 100, height: 100, background: 'var(--bg-main)' }}>
                  <i className="bi bi-chat-quote-fill" style={{ fontSize: '3rem', color: '#cbd5e1' }} />
                </div>
                <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)' }}>Your Messages</h4>
                <p className="text-muted" style={{ fontSize: '1.05rem' }}>Select a conversation from the sidebar to view your messages and chat.</p>
              </div>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="px-4 py-3 border-bottom bg-white z-3 position-relative d-flex justify-content-between align-items-center shadow-sm" style={{ borderColor: 'var(--border-light)' }}>
                <div className="d-flex align-items-center gap-3">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-sm overflow-hidden"
                  style={{ width: 44, height: 44, background: 'linear-gradient(135deg, var(--primary), var(--accent))', fontSize: '1.1rem' }}
                >
                  {selected.otherImage ? <img src={getFullImageUrl(selected.otherImage)} className="w-100 h-100 object-fit-cover" /> : selected.otherName?.charAt(0)}
                </div>
                <div>
                  <h5 className="fw-bold mb-0" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>{selected.otherName}</h5>
                  <div className="text-muted d-flex align-items-center gap-2" style={{ fontSize: '0.85rem' }}>
                    <i className="bi bi-building" style={{ color: 'var(--primary)' }} />
                    {selected.propertyTitle}
                  </div>
                </div>
              </div>
                {/* 3-dots custom menu */}
                <div ref={menuRef} style={{ position: 'relative' }}>
                  <button
                    onClick={() => setShowMenu(v => !v)}
                    style={{
                      background: 'transparent', border: 'none', cursor: 'pointer',
                      width: 36, height: 36, borderRadius: '50%', display: 'flex',
                      alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)',
                      fontSize: '1.2rem', transition: 'background 0.15s'
                    }}
                    onMouseOver={e => e.currentTarget.style.background = '#f1f5f9'}
                    onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                    title="Options"
                  >
                    <i className="bi bi-three-dots-vertical" />
                  </button>

                  {showMenu && (
                    <div style={{
                      position: 'absolute', right: 0, top: 44, zIndex: 9999,
                      background: '#fff', borderRadius: 16, minWidth: 220,
                      boxShadow: '0 8px 32px rgba(0,0,0,0.15)', border: '1px solid #f1f5f9',
                      padding: '6px'
                    }}>
                      <button
                        className="w-100 text-start border-0 d-flex align-items-center gap-3 rounded-3 px-3 py-2 fw-medium"
                        style={{ background: 'transparent', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--secondary)' }}
                        onMouseOver={e => e.currentTarget.style.background = '#f8fafc'}
                        onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                        onClick={() => { setShowMenu(false); navigate(`/users/${selected.otherUserId}/profile`) }}
                      >
                        <span style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <i className="bi bi-person-lines-fill" />
                        </span>
                        View User Profile
                      </button>

                      <button
                        className="w-100 text-start border-0 d-flex align-items-center gap-3 rounded-3 px-3 py-2 fw-medium"
                        style={{ background: 'transparent', cursor: 'pointer', fontSize: '0.92rem', color: 'var(--secondary)' }}
                        onMouseOver={e => e.currentTarget.style.background = '#f8fafc'}
                        onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                        onClick={() => { setShowMenu(false); navigate(`/properties/${selected.propertyId}`) }}
                      >
                        <span style={{ width: 32, height: 32, borderRadius: '50%', background: '#e0e7ff', color: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <i className="bi bi-house-door-fill" />
                        </span>
                        View Property
                      </button>

                      <div style={{ height: 1, background: '#f1f5f9', margin: '4px 8px' }} />

                      <button
                        className="w-100 text-start border-0 d-flex align-items-center gap-3 rounded-3 px-3 py-2 fw-medium"
                        style={{ background: 'transparent', cursor: 'pointer', fontSize: '0.92rem', color: '#dc2626' }}
                        onMouseOver={e => e.currentTarget.style.background = '#fff5f5'}
                        onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                        onClick={() => {
                          setShowMenu(false)
                          if (window.confirm(`Delete your conversation with ${selected.otherName}? This will only clear it from your view.`)) {
                            setThread([])
                            setSelected(null)
                            toast.success('Conversation cleared')
                          }
                        }}
                      >
                        <span style={{ width: 32, height: 32, borderRadius: '50%', background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <i className="bi bi-trash-fill" />
                        </span>
                        Delete Chat
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="overflow-auto p-4 z-1 custom-scrollbar" style={{ flex: 1, background: '#f8fafc' }}>
                {thread.length === 0 ? (
                  <div className="text-center text-muted py-5 mt-5">
                    <div className="mb-3"><i className="bi bi-envelope-paper opacity-50 fs-1" /></div>
                    <div style={{ fontSize: '0.95rem' }}>No messages yet. Send a greeting!</div>
                  </div>
                ) : thread.map((msg, index) => {
                  const isMine = msg.senderId === user.id;
                  const prevMsg = index > 0 ? thread[index - 1] : null;
                  const showAvatar = !isMine && (!prevMsg || prevMsg.senderId !== msg.senderId);

                  return (
                    <div key={msg.id} className={`d-flex ${isMine ? 'justify-content-end' : 'justify-content-start'} mb-3`}>
                      <div className="d-flex align-items-end gap-2" style={{ maxWidth: '75%' }}>
                        {showAvatar ? (
                          <div className="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center flex-shrink-0 overflow-hidden border border-white" style={{ width: 28, height: 28, fontSize: '0.7rem', fontWeight: 700 }}>
                            {selected.otherImage ? <img src={getFullImageUrl(selected.otherImage)} className="w-100 h-100 object-fit-cover" /> : selected.otherName.charAt(0)}
                          </div>
                        ) : !isMine ? (
                          <div style={{ width: 28 }} />
                        ) : null}

                        <div
                          className={`shadow-sm`}
                          style={{
                            background: isMine ? 'linear-gradient(135deg, var(--primary), var(--primary-dark))' : 'white',
                            color: isMine ? 'white' : 'var(--secondary)',
                            padding: '0.75rem 1.25rem',
                            borderRadius: '1.25rem',
                            borderBottomRightRadius: isMine ? '0.25rem' : '1.25rem',
                            borderBottomLeftRadius: !isMine ? '0.25rem' : '1.25rem',
                            border: isMine ? 'none' : '1px solid var(--border-light)',
                            fontSize: '0.95rem',
                            lineHeight: 1.5
                          }}
                        >
                          {msg.content}
                          <div className={`mt-1 ${isMine ? 'text-white-50 text-end' : 'text-muted text-start'}`} style={{ fontSize: '0.7rem' }}>
                            {new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="p-3 bg-white z-1 border-top" style={{ borderColor: 'var(--border-light)' }}>
                <form onSubmit={handleSend} className="d-flex align-items-center gap-2 bg-light rounded-pill p-2 border" style={{ borderColor: 'var(--border-light)' }}>
                  <input
                    type="text"
                    className="form-control border-0 bg-transparent shadow-none"
                    placeholder="Type your message..."
                    value={newMsg}
                    onChange={e => setNewMsg(e.target.value)}
                    disabled={sending}
                    autoComplete="off"
                    style={{ fontSize: '1rem' }}
                  />
                  <button
                    type="submit"
                    className="btn-rh btn-rh-primary rounded-pill px-4"
                    disabled={sending || !newMsg.trim()}
                    style={{ padding: '0.6rem 1.5rem' }}
                  >
                    {sending
                      ? <span className="spinner-border spinner-border-sm" />
                      : <><i className="bi bi-send-fill fs-6" /></>}
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
