import { post } from './http'

export const login = (credentials) => post('/auth/login', credentials)
export const register = (details) => post('/auth/register', details)
export const requestPasswordReset = (email) => post('/auth/forgot-password', { email })
export const resetPassword = (token, newPassword) => post('/auth/reset-password', { token, newPassword })
