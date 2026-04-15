import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import api from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '', role: 'STUDENT' })
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw]   = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.post('/auth/register', form)
      login(res.data.data)
      toast.success('Account created successfully!')
      navigate(form.role === 'LANDLORD' ? '/landlord/dashboard' : '/student/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper py-5">
      <div className="auth-card animate-fade-up">
        <Link to="/" className="rh-brand text-decoration-none d-flex justify-content-center mb-2">
          <i className="bi bi-houses-fill me-2" />
          RentHub
        </Link>
        <h2 className="text-center mb-2" style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)' }}>Create Account</h2>
        <p className="text-center text-muted mb-4" style={{ fontSize: '1.05rem' }}>Join the largest rental community</p>

        <form onSubmit={handleSubmit}>
          {/* Role selector */}
          <div className="mb-4 pb-2">
            <label className="form-label mb-3">I am looking to...</label>
            <div className="role-selector">
              {[
                { value: 'STUDENT', icon: 'bi-search', label: 'Rent a Place', sub: 'Find your next home' },
                { value: 'LANDLORD', icon: 'bi-house-add-fill', label: 'List Property', sub: 'Find verified tenants' },
              ].map(r => (
                <div
                  key={r.value}
                  className={`role-option ${form.role === r.value ? 'selected' : ''}`}
                  onClick={() => setForm(p => ({ ...p, role: r.value }))}
                >
                  <div className="role-icon"><i className={`bi ${r.icon}`} /></div>
                  <div className="role-label">{r.label}</div>
                  <div className="role-sub">{r.sub}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-control py-2"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              required
              placeholder="e.g. John Doe"
              autoComplete="name"
            />
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-control py-2"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="you@email.com"
                autoComplete="email"
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-control py-2"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                required
                placeholder="98XXXXXXXX"
              />
            </div>
          </div>

          <div className="mb-4 pb-2">
            <label className="form-label">Password</label>
            <div className="position-relative">
              <input
                type={showPw ? 'text' : 'password'}
                className="form-control pe-5 py-2"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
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
              ? <><span className="spinner-border spinner-border-sm me-2" />Creating Account...</>
              : 'Create Account'
            }
          </button>
        </form>

        <p className="text-center mt-4 mb-0 text-muted" style={{ fontSize: '1rem' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}
