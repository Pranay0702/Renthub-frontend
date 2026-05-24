import React from 'react'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
  children,
}) {
  if (!open) return null

  const confirmClass = variant === 'danger' ? 'btn-danger' : variant === 'warning' ? 'btn-warning' : 'btn-primary'

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{ zIndex: 10050, background: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(8px)' }}
      onClick={e => e.target === e.currentTarget && !loading && onCancel?.()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-100 animate-fade-up"
        style={{
          maxWidth: 440,
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border-light)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div className="px-4 pt-4 pb-2">
          <div className="d-flex align-items-center gap-3 mb-2">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-circle"
              style={{
                width: 44,
                height: 44,
                background: variant === 'danger' ? 'var(--danger-light)' : 'var(--primary-light)',
                color: variant === 'danger' ? 'var(--danger)' : 'var(--primary)',
                fontSize: '1.25rem',
              }}
            >
              <i className={`bi ${variant === 'danger' ? 'bi-exclamation-triangle-fill' : 'bi-shield-check'}`} />
            </span>
            <h5 className="fw-bolder mb-0" style={{ fontFamily: 'Outfit', color: 'var(--text-main)' }}>{title}</h5>
          </div>
          <p className="text-muted mb-0 ps-1" style={{ fontSize: '0.95rem', lineHeight: 1.5 }}>{message}</p>
          {children && <div className="mt-3">{children}</div>}
        </div>
        <div className="d-flex gap-2 justify-content-end p-4 pt-3">
          <button type="button" className="btn btn-light rounded-pill px-4 fw-semibold" disabled={loading} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className={`btn ${confirmClass} rounded-pill px-4 fw-bold`} disabled={loading} onClick={onConfirm}>
            {loading ? <><span className="spinner-border spinner-border-sm me-2" />Please wait…</> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
