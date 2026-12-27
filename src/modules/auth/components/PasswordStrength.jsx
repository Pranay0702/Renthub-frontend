import React from 'react'

const COLORS = ['var(--danger)', 'var(--danger)', '#d08a12', 'var(--primary)', 'var(--success)']
const LABELS = ['Too weak', 'Too weak', 'Fair', 'Good', 'Strong']

export default function PasswordStrength({ password }) {
  if (!password) return null
  const score = [password.length >= 8, /[A-Z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length
  return (
    <div className="mt-2">
      <div className="d-flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map(i => <span key={i} className="flex-fill" style={{ height: 5, borderRadius: 5, background: i <= score ? COLORS[score] : 'var(--border-light)' }} />)}
      </div>
      <p className="form-hint" aria-live="polite"><strong style={{ color: COLORS[score] }}>{LABELS[score]}.</strong>{score < 3 && ' Add capital letters, numbers or symbols.'}</p>
    </div>
  )
}
