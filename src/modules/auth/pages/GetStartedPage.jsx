import { getPublicStats } from '@/services/propertyService'
import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { m as motion } from 'framer-motion'
import Footer from '../../../shared/components/Footer'

const FEATURES = [
  {
    icon: 'bi-map-fill',
    iconColor: 'var(--primary)',
    iconBg: 'var(--primary-light)',
    title: 'Smart Map Search',
    desc: 'See rents on an interactive map, filter the results and check the distance to your college.',
  },
  {
    icon: 'bi-shield-fill-check',
    iconColor: 'var(--success)',
    iconBg: 'var(--success-light)',
    title: 'Verified Landlords',
    desc: 'A badge shows which landlords had their identity checked. Suspicious listings can be reported and removed.',
  },
  {
    icon: 'bi-chat-dots-fill',
    iconColor: 'var(--accent)',
    iconBg: 'var(--accent-light)',
    title: 'Direct Messaging',
    desc: 'Chat directly with landlords, ask questions, negotiate terms, and coordinate move-in — all within RentHub.',
  },
  {
    icon: 'bi-badge-vr-fill',
    iconColor: 'var(--amber)',
    iconBg: 'var(--amber-light)',
    title: '360° Virtual Tours',
    desc: 'Explore rooms virtually before visiting. Drag to look around any room and save hours of unnecessary travel.',
  },
  {
    icon: 'bi-people-fill',
    iconColor: 'var(--primary)',
    iconBg: 'var(--primary-light)',
    title: 'Roommate Finder',
    desc: 'Match with compatible students to split rent. Filter by city, budget, gender preference, and lifestyle.',
  },
  {
    icon: 'bi-credit-card-fill',
    iconColor: 'var(--success)',
    iconBg: 'var(--success-light)',
    title: 'Secure Payments',
    desc: "Pay rent with eSewa, or in cash with your landlord's confirmation. Every payment is kept in your history.",
  },
]

export default function GetStartedPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)

  useEffect(() => { getPublicStats().then(setStats).catch(() => {}) }, [])

  return (
    <div className="gs-container">
      {/* Hero */}
      <div className="gs-hero">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="section-label" id="gs-eyebrow">Student housing in Nepal</span>
          <h1 id="gs-title">
            Find Your Perfect<br />
            <span className="gradient-text">Home in Nepal</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', marginBottom: '2.5rem' }} id="gs-subtitle">
            Rooms, apartments, flats and hostels with virtual tours, online booking and rent payments.
          </p>
          <div className="d-flex flex-wrap gap-3 justify-content-center">
            <button id="gs-student-cta" onClick={() => navigate('/register')} className="btn-rh btn-rh-primary" style={{ padding: '0.9rem 2.5rem', fontSize: '1.05rem' }}>
              <i className="bi bi-search me-2" />Find a Place
            </button>
            <button id="gs-landlord-cta" onClick={() => navigate('/register')} className="btn-rh btn-rh-outline" style={{ padding: '0.9rem 2.5rem', fontSize: '1.05rem' }}>
              <i className="bi bi-house-add-fill me-2" />List Your Property
            </button>
          </div>
        </motion.div>
      </div>

      {/* Features grid */}
      <div className="gs-feature-grid">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            className="gs-feature-card"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            id={`gs-feature-${i}`}
          >
            <div className="gs-feature-icon" style={{ background: f.iconBg, color: f.iconColor }}>
              <i className={`bi ${f.icon}`} />
            </div>
            <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '1.25rem', marginBottom: '0.75rem', color: 'var(--text-main)' }}>{f.title}</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.7, fontSize: '0.92rem', margin: 0 }}>{f.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* CTA section */}
      <div style={{ maxWidth: 900, margin: '2rem auto 6rem', padding: '3.5rem 2rem', background: 'linear-gradient(135deg, var(--primary-dark), #0d1b3e)', borderRadius: 'var(--r-2xl)', textAlign: 'center', position: 'relative', overflow: 'hidden', border: '1px solid rgba(99,102,241,0.3)' }} id="gs-cta">
        <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, transparent 70%)', top: '-40%', right: '-10%', filter: 'blur(50px)', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', color: 'white', marginBottom: '1rem' }}>
            Ready to find your new home?
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '1rem', marginBottom: '2rem', maxWidth: 480, margin: '0 auto 2rem' }}>
            {stats?.students > 0 && `${stats.students.toLocaleString()} ${stats.students === 1 ? 'student has' : 'students have'} joined RentHub. `}It's free to join.
          </p>
          <div className="d-flex flex-wrap gap-3 justify-content-center">
            <button id="gs-join-btn" onClick={() => navigate('/register')} className="btn-rh btn-rh-accent" style={{ padding: '0.9rem 2.5rem', fontSize: '1.05rem' }}>
              Get Started Free <i className="bi bi-arrow-right ms-2" />
            </button>
            <button id="gs-login-btn" onClick={() => navigate('/login')} className="btn-rh" style={{ padding: '0.9rem 2.5rem', fontSize: '1.05rem', background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}>
              Sign In
            </button>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}
