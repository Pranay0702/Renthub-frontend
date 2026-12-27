import React, { useState } from 'react'
import { errorMessage, TOKEN_KEY } from '@/api/axios'
import { changePassword } from '@/services/userService'
import PasswordInput from '@/shared/components/PasswordInput'
import { notifyError, notifySuccess } from '@/shared/utils/toast'

const EMPTY = { current: '', next: '', confirm: '' }

export default function SecuritySection() {
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))
  const mismatch = form.confirm && form.confirm !== form.next

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.next.length < 8) return notifyError('Password must be at least 8 characters')
    if (form.next !== form.confirm) return notifyError('Passwords do not match')
    setSaving(true)
    try {
      // Changing the password signs out every other device; this one continues with the new token
      const { token } = await changePassword(form.current, form.next)
      localStorage.setItem(TOKEN_KEY, token)
      notifySuccess('Password changed!')
      setForm(EMPTY)
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to change password'))
    } finally { setSaving(false) }
  }

  return (
    <section className="block">
      <div className="block-head"><h2>Change password</h2></div>
      <p className="muted">Changing it signs you out on every other device.</p>
      <form onSubmit={handleSubmit} style={{ maxWidth: 420 }}>
        <div className="mb-3">
          <label className="form-label" htmlFor="pw-current">Current password</label>
          <PasswordInput id="pw-current" autoComplete="current-password" value={form.current} onChange={set('current')} required />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="pw-next">New password</label>
          <PasswordInput id="pw-next" autoComplete="new-password" value={form.next} onChange={set('next')} required />
          <p className="form-hint">At least 8 characters.</p>
        </div>
        <div className="mb-4">
          <label className="form-label" htmlFor="pw-confirm">New password again</label>
          <PasswordInput id="pw-confirm" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required />
          {mismatch && <p className="form-error">Passwords do not match</p>}
        </div>
        <button type="submit" className="btn-rh btn-rh-primary" disabled={saving || Boolean(mismatch)}>{saving ? 'Saving...' : 'Update Password'}</button>
      </form>
    </section>
  )
}
