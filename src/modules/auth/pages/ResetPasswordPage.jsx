import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import AuthLayout from '@/modules/auth/components/AuthLayout'
import PasswordStrength from '@/modules/auth/components/PasswordStrength'
import { resetPassword } from '@/services/authService'
import PasswordInput from '@/shared/components/PasswordInput'
import { notifyError } from '@/shared/utils/toast'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    if (password.length < 8) return notifyError('Password must be at least 8 characters')
    setLoading(true)
    try {
      await resetPassword(token, password)
      setDone(true)
    } catch (err) {
      notifyError(errorMessage(err, 'Reset failed. Link may have expired.'))
    } finally { setLoading(false) }
  }

  return (
    <AuthLayout headline="A fresh key for your account." text="Choosing a new password signs you out everywhere else.">
      {done ? (
        <>
          <h1>Password reset!</h1>
          <p className="lead-in">You can sign in with your new password now.</p>
          <Link className="btn-rh btn-rh-primary" to="/login">Sign In</Link>
        </>
      ) : !token ? (
        <>
          <h1>This link is not complete</h1>
          <p className="lead-in">Open the link from the email again, or ask for a new one.</p>
          <Link className="btn-rh btn-rh-primary" to="/forgot-password">Send a new link</Link>
        </>
      ) : (
        <>
          <h1>Set new password</h1>
          <p className="lead-in">Use at least 8 characters.</p>
          <form onSubmit={handleSubmit} id="reset-password-form">
            <div>
              <label className="form-label" htmlFor="reset-password">New password</label>
              <PasswordInput id="reset-password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
              <PasswordStrength password={password} />
            </div>
            <button id="reset-submit" type="submit" className="btn-rh btn-rh-primary w-100 py-3" disabled={loading}>{loading ? 'Saving...' : 'Reset Password'}</button>
          </form>
          <p className="auth-foot"><Link className="link" to="/login" id="reset-back-login">Back to sign in</Link></p>
        </>
      )}
    </AuthLayout>
  )
}
