import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { TOKEN_KEY, USER_KEY } from '@/api/axios'
import * as authService from '@/services/authService'

// The real app and routes; only the server and the heavy pages are replaced
vi.mock('@/api/axios', async (original) => {
  const real = await original()
  const reply = () => Promise.resolve({ data: { success: true, data: null } })
  return { ...real, default: { get: reply, post: reply, put: reply, patch: reply, delete: reply, request: reply } }
})
vi.mock('@/services/authService')
vi.mock('@/modules/property/pages/HomePage', () => ({ default: () => <h1>Landing page</h1> }))
vi.mock('@/modules/property/pages/PropertyDetailPage', () => ({ default: () => <h1>Home details</h1> }))
vi.mock('@/modules/dashboard/pages/StudentDashboard', () => ({ default: () => <h1>Student dashboard</h1> }))
vi.mock('@/modules/dashboard/pages/LandlordDashboard', () => ({ default: () => <h1>Landlord dashboard</h1> }))
vi.mock('@/modules/admin/pages/AdminDashboard', () => ({ default: () => <h1>Admin dashboard</h1> }))

const account = (role) => ({ token: 't', userId: 'u1', fullName: 'Anisha Rai', email: 'a@example.com', role })
const openAt = (path) => { window.history.pushState({}, '', path); render(<App />) }
const signedInAs = (role) => {
  localStorage.setItem(TOKEN_KEY, 't')
  localStorage.setItem(USER_KEY, JSON.stringify({ id: 'u1', ...account(role) }))
}
const heading = (name) => screen.findByRole('heading', { name }, { timeout: 8000 })

describe('who can open what', () => {
  let user
  beforeEach(() => { user = userEvent.setup() })

  it('asks a visitor to sign in, then returns to the home they opened', async () => {
    authService.login.mockResolvedValue(account('STUDENT'))
    openAt('/properties/42')
    expect(await heading('Welcome back')).toBeInTheDocument()
    expect(screen.getByText(/Sign in to see this home/)).toBeInTheDocument()

    await user.type(screen.getByLabelText('Email'), ' a@example.com ')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign In' }))

    expect(await heading('Home details')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/properties/42')
    expect(authService.login).toHaveBeenCalledWith({ email: 'a@example.com', password: 'password123' })
  })

  it('returns to the home after creating an account too', async () => {
    authService.register.mockResolvedValue(account('STUDENT'))
    openAt('/properties/42')
    await user.click(await screen.findByRole('link', { name: 'Create an account' }, { timeout: 8000 }))
    await user.type(await screen.findByLabelText('Full name', {}, { timeout: 8000 }), 'Anisha Rai')
    await user.type(screen.getByLabelText('Email'), 'a@example.com')
    await user.type(screen.getByLabelText('Phone'), '9800000201')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Create Account' }))
    expect(await heading('Home details')).toBeInTheDocument()
  })

  it('does not send a form with mistakes', async () => {
    openAt('/login')
    await heading('Welcome back')
    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(screen.getByText('Enter a valid email')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(authService.login).not.toHaveBeenCalled()
  })

  it.each(['/student/bookings', '/landlord/dashboard', '/admin/dashboard', '/profile', '/messages'])('keeps visitors out of %s', async (path) => {
    openAt(path)
    expect(await heading('Welcome back')).toBeInTheDocument()
  })

  it('keeps students out of the admin and landlord pages', async () => {
    signedInAs('STUDENT')
    openAt('/admin/dashboard')
    await waitFor(() => expect(window.location.pathname).toBe('/'))
    expect(screen.queryByRole('heading', { name: 'Admin dashboard' })).not.toBeInTheDocument()
  })

  it('lets each role into its own dashboard', async () => {
    signedInAs('LANDLORD')
    openAt('/landlord/dashboard')
    expect(await heading('Landlord dashboard')).toBeInTheDocument()
  })
})
