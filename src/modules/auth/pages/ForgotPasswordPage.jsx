import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import AuthLayout from '@/modules/auth/components/AuthLayout'
import { requestPasswordReset } from '@/services/authService'
import { notifyError } from '@/shared/utils/toast'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      await requestPasswordReset(email.trim())
      setSent(true)
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to send reset email.'))
    } finally { setLoading(false) }
  }

  return (
    <AuthLayout headline="Locked out? It happens." text="We will send you a link to choose a new password.">
      {sent ? (
        <>
          <h1>Check your email</h1>
          <p className="lead-in">If {email} has a RentHub account, a reset link is on its way. Look in your spam folder too.</p>
          <button type="button" className="btn-rh btn-rh-outline" onClick={() => setSent(false)}>Use another email</button>
        </>
      ) : (
        <>
          <h1>Forgot your password?</h1>
          <p className="lead-in">Enter the email you signed up with.</p>
          <form onSubmit={handleSubmit} id="forgot-password-form">
            <div>
              <label className="form-label" htmlFor="forgot-email">Email</label>
              <input id="forgot-email" type="email" className="form-control" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required />
            </div>
            <button id="forgot-submit" type="submit" className="btn-rh btn-rh-primary w-100 py-3" disabled={loading}>{loading ? 'Sending...' : 'Send Reset Link'}</button>
          </form>
        </>
      )}
      <p className="auth-foot"><Link className="link" to="/login">Back to sign in</Link></p>
    </AuthLayout>
  )
}
