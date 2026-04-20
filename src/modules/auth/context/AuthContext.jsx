import React, { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    if (token && userData) {
      try { setUser(JSON.parse(userData)) }
      catch { localStorage.clear() }
    }
    setLoading(false)
  }, [])

  const login = (data) => {
    localStorage.setItem('token', data.token)
    const u = {
      id: data.userId,
      email: data.email,
      fullName: data.fullName,
      role: data.role,
      phone: data.phone || '',
      profileImage: data.profileImage || null,
      bannerImage: data.bannerImage || null,
    }
    localStorage.setItem('user', JSON.stringify(u))
    setUser(u)
  }

  const logout = () => { localStorage.clear(); setUser(null) }

  // Merge updated fields into local user state + localStorage
  const updateUser = (fields) => {
    setUser(prev => {
      const merged = { ...prev, ...fields }
      localStorage.setItem('user', JSON.stringify(merged))
      return merged
    })
  }

  const isStudent  = () => user?.role === 'STUDENT'
  const isLandlord = () => user?.role === 'LANDLORD'
  const isAdmin    = () => user?.role === 'ADMIN'

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser, loading, isStudent, isLandlord, isAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
