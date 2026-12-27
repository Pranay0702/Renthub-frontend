import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import AuthLayout from '@/modules/auth/components/AuthLayout'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { login as signIn } from '@/services/authService'
import PasswordInput from '@/shared/components/PasswordInput'
import { notifySuccess, notifyError } from '@/shared/utils/toast'

const validate = (name, value) => {
  if (name === 'email') {
    if (!value) return 'Email is required'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return 'Enter a valid email'
  }
  return name === 'password' && !value ? 'Password is required' : ''
}

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from
  const wantsHome = from?.pathname.startsWith('/properties/')

  const handleChange = ({ target: { name, value } }) => {
    setForm(p => ({ ...p, [name]: value }))
    if (errors[name]) setErrors(p => ({ ...p, [name]: validate(name, value) }))
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const found = { email: validate('email', form.email), password: validate('password', form.password) }
    setErrors(found)
    if (found.email || found.password) return
    setLoading(true)
    try {
      const account = await signIn({ ...form, email: form.email.trim() })
      login(account)
      notifySuccess(`Welcome back, ${account.fullName}!`)
      navigate(from ? from.pathname + from.search : `/${account.role.toLowerCase()}/dashboard`)
    } catch (err) {
      notifyError(errorMessage(err, 'Invalid email or password'))
    } finally { setLoading(false) }
  }

  return (
    <AuthLayout headline="Good to see you again." text="Your bookings, messages and saved homes are where you left them.">
      <h1>Welcome back</h1>
      <p className="lead-in">{wantsHome ? 'Sign in to see this home. You will go straight back to it.' : 'Sign in to your RentHub account.'}</p>
      <form onSubmit={handleSubmit} id="login-form" noValidate>
        <div>
          <label className="form-label" htmlFor="login-email">Email</label>
          <input id="login-email" type="email" name="email" className="form-control" value={form.email} onChange={handleChange} autoComplete="email" aria-invalid={Boolean(errors.email)} />
          {errors.email && <p className="form-error">{errors.email}</p>}
        </div>
        <div>
          <div className="d-flex justify-content-between">
            <label className="form-label" htmlFor="login-password">Password</label>
            <Link className="link" to="/forgot-password" id="login-forgot">Forgot password?</Link>
          </div>
          <PasswordInput id="login-password" name="password" value={form.password} onChange={handleChange} autoComplete="current-password" aria-invalid={Boolean(errors.password)} />
          {errors.password && <p className="form-error">{errors.password}</p>}
        </div>
        <button id="login-submit" type="submit" className="btn-rh btn-rh-primary w-100 py-3" disabled={loading}>{loading ? 'Signing in...' : 'Sign In'}</button>
      </form>
      <p className="auth-foot">New to RentHub? <Link className="link" to="/register" state={location.state} id="login-register-link">Create an account</Link></p>
    </AuthLayout>
  )
}
