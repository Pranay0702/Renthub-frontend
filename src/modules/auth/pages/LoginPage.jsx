import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import api from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'

export default function LoginPage() {
  const [form, setForm]       = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw]   = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.post('/auth/login', form)
      login(res.data.data)
      toast.success(`Welcome back, ${res.data.data.fullName}!`)
      const role = res.data.data.role
      navigate(role === 'LANDLORD' ? '/landlord/dashboard' : role === 'STUDENT' ? '/student/dashboard' : '/')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card animate-fade-up">
        <Link to="/" className="rh-brand text-decoration-none d-flex justify-content-center mb-2">
          <i className="bi bi-houses-fill me-2" />
          RentHub
        </Link>
        <h2 className="text-center mb-2" style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)' }}>Welcome Back</h2>
        <p className="text-center text-muted mb-4" style={{ fontSize: '1.05rem' }}>Enter your credentials to access your account</p>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="form-label">Email Address</label>
            <div className="position-relative">
              <i className="bi bi-envelope position-absolute" style={{ left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="email"
                className="form-control ps-5 py-3"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="you@email.com"
                autoComplete="email"
              />
            </div>
          </div>

          <div className="mb-4 pb-2">
            <label className="form-label d-flex justify-content-between">
              Password
            </label>
            <div className="position-relative">
              <i className="bi bi-lock position-absolute" style={{ left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type={showPw ? 'text' : 'password'}
                className="form-control ps-5 pe-5 py-3"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                placeholder="Enter your password"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPw(p => !p)}
                className="position-absolute border-0 bg-transparent"
                style={{ right: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
              >
                <i className={`bi bi-eye${showPw ? '-slash' : ''}`} style={{ fontSize: '1.1rem' }} />
              </button>
            </div>
          </div>

          <button type="submit" className="btn-rh btn-rh-primary w-100 justify-content-center py-3" style={{ fontSize: '1.1rem' }} disabled={loading}>
            {loading
              ? <><span className="spinner-border spinner-border-sm me-2" />Signing In...</>
              : 'Sign In'
            }
          </button>
        </form>

        <div className="text-center mt-2">
          <Link to="/forgot-password" style={{ fontSize: '0.85rem', color: 'var(--primary)' }}>
            Forgot Password?
          </Link>
        </div>

        <p className="text-center mt-4 mb-0 text-muted" style={{ fontSize: '1rem' }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
            Join RentHub
          </Link>
        </p>
      </div>
    </div>
  )
}
