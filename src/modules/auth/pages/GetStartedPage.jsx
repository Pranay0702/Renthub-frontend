import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'

export default function GetStartedPage() {
  const { user } = useAuth()
  
  return (
    <div className="gs-container">
      <div className="gs-hero animate-fade-up">
        <h1>Welcome to <span>RentHub</span></h1>
        <p>Your premium platform for discovering, managing, and securing the perfect rental property in Nepal. Experience real estate like never before.</p>
        {!user && (
          <div className="mt-4" style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <Link to="/register" className="btn-rh btn-rh-primary" style={{ padding: '1rem 2.5rem', fontSize: '1.1rem' }}>Join Now</Link>
            <Link to="/login" className="btn-rh btn-rh-ghost" style={{ padding: '1rem 2.5rem', fontSize: '1.1rem', background: 'white' }}>Sign In</Link>
          </div>
        )}
      </div>

      <div className="gs-feature-grid">
        <div className="gs-feature-card animate-fade-up delay-100">
          <div className="gs-feature-icon">
            <i className="bi bi-search"></i>
          </div>
          <h3>Smart Search</h3>
          <p>Find properties that perfectly match your preferences with our advanced filtering system and intuitive interface.</p>
        </div>
        
        <div className="gs-feature-card animate-fade-up delay-200">
          <div className="gs-feature-icon">
            <i className="bi bi-shield-check"></i>
          </div>
          <h3>Secure Bookings</h3>
          <p>Book your next home with confidence. We verify landlords and provide a seamless, secure transaction process.</p>
        </div>
        
        <div className="gs-feature-card animate-fade-up delay-300">
          <div className="gs-feature-icon">
            <i className="bi bi-chat-dots"></i>
          </div>
          <h3>Direct Messaging</h3>
          <p>Communicate effortlessly with landlords or potential tenants through our real-time, built-in chat system.</p>
        </div>
      </div>

      <div className="gs-cta animate-fade-up delay-300">
        <h2 style={{ fontFamily: 'Outfit', fontWeight: '800', fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--secondary)'}}>Ready to unlock your next chapter?</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '1.2rem' }}>Join thousands of satisfied users who found their perfect space on RentHub.</p>
        <Link to="/" className="btn-rh btn-rh-primary" style={{ padding: '1rem 3rem', fontSize: '1.2rem' }}>
          Explore Properties <i className="bi bi-arrow-right"></i>
        </Link>
      </div>
    </div>
  )
}
