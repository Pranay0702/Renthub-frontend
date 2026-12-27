import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { errorMessage } from '@/api/axios'
import AuthLayout from '@/modules/auth/components/AuthLayout'
import PasswordStrength from '@/modules/auth/components/PasswordStrength'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { register } from '@/services/authService'
import PasswordInput from '@/shared/components/PasswordInput'
import { notifySuccess, notifyError } from '@/shared/utils/toast'

const RULES = {
  fullName: v => !v.trim() ? 'Name is required' : v.trim().length < 3 ? 'Must be at least 3 characters' : '',
  email: v => !v ? 'Email is required' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? 'Enter a valid email address' : '',
  phone: v => !v ? 'Phone is required' : !/^[0-9]{10}$/.test(v.replace(/\s/g, '')) ? 'Enter a valid 10-digit phone number' : '',
  password: v => !v ? 'Password is required' : v.length < 8 ? 'Must be at least 8 characters' : '',
}

const SIDE = {
  STUDENT: ['Find a room you will want to come home to.', 'See homes on a map, look around in 360° and talk to landlords directly.'],
  LANDLORD: ['Let your rooms to students.', 'Publish photos and tours, answer requests, sign leases and record rent in one place.'],
}

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '', role: 'STUDENT' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from
  const wantsHome = from?.pathname.startsWith('/properties/')

  const handleChange = ({ target: { name, value } }) => {
    setForm(p => ({ ...p, [name]: value }))
    if (errors[name]) setErrors(p => ({ ...p, [name]: RULES[name](value) }))
  }
  const handleBlur = ({ target: { name, value } }) => value && setErrors(p => ({ ...p, [name]: RULES[name](value) }))

  const handleSubmit = async e => {
    e.preventDefault()
    const found = Object.fromEntries(Object.entries(RULES).map(([name, rule]) => [name, rule(form[name])]))
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    setLoading(true)
    try {
      login(await register({ ...form, email: form.email.trim() }))
      notifySuccess(`Welcome to RentHub, ${form.fullName.trim().split(' ')[0]}!`)
      navigate(wantsHome ? from.pathname + from.search : form.role === 'LANDLORD' ? '/landlord/dashboard' : '/student/dashboard')
    } catch (err) {
      notifyError(errorMessage(err, 'Registration failed. Please try again.'))
    } finally { setLoading(false) }
  }

  const field = (name) => ({
    name, id: `register-${name === 'fullName' ? 'name' : name}`, value: form[name], onChange: handleChange, onBlur: handleBlur, 'aria-invalid': Boolean(errors[name]),
  })
  const error = (name) => errors[name] && <p className="form-error">{errors[name]}</p>

  return (
    <AuthLayout headline={SIDE[form.role][0]} text={SIDE[form.role][1]}>
      <h1>Create your account</h1>
      <p className="lead-in">{wantsHome ? 'It is free, and you will go straight back to the home you opened.' : 'Free for students and landlords.'}</p>
      <form onSubmit={handleSubmit} id="register-form" noValidate>
        <div className="role-pick" role="group" aria-label="I want to">
          {[['STUDENT', 'Find a Place', 'I am a student'], ['LANDLORD', 'List Property', 'I am a landlord']].map(([role, label, sub]) => (
            <button key={role} type="button" id={`role-${role.toLowerCase()}`} aria-pressed={form.role === role} onClick={() => setForm(p => ({ ...p, role }))}>
              <strong>{label}</strong><span>{sub}</span>
            </button>
          ))}
        </div>
        <div>
          <label className="form-label" htmlFor="register-name">Full name</label>
          <input {...field('fullName')} type="text" className="form-control" autoComplete="name" />
          {error('fullName')}
        </div>
        <div>
          <label className="form-label" htmlFor="register-email">Email</label>
          <input {...field('email')} type="email" className="form-control" autoComplete="email" />
          {error('email')}
        </div>
        <div>
          <label className="form-label" htmlFor="register-phone">Phone</label>
          <input {...field('phone')} type="tel" className="form-control" autoComplete="tel-national" placeholder="98XXXXXXXX" />
          {error('phone')}
        </div>
        <div>
          <label className="form-label" htmlFor="register-password">Password</label>
          <PasswordInput {...field('password')} autoComplete="new-password" placeholder="At least 8 characters" />
          <PasswordStrength password={form.password} />
          {error('password')}
        </div>
        <button id="register-submit" type="submit" className="btn-rh btn-rh-primary w-100 py-3" disabled={loading}>{loading ? 'Creating account...' : 'Create Account'}</button>
      </form>
      <p className="auth-foot">Already have an account? <Link className="link" to="/login" state={location.state} id="register-signin-link">Sign in</Link></p>
    </AuthLayout>
  )
}
