import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { notifySuccess, notifyError } from '@/shared/utils/toast'
import { motion } from 'framer-motion'
import { errorMessage } from '@/api/axios'
import { login as signIn } from '@/services/authService'
import { useAuth } from '@/modules/auth/context/AuthContext'

const FEATURES = [
  { icon: 'bi-shield-fill-check', text: 'Verified landlords & listings' },
  { icon: 'bi-geo-alt-fill', text: 'Interactive map search' },
  { icon: 'bi-badge-vr-fill', text: '360° virtual room tours' },
  { icon: 'bi-chat-dots-fill', text: 'Direct messaging system' },
]

export default function LoginPage() {
  const [form, setForm]       = useState({ email: '', password: '' })
  const [errors, setErrors]   = useState({})
  const [touched, setTouched] = useState({})
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw]   = useState(false)
  const { login } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()

  const validate = (name, value) => {
    if (name === 'email') {
      if (!value) return 'Email is required'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter a valid email'
    }
    if (name === 'password') {
      if (!value) return 'Password is required'
      if (value.length < 6) return 'At least 6 characters'
    }
    return ''
  }

  const handleChange = e => {
    const { name, value } = e.target
    setForm(p => ({ ...p, [name]: value }))
    if (touched[name]) setErrors(p => ({ ...p, [name]: validate(name, value) }))
  }

  const handleBlur = e => {
    const { name, value } = e.target
    setTouched(p => ({ ...p, [name]: true }))
    setErrors(p => ({ ...p, [name]: validate(name, value) }))
  }

  const getFieldStyle = name => {
    if (!touched[name]) return { paddingLeft: '2.5rem' }
    return errors[name]
      ? { paddingLeft: '2.5rem', borderColor: '#ef4444', boxShadow: '0 0 0 3px rgba(239,68,68,0.12)' }
      : { paddingLeft: '2.5rem', borderColor: '#10b981', boxShadow: '0 0 0 3px rgba(16,185,129,0.12)' }
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const emailErr = validate('email', form.email)
    const pwErr    = validate('password', form.password)
    setTouched({ email: true, password: true })
    setErrors({ email: emailErr, password: pwErr })
    if (emailErr || pwErr) return

    setLoading(true)
    try {
      const account = await signIn({ ...form, email: form.email.trim() })
      login(account)
      notifySuccess(`Welcome back, ${account.fullName}! `)
      const role = account.role
      const from = location.state?.from
      navigate(from ? from.pathname + from.search : role === 'LANDLORD' ? '/landlord/dashboard' : role === 'ADMIN' ? '/admin/dashboard' : '/student/dashboard')
    } catch (err) {
      notifyError(errorMessage(err, 'Invalid email or password'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper">
      {/* Left panel */}
      <div className="auth-side-panel d-none d-md-flex">
        <div style={{ position: 'relative', zIndex: 2 }}>
          <Link to="/" className="rh-brand mb-10" style={{ display: 'inline-flex', marginBottom: '3rem', fontSize: '2rem' }}>
            <i className="bi bi-houses-fill me-2" />RentHub
          </Link>
          <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '2.25rem', color: 'white', marginBottom: '1rem', lineHeight: 1.2 }}>
            Nepal's smartest<br />rental platform
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '1rem', marginBottom: '2.5rem', lineHeight: 1.7 }}>
            Find verified rooms, apartments and hostels across Nepal with real photos, honest prices and instant booking.
          </p>
          <div className="d-flex flex-column gap-3">
            {FEATURES.map(f => (
              <div key={f.text} className="d-flex align-items-center gap-3">
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className={`bi ${f.icon}`} style={{ color: 'var(--primary)', fontSize: '0.9rem' }} />
                </div>
                <span style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.92rem' }}>{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right form side */}
      <div className="auth-form-side">
        <motion.div
          className="auth-card"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Mobile brand */}
          <Link to="/" className="rh-brand d-flex d-md-none justify-content-center mb-4" style={{ fontSize: '1.75rem' }}>
            <i className="bi bi-houses-fill me-2" />RentHub
          </Link>

          <div className="mb-6" style={{ marginBottom: '2rem' }}>
            <h1 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.75rem', color: 'var(--text-main)', marginBottom: '0.4rem' }}>Welcome back</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>Enter your credentials to continue</p>
          </div>

          <form onSubmit={handleSubmit} id="login-form">
            <div className="mb-4">
              <label className="form-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <i className="bi bi-envelope position-absolute" style={{ left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.9rem', pointerEvents: 'none' }} />
                <input
                  id="login-email"
                  type="email"
                  className="form-control"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="xxx@example.com"
                  autoComplete="email"
                  style={getFieldStyle('email')}
                />
              </div>
              {touched.email && errors.email && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem', fontSize: '0.78rem', color: '#ef4444', fontWeight: 600 }}>
                  <i className="bi bi-exclamation-circle-fill" style={{ fontSize: '0.7rem' }} />{errors.email}
                </div>
              )}
              {touched.email && !errors.email && form.email && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem', fontSize: '0.78rem', color: '#10b981', fontWeight: 600 }}>
                  {/* <i className="bi bi-check-circle-fill" style={{ fontSize: '0.7rem' }} />Looks good! */}
                </div>
              )}
            </div>

            <div className="mb-5">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label className="form-label mb-0">Password</label>
                <Link to="/forgot-password" style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 500 }} id="login-forgot">Forgot password?</Link>
              </div>
              <div style={{ position: 'relative' }}>
                <i className="bi bi-lock position-absolute" style={{ left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.9rem', pointerEvents: 'none' }} />
                <input
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  className="form-control"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  style={{ ...getFieldStyle('password'), paddingRight: '2.75rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(p => !p)}
                  style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, lineHeight: 1 }}
                  aria-label="Toggle password"
                  tabIndex={-1}
                >
                  <i className={`bi bi-eye${showPw ? '-slash' : ''}`} style={{ fontSize: '1rem' }} />
                </button>
              </div>
              {touched.password && errors.password && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem', fontSize: '0.78rem', color: '#ef4444', fontWeight: 600 }}>
                  <i className="bi bi-exclamation-circle-fill" style={{ fontSize: '0.7rem' }} />{errors.password}
                </div>
              )}
            </div>

            <button
              id="login-submit"
              type="submit"
              className="btn-rh btn-rh-primary w-100 justify-content-center"
              style={{ padding: '0.85rem', fontSize: '1rem' }}
              disabled={loading}
            >
              {loading
                ? <><span className="spinner-border spinner-border-sm me-2" />Signing in...</>
                : <><i className="bi bi-arrow-right-circle-fill me-2" />Sign In</>
              }
            </button>
          </form>

          <p className="text-center mt-4 mb-0" style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Don't have an account?{' '}
            <Link to="/register" id="login-register-link" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
              Create one free
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
