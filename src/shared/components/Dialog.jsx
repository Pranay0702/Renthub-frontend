import React, { useEffect, useId, useRef } from 'react'

/** A window over the page. Closes with Escape, the cross or a click outside, unless `busy`. */
export default function Dialog({ title, onClose, busy = false, children }) {
  const titleId = useId()
  const boxRef = useRef(null)
  const close = useRef(null)
  useEffect(() => { close.current = busy ? null : onClose })

  useEffect(() => {
    const opener = document.activeElement
    const onKey = (e) => { if (e.key === 'Escape') close.current?.() }
    boxRef.current?.focus()
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [])

  return (
    <div className="dialog-back" onMouseDown={e => { if (e.target === e.currentTarget) close.current?.() }}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} ref={boxRef}>
        <div className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose} disabled={busy}><i className="bi bi-x-lg" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
