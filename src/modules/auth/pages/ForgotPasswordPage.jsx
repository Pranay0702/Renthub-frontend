import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { m as motion } from 'framer-motion'
import { errorMessage } from '@/api/axios'
import { requestPasswordReset } from '@/services/authService'

export default function ForgotPasswordPage() {
  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent]       = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      await requestPasswordReset(email.trim())
      setSent(true)
      notifySuccess('Password reset email sent!')
    } catch (err) {
      notifyError(errorMessage(err, 'Failed to send reset email.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: 'calc(100vh - 65px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem', background: 'var(--bg-main)' }}>
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{ maxWidth: 440 }}
      >
        {!sent ? (
          <>
            <div className="text-center mb-5">
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', border: '1px solid rgba(99,102,241,0.25)' }}>
                <i className="bi bi-lock-fill" style={{ fontSize: '1.5rem', color: 'var(--primary)' }} />
              </div>
              <h1 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.6rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>Forgot your password?</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>No problem. Enter your email and we'll send you a reset link.</p>
            </div>

            <form onSubmit={handleSubmit} id="forgot-password-form">
              <div className="mb-4">
                <label className="form-label">Email Address</label>
                <div className="position-relative">
                  <i className="bi bi-envelope position-absolute" style={{ left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.9rem', pointerEvents: 'none' }} />
                  <input
                    id="forgot-email"
                    type="email"
                    className="form-control"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    placeholder="xxx@example.com"
                    autoComplete="email"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
              </div>
              <button id="forgot-submit" type="submit" className="btn-rh btn-rh-primary w-100 justify-content-center" style={{ padding: '0.85rem', fontSize: '1rem' }} disabled={loading}>
                {loading ? <><span className="spinner-border spinner-border-sm me-2" />Sending...</> : <><i className="bi bi-send-fill me-2" />Send Reset Link</>}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 15 }}>
              <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--success-light)', border: '2px solid var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
                <i className="bi bi-check-lg" style={{ fontSize: '2rem', color: 'var(--success)' }} />
              </div>
            </motion.div>
            <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.5rem', color: 'var(--text-main)', marginBottom: '0.75rem' }}>Check your inbox</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '2rem' }}>
              We've sent a password reset link to <strong style={{ color: 'var(--text-main)' }}>{email}</strong>. Check your spam folder if you don't see it.
            </p>
            <button onClick={() => setSent(false)} className="btn-rh btn-rh-outline w-100 justify-content-center" id="forgot-retry">Send again</button>
          </div>
        )}

        <p className="text-center mt-4 mb-0" style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Remembered it?{' '}
          <Link to="/login" id="forgot-back-login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Back to Sign In</Link>
        </p>
      </motion.div>
    </div>
  )
}