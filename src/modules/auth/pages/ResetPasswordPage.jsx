import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { m as motion } from 'framer-motion'
import { errorMessage } from '@/api/axios'
import { resetPassword } from '@/services/authService'

const getPwStrength = pw => {
  if (!pw) return 0
  let s = 0
  if (pw.length >= 8) s++
  if (/[A-Z]/.test(pw)) s++
  if (/[0-9]/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  return s
}
const strengthColors = ['', '#ef4444', '#f59e0b', '#06b6d4', '#10b981']
const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong']

export default function ResetPasswordPage() {
  const [searchParams]          = useSearchParams()
  const token                   = searchParams.get('token') || ''
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [loading, setLoading]   = useState(false)
  const [done, setDone]         = useState(false)
  const navigate                = useNavigate()
  const pwStrength              = getPwStrength(password)

  const handleSubmit = async e => {
    e.preventDefault()
    if (password.length < 8) { notifyError('Password must be at least 8 characters'); return }
    setLoading(true)
    try {
      await resetPassword(token, password)
      setDone(true)
      notifySuccess('Password reset successfully!')
      setTimeout(() => navigate('/login'), 2500)
    } catch (err) {
      notifyError(errorMessage(err, 'Reset failed. Link may have expired.'))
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
        {!done ? (
          <>
            <div className="text-center mb-5">
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', border: '1px solid rgba(99,102,241,0.25)' }}>
                <i className="bi bi-key-fill" style={{ fontSize: '1.5rem', color: 'var(--primary)' }} />
              </div>
              <h1 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.6rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>Set new password</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>Choose a strong password for your account.</p>
            </div>

            <form onSubmit={handleSubmit} id="reset-password-form">
              <div className="mb-4">
                <label className="form-label">New Password</label>
                <div className="position-relative">
                  <input
                    id="reset-password"
                    type={showPw ? 'text' : 'password'}
                    className="form-control"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="Min. 8 characters"
                    autoComplete="new-password"
                    style={{ paddingRight: '2.75rem' }}
                  />
                  <button type="button" onClick={() => setShowPw(p => !p)} className="position-absolute border-0 bg-transparent"
                    style={{ right: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}>
                    <i className={`bi bi-eye${showPw ? '-slash' : ''}`} style={{ fontSize: '1rem' }} />
                  </button>
                </div>
                {password.length > 0 && (
                  <div className="mt-2">
                    <div className="pw-strength-bar">
                      <div className="pw-strength-fill" style={{ width: `${(pwStrength / 4) * 100}%`, background: strengthColors[pwStrength] }} />
                    </div>
                    <div style={{ fontSize: '0.75rem', color: strengthColors[pwStrength], marginTop: '0.3rem', fontWeight: 600 }}>
                      {strengthLabels[pwStrength]}
                    </div>
                  </div>
                )}
              </div>
              <button id="reset-submit" type="submit" className="btn-rh btn-rh-primary w-100 justify-content-center" style={{ padding: '0.85rem', fontSize: '1rem' }} disabled={loading}>
                {loading ? <><span className="spinner-border spinner-border-sm me-2" />Saving...</> : <><i className="bi bi-check-circle-fill me-2" />Reset Password</>}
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
            <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.5rem', color: 'var(--text-main)', marginBottom: '0.75rem' }}>Password reset!</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>Redirecting you to sign in...</p>
          </div>
        )}

        <p className="text-center mt-4 mb-0" style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          <Link to="/login" id="reset-back-login" style={{ color: 'var(--primary)', fontWeight: 600 }}>← Back to Sign In</Link>
        </p>
      </motion.div>
    </div>
  )
}