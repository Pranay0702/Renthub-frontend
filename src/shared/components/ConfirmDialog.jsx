import React from 'react'
import Dialog from './Dialog'

/** Asks before doing something. `variant` is "primary" or "danger". */
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', cancelLabel = 'Go back', variant = 'primary', loading = false, onConfirm, onCancel, children }) {
  if (!open) return null
  return (
    <Dialog title={title} onClose={onCancel} busy={loading}>
      <p className="muted">{message}</p>
      {children}
      <div className="d-flex gap-2 justify-content-end mt-4">
        <button type="button" className="btn-rh btn-rh-ghost" disabled={loading} onClick={onCancel}>{cancelLabel}</button>
        <button type="button" data-confirm className={`btn-rh ${variant === 'danger' ? 'btn-rh-danger' : 'btn-rh-primary'}`} disabled={loading} onClick={onConfirm}>
          {loading ? 'Please wait...' : confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}
