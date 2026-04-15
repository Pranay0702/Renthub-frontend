import React, { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import api from '@/api/axios'
import { toast } from 'react-toastify'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password.length < 6) return toast.error('Password must be at least 6 characters')
    setLoading(true)
    try {
      await api.post(`/auth/reset-password?token=${token}&newPassword=${encodeURIComponent(password)}`)
      toast.success('Password reset! Please log in.')
      navigate('/login')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired link.')
    } finally { setLoading(false) }
  }

  return (
    <div className="container d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
      <div className="card border-0 shadow-sm p-4" style={{ maxWidth: 420, width: '100%', borderRadius: 'var(--radius-xl)' }}>
        <h5 className="fw-bold mb-4">Reset Password</h5>
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <input type="password" className="form-control" placeholder="New password (min 6 chars)"
              value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <button className="btn btn-primary w-100" disabled={loading}>
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  )
}