import React, { useState } from 'react'
import api from '@/api/axios'
import { toast } from 'react-toastify'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post(`/auth/forgot-password?email=${encodeURIComponent(email)}`)
      setSent(true)
    } catch { toast.error('Something went wrong. Try again.') }
    finally { setLoading(false) }
  }

  return (
    <div className="container d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
      <div className="card border-0 shadow-sm p-4" style={{ maxWidth: 420, width: '100%', borderRadius: 'var(--radius-xl)' }}>
        {sent ? (
          <div className="text-center py-3">
            <i className="bi bi-envelope-check fs-1 text-success d-block mb-3" />
            <h5 className="fw-bold">Check your email</h5>
            <p className="text-muted">If that email is registered, you'll receive a reset link shortly.</p>
          </div>
        ) : (
          <>
            <h5 className="fw-bold mb-1">Forgot Password</h5>
            <p className="text-muted mb-4" style={{ fontSize: '0.9rem' }}>Enter your email and we'll send a reset link.</p>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <input type="email" className="form-control" placeholder="Email address"
                  value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <button className="btn btn-primary w-100" disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}