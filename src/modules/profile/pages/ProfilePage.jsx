import React from 'react'
import { useAuth } from '@/modules/auth/context/AuthContext'
import { useTheme } from '@/modules/auth/context/ThemeContext'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  if (!user) return null

  const handleLogout = () => {
      logout()
      navigate('/')
  }

  return (
    <div className="container py-5 animate-fade-up">
      <div className="row justify-content-center">
        <div className="col-lg-8">
            <div className="d-flex align-items-center mb-4">
               <button className="btn btn-link text-muted p-0 me-3" onClick={() => navigate(-1)}><i className="bi bi-arrow-left fs-4"/></button>
               <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--secondary)', margin: 0 }}>Account Settings</h2>
            </div>

            <div className="panel p-0 mb-4 overflow-hidden shadow-sm border-0">
               <div className="bg-primary pt-5 pb-3 px-4 position-relative">
                   <div className="position-absolute bg-white overflow-hidden rounded-circle shadow-md d-flex align-items-center justify-content-center fw-bold text-primary" 
                        style={{ width: 100, height: 100, bottom: -50, fontSize: '3rem', border: '4px solid var(--bg-main)' }}>
                       {user.fullName.charAt(0)}
                   </div>
               </div>
               <div className="pt-5 mt-3 px-5 pb-5">
                   <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)' }}>{user.fullName}</h3>
                   <span className={`badge bg-${user.role === 'STUDENT' ? 'primary' : 'success'} rounded-pill px-3 py-2 mb-4`} style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                       {user.role} ACCOUNT
                   </span>

                   <div className="row g-4 mt-2">
                       <div className="col-md-6">
                           <label className="text-muted fw-bold" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email Address</label>
                           <div className="d-flex align-items-center gap-2 mt-1 px-3 py-2 bg-light rounded-3 border">
                               <i className="bi bi-envelope text-muted"/>
                               <span className="fw-medium text-dark">{user.email}</span>
                           </div>
                       </div>
                       <div className="col-md-6">
                           <label className="text-muted fw-bold" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Phone Number</label>
                           <div className="d-flex align-items-center gap-2 mt-1 px-3 py-2 bg-light rounded-3 border">
                               <i className="bi bi-telephone text-muted"/>
                               <span className="fw-medium text-dark">{user.phone || 'Not provided'}</span>
                           </div>
                       </div>
                   </div>
               </div>
            </div>

            <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--secondary)', marginBottom: '1rem', marginTop: '2rem' }}>Preferences</h4>
            <div className="panel p-0 mb-4 overflow-hidden border-0 shadow-sm">
                <div className="list-group list-group-flush">
                    <div className="list-group-item d-flex justify-content-between align-items-center p-4 border-bottom-0" style={{ background: 'var(--bg-main)' }}>
                        <div className="d-flex align-items-center gap-3">
                            <div className="rounded-circle bg-light d-flex align-items-center justify-content-center text-primary" style={{ width: 44, height: 44 }}>
                                <i className="bi bi-palette-fill fs-5"/>
                            </div>
                            <div>
                                <h6 className="mb-0 fw-bold" style={{ color: 'var(--secondary)' }}>Appearance</h6>
                                <small className="text-muted">Toggle between Light and Dark mode</small>
                            </div>
                        </div>
                        <div className="form-check form-switch fs-4">
                            <input className="form-check-input" type="checkbox" role="switch" checked={theme === 'dark'} onChange={toggleTheme} style={{ cursor: 'pointer' }} />
                        </div>
                    </div>
                </div>
            </div>

            <h4 className="text-danger" style={{ fontFamily: 'Outfit', fontWeight: 700, marginBottom: '1rem', marginTop: '2rem' }}>Danger Zone</h4>
            <div className="panel p-4 border border-danger bg-danger bg-opacity-10 shadow-sm">
                <div className="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 className="text-danger fw-bold mb-1">Sign Out</h6>
                        <small className="text-danger opacity-75">Log out of your account on this device</small>
                    </div>
                    <button className="btn btn-danger" onClick={handleLogout}><i className="bi bi-box-arrow-right me-2"/> Logout</button>
                </div>
            </div>
        </div>
      </div>
    </div>
  )
}
