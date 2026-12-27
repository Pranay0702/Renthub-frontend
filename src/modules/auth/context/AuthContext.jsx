import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { clearSession, SESSION_EXPIRED_EVENT, TOKEN_KEY, USER_KEY } from '@/api/axios'
import { getMyProfile } from '@/services/userService'
import { notifyInfo } from '@/shared/utils/toast'

const AuthContext = createContext(null)

const readStoredUser = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) ? JSON.parse(localStorage.getItem(USER_KEY)) : null
  } catch {
    clearSession()
    return null
  }
}

const toUser = (d) => ({
  id: d.userId || d.id,
  email: d.email,
  fullName: d.fullName,
  role: d.role,
  phone: d.phone || '',
  bio: d.bio || '',
  profileImage: d.profileImage || null,
  bannerImage: d.bannerImage || null,
  verified: Boolean(d.verified),
  createdAt: d.createdAt || null,
})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser)
  const [signedOut, setSignedOut] = useState(false)

  const save = useCallback((next) => {
    localStorage.setItem(USER_KEY, JSON.stringify(next))
    setUser(next)
  }, [])

  // Refresh the stored copy on start, so changes such as an approved verification show up.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) return
    getMyProfile()
      .then((profile) => { if (localStorage.getItem(TOKEN_KEY) === token) save(toUser(profile)) })
      .catch(() => {})
  }, [save])

  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      notifyInfo('Your session has ended. Please sign in again.')
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [])

  const login = (data) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    setSignedOut(false)
    save(toUser(data))
  }

  const logout = () => {
    clearSession()
    setSignedOut(true)
    setUser(null)
  }

  const updateUser = (fields) => save({ ...user, ...fields })

  const isStudent  = () => user?.role === 'STUDENT'
  const isLandlord = () => user?.role === 'LANDLORD'
  const isAdmin    = () => user?.role === 'ADMIN'

  return (
    <AuthContext.Provider value={{ user, signedOut, login, logout, updateUser, isStudent, isLandlord, isAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
