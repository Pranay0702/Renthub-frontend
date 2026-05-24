import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import { motion } from 'framer-motion'
import api from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'

// ── Password strength ────────────────────────────────────────────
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
const strengthLabels = ['', 'Too weak', 'Fair', 'Good', 'Strong']

// ── Inline field validation ──────────────────────────────────────
const validate = (name, value, form) => {
  switch (name) {
    case 'fullName':
      if (!value.trim()) return 'Name is required'
      if (value.trim().length < 3) return 'Must be at least 3 characters'
      return ''
    case 'email':
      if (!value) return 'Email is required'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter a valid email address'
      return ''
    case 'phone':
      if (!value) return 'Phone is required'
      if (!/^[0-9]{10}$/.test(value.replace(/\s/g, ''))) return 'Enter a valid 10-digit phone number'
      return ''
    case 'password':
      if (!value) return 'Password is required'
      if (value.length < 6) return 'Must be at least 6 characters'
      return ''
    default:
      return ''
  }
}

// ── Benefit list per role ────────────────────────────────────────
const STUDENT_BENEFITS = [
  { icon: 'bi-search', text: 'Advanced search with map & filters' },
  { icon: 'bi-badge-vr-fill', text: '360° virtual tours before visiting' },
  { icon: 'bi-people-fill', text: 'Roommate finder for cost-sharing' },
  { icon: 'bi-shield-fill-check', text: 'Only verified, scam-free listings' },
]
const LANDLORD_BENEFITS = [
  { icon: 'bi-graph-up-arrow', text: 'Reach active students' },
  { icon: 'bi-camera-fill', text: 'Showcase with photos, video & 360°' },
  { icon: 'bi-calendar-check', text: 'Manage bookings from your dashboard' },
  { icon: 'bi-credit-card-fill', text: 'Accept payments via Khalti & eSewa' },
]

// ── Reusable field wrapper with live validation ──────────────────
function Field({ id, label, error, touched, success, children }) {
  return (
    <div style={{ marginBottom: '1.1rem' }}>
      <label htmlFor={id} style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '0.45rem' }}>
        {label}
      </label>
      {children}
      {touched && error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem', fontSize: '0.78rem', color: '#ef4444', fontWeight: 600 }}>
          <i className="bi bi-exclamation-circle-fill" style={{ fontSize: '0.7rem' }} />{error}
        </div>
      )}
      {touched && !error && success && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem', fontSize: '0.78rem', color: '#10b981', fontWeight: 600 }}>
          <i className="bi bi-check-circle-fill" style={{ fontSize: '0.7rem' }} />{success}
        </div>
      )}
    </div>
  )
}

export default function RegisterPage() {
  const [form, setForm]       = useState({ fullName: '', email: '', password: '', phone: '', role: 'STUDENT' })
  const [touched, setTouched] = useState({})
  const [errors, setErrors]   = useState({})
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw]   = useState(false)
  const { login } = useAuth()
  const navigate  = useNavigate()

  const pwStrength = getPwStrength(form.password)
  const benefits = form.role === 'STUDENT' ? STUDENT_BENEFITS : LANDLORD_BENEFITS

  const handleChange = e => {
    const { name, value } = e.target
    setForm(p => ({ ...p, [name]: value }))
    const err = validate(name, value, form)
    setErrors(p => ({ ...p, [name]: err }))
  }

  const handleBlur = e => {
    const { name, value } = e.target
    setTouched(p => ({ ...p, [name]: true }))
    const err = validate(name, value, form)
    setErrors(p => ({ ...p, [name]: err }))
  }

  const getFieldStyle = (name) => {
    if (!touched[name]) return {}
    return errors[name]
      ? { borderColor: '#ef4444', boxShadow: '0 0 0 3px rgba(239,68,68,0.12)' }
      : { borderColor: '#10b981', boxShadow: '0 0 0 3px rgba(16,185,129,0.12)' }
  }

  const handleSubmit = async e => {
    e.preventDefault()
    // Touch all fields
    const allTouched = { fullName: true, email: true, phone: true, password: true }
    setTouched(allTouched)
    const allErrors = {
      fullName: validate('fullName', form.fullName, form),
      email:    validate('email', form.email, form),
      phone:    validate('phone', form.phone, form),
      password: validate('password', form.password, form),
    }
    setErrors(allErrors)
    if (Object.values(allErrors).some(Boolean)) {
      notifyError('Please fix the errors before continuing.')
      return
    }

    setLoading(true)
    try {
      const res = await api.post('/auth/register', form)
      login(res.data.data)
      notifySuccess(`Welcome to RentHub, ${form.fullName.split(' ')[0]}! `)
      navigate(form.role === 'LANDLORD' ? '/landlord/dashboard' : '/student/dashboard')
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please try again.'
      notifyError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper">
      {/* ── Left side panel ── */}
      <div className="auth-side-panel d-none d-md-flex">
        <div style={{ position: 'relative', zIndex: 2 }}>
          <Link to="/" className="rh-brand" style={{ display: 'inline-flex', marginBottom: '3rem', fontSize: '2rem' }}>
            <i className="bi bi-houses-fill me-2" />RentHub
          </Link>
          <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '2.25rem', color: 'white', marginBottom: '1rem', lineHeight: 1.2 }}>
            Join Nepal's #1<br />student rental platform
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '1rem', marginBottom: '2.5rem', lineHeight: 1.7 }}>
            Whether you're looking for a place to live or listing your property. RentHub connects students and landlords seamlessly.
          </p>

          {/* Role benefits list */}
          <div className="d-flex flex-column gap-3">
            {benefits.map(f => (
              <div key={f.text} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className={`bi ${f.icon}`} style={{ color: 'var(--primary)', fontSize: '0.9rem' }} />
                </div>
                <span style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.92rem' }}>{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right form side ── */}
      <div className="auth-form-side" style={{ overflowY: 'auto', padding: '2rem 1.5rem' }}>
        <motion.div
          className="auth-card"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          style={{ maxWidth: 480 }}
        >
          <Link to="/" className="rh-brand d-flex d-md-none justify-content-center mb-4" style={{ fontSize: '1.75rem' }}>
            <i className="bi bi-houses-fill me-2" />RentHub
          </Link>

          <div style={{ marginBottom: '1.75rem' }}>
            <h1 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.75rem', color: 'var(--text-main)', marginBottom: '0.35rem' }}>
              Create your account
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', margin: 0 }}>
              Join multiple students and landlords
            </p>
          </div>

          <form onSubmit={handleSubmit} id="register-form" noValidate>

            {/* Role selector */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '0.65rem' }}>
                I want to...
              </label>
              <div className="role-selector">
                {[
                  { value: 'STUDENT',  icon: 'bi-search',       label: 'Find a Place',  sub: 'Browse rental listings' },
                  { value: 'LANDLORD', icon: 'bi-house-add-fill', label: 'List Property', sub: 'Find great tenants' },
                ].map(r => (
                  <div
                    key={r.value}
                    id={`role-${r.value.toLowerCase()}`}
                    className={`role-option${form.role === r.value ? ' selected' : ''}`}
                    onClick={() => setForm(p => ({ ...p, role: r.value }))}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => e.key === 'Enter' && setForm(p => ({ ...p, role: r.value }))}
                  >
                    <i className={`bi ${r.icon} role-icon`} />
                    <span className="role-label">{r.label}</span>
                    <span className="role-sub">{r.sub}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Full Name */}
            <Field id="register-name" label="Full Name" error={errors.fullName} touched={touched.fullName} success="Looks good!">
              <div style={{ position: 'relative' }}>
                <i className="bi bi-person-fill" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.9rem', zIndex: 2 }} />
                <input
                  id="register-name"
                  type="text"
                  className="form-control"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Ram Bahadur Thapa..."
                  autoComplete="name"
                  style={{ paddingLeft: '2.5rem', ...getFieldStyle('fullName') }}
                />
              </div>
            </Field>

            {/* Email + Phone row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <Field id="register-email" label="Email" error={errors.email} touched={touched.email} success="Valid email!">
                <div style={{ position: 'relative' }}>
                  <i className="bi bi-envelope-fill" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.85rem', zIndex: 2 }} />
                  <input
                    id="register-email"
                    type="email"
                    className="form-control"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="xxx@example.com"
                    autoComplete="email"
                    style={{ paddingLeft: '2.4rem', fontSize: '0.875rem', ...getFieldStyle('email') }}
                  />
                </div>
              </Field>

              <Field id="register-phone" label="Phone" error={errors.phone} touched={touched.phone} success="Valid number!">
                <div style={{ position: 'relative' }}>
                  <i className="bi bi-telephone-fill" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.85rem', zIndex: 2 }} />
                  <input
                    id="register-phone"
                    type="tel"
                    className="form-control"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="98XXXXXXXX"
                    style={{ paddingLeft: '2.4rem', fontSize: '0.875rem', ...getFieldStyle('phone') }}
                  />
                </div>
              </Field>
            </div>

            {/* Password */}
            <Field id="register-password" label="Password" error={errors.password} touched={touched.password} success={pwStrength >= 3 ? 'Strong password!' : undefined}>
              <div style={{ position: 'relative' }}>
                <i className="bi bi-lock-fill" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.9rem', zIndex: 2 }} />
                <input
                  id="register-password"
                  type={showPw ? 'text' : 'password'}
                  className="form-control"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  minLength={6}
                  placeholder="Min. 6 characters"
                  autoComplete="new-password"
                  style={{ paddingLeft: '2.5rem', paddingRight: '2.75rem', ...getFieldStyle('password') }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(p => !p)}
                  style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                  tabIndex={-1}
                >
                  <i className={`bi bi-eye${showPw ? '-slash' : ''}`} style={{ fontSize: '1rem' }} />
                </button>
              </div>

              {/* Password strength bar */}
              {form.password.length > 0 && (
                <div style={{ marginTop: '0.55rem' }}>
                  <div style={{ display: 'flex', gap: '4px', marginBottom: '0.3rem' }}>
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} style={{
                        flex: 1, height: 4, borderRadius: 4,
                        background: i <= pwStrength ? strengthColors[pwStrength] : 'var(--border-subtle)',
                        transition: 'background 0.3s ease'
                      }} />
                    ))}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: strengthColors[pwStrength], fontWeight: 700 }}>
                    {strengthLabels[pwStrength]}
                    {pwStrength < 3 && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> — add uppercase, numbers & symbols</span>}
                  </div>
                </div>
              )}
            </Field>

            <button
              id="register-submit"
              type="submit"
              className="btn-rh btn-rh-primary w-100 justify-content-center"
              style={{ padding: '0.85rem', fontSize: '1rem', marginTop: '0.5rem' }}
              disabled={loading}
            >
              {loading
                ? <><span className="spinner-border spinner-border-sm me-2" />Creating account...</>
                : <><i className="bi bi-person-plus-fill me-2" />Create Account</>
              }
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '1.25rem', marginBottom: 0, fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" id="register-signin-link" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
              Sign In
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
