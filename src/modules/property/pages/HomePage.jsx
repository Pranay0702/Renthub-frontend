import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/context/AuthContext'
import { motion, useInView } from 'framer-motion'
import PropertyCard from '@/modules/property/components/PropertyCard'
import PropertyCardSkeleton from '../../../shared/components/PropertyCardSkeleton'
import Footer from '../../../shared/components/Footer'
import { getPublicStats, getRecommendations, searchProperties } from '@/services/propertyService'
import { showFallbackImage } from '@/api/axios'

const TYPES = [
  { label: 'All',       value: '',          icon: 'bi-grid-fill' },
  { label: 'Room',      value: 'ROOM',      icon: 'bi-door-open-fill' },
  { label: 'Flat',      value: 'FLAT',      icon: 'bi-building' },
  { label: 'Apartment', value: 'APARTMENT', icon: 'bi-buildings-fill' },
  { label: 'Hostel',    value: 'HOSTEL',    icon: 'bi-house-heart-fill' },
  { label: 'House',     value: 'HOUSE',     icon: 'bi-house-fill' },
]

const STATS = [
  { key: 'listings',  label: 'Active listings', icon: 'bi-houses-fill',       color: 'var(--primary)' },
  { key: 'students',  label: 'Students',        icon: 'bi-people-fill',       color: 'var(--success)' },
  { key: 'landlords', label: 'Landlords',       icon: 'bi-person-badge-fill', color: 'var(--accent)' },
  { key: 'colleges',  label: 'Colleges mapped', icon: 'bi-mortarboard-fill',  color: 'var(--amber)' },
]

const HOW_IT_WORKS = [
  { step: '01', icon: 'bi-search', title: 'Search Smarter', desc: 'Browse rooms, flats and hostels across Nepal with powerful filters and interactive map search.' },
  { step: '02', icon: 'bi-calendar-check-fill', title: 'Request to Book', desc: 'Send a lease request directly to the landlord. You are notified as soon as they respond.' },
  { step: '03', icon: 'bi-house-heart-fill', title: 'Move In Happy', desc: 'Sign your digital lease, pay with eSewa or cash, and move into your new home.' },
]


// Animated counter
function CounterStat({ num, label, icon, color }) {
  const ref   = useRef(null)
  const inView = useInView(ref, { once: true })
  return (
    <div ref={ref} className="text-center px-2">
      <div style={{ fontSize: '1.75rem', color, marginBottom: '0.5rem' }}>
        <i className={`bi ${icon}`} />
      </div>
      <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '2.25rem', color: 'var(--text-main)', lineHeight: 1 }}>
        <motion.span
          initial={{ opacity: 0, y: 10 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
        >
          {num}
        </motion.span>
      </div>
      <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 500 }}>{label}</div>
    </div>
  )
}

export default function HomePage() {
  const { user }       = useAuth()
  const navigate       = useNavigate()
  const [featured, setFeatured]               = useState([])
  const [recommended, setRecommended]         = useState([])
  const [stats, setStats]                     = useState(null)
  const [featuredLoading, setFeaturedLoading] = useState(true)
  const [activeType, setActiveType]           = useState('')
  const [keyword, setKeyword]                 = useState('')

  useEffect(() => { getPublicStats().then(setStats).catch(() => {}) }, [])

  useEffect(() => {
    let current = true
    searchProperties({ page: 0, size: 6, type: activeType || undefined })
      .then(result => { if (current) setFeatured(result.items) })
      .catch(() => { if (current) setFeatured([]) })
      .finally(() => { if (current) setFeaturedLoading(false) })
    return () => { current = false }
  }, [activeType])

  useEffect(() => {
    if (user?.role !== 'STUDENT') return
    getRecommendations().then(setRecommended).catch(() => {})
  }, [user?.role])

  const handleHeroSearch = e => {
    e.preventDefault()
    navigate(keyword.trim() ? `/search?keyword=${encodeURIComponent(keyword)}` : '/search')
  }

  return (
    <div style={{ background: 'var(--bg-main)' }}>
      {/* ── HERO ── */}
      <section
        className="hero-section"
        style={{ minHeight: 'calc(100vh - 65px)', background: 'var(--bg-base)' }}
      >
        {/* Ambient gradient orbs */}
        <div style={{ position: 'absolute', width: 700, height: 700, borderRadius: '50%', background: 'radial-gradient(circle, rgba(15,118,110,0.12) 0%, transparent 70%)', top: '-15%', right: '-10%', filter: 'blur(60px)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(14,165,233,0.08) 0%, transparent 70%)', bottom: '5%', left: '-8%', filter: 'blur(50px)', pointerEvents: 'none' }} />

        {/* Grid pattern overlay */}
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.03,
          backgroundImage: `linear-gradient(var(--border-light) 1px, transparent 1px), linear-gradient(90deg, var(--border-light) 1px, transparent 1px)`,
          backgroundSize: '50px 50px', pointerEvents: 'none'
        }} />

        <div className="container hero-content px-4 py-5">
          <div className="row align-items-center g-5" style={{ minHeight: 'calc(100vh - 65px)' }}>
            <div className="col-lg-6">
              <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
                <div className="hero-eyebrow">
                  <i className="bi bi-geo-alt-fill" /> Nepal's Premier Student Housing Platform
                </div>
                <h1 className="hero-title">
                  Find Your<br />
                  Perfect <span className="gradient-text">Home</span><br />
                  in Nepal.
                </h1>
                <p className="hero-sub">
                  Rooms, flats, apartments and hostels with real photos, clear prices, 360° tours and online booking.
                </p>

                {/* Search pill */}
                <form onSubmit={handleHeroSearch} id="hero-search-form">
                  <div className="hero-search-pill mb-4" style={{ maxWidth: 540 }}>
                    <i className="bi bi-search" style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    <input
                      id="hero-search-input"
                      type="text"
                      value={keyword}
                      onChange={e => setKeyword(e.target.value)}
                      placeholder="Search by city, area or keyword..."
                    />
                    <button type="submit" className="btn-rh btn-rh-primary" style={{ padding: '0.6rem 1.25rem', whiteSpace: 'nowrap' }} id="hero-search-btn">
                      Search <i className="bi bi-arrow-right ms-1" />
                    </button>
                  </div>
                </form>

                <div className="d-flex flex-wrap gap-3">
                  <button
                    id="hero-explore-map"
                    onClick={() => navigate('/search')}
                    className="btn-rh btn-rh-primary"
                    style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}
                  >
                    <i className="bi bi-map-fill me-2" />Explore on Map
                  </button>
                  {user ? (
                    <button
                      id="hero-dashboard"
                      onClick={() => navigate(
                        user.role === 'STUDENT' ? '/student/dashboard'
                          : user.role === 'ADMIN' ? '/admin/dashboard'
                            : '/landlord/dashboard'
                      )}
                      className="btn-rh btn-rh-outline"
                      style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}
                    >
                      <i className="bi bi-speedometer2 me-2" />My Dashboard
                    </button>
                  ) : (
                    <button
                      id="hero-join"
                      onClick={() => navigate('/register')}
                      className="btn-rh btn-rh-outline"
                      style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}
                    >
                      Join Free <i className="bi bi-arrow-right ms-1" />
                    </button>
                  )}
                </div>
              </motion.div>
            </div>

            {/* Right side — floating property card mockup */}
            <div className="col-lg-6 d-none d-lg-flex justify-content-center">
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="animate-float"
                style={{ position: 'relative', maxWidth: 420, width: '100%' }}
              >
                {/* Main card mockup */}
                <div style={{ background: 'var(--bg-surface)', borderRadius: 'var(--r-xl)', border: '1px solid var(--border-light)', overflow: 'hidden', boxShadow: '0 40px 80px rgba(0,0,0,0.6)' }}>
                  <div style={{ height: 220, background: 'linear-gradient(135deg, #1e2535, #0d1b3e)', position: 'relative', overflow: 'hidden' }}>
                    <img
                      src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=800&auto=format&fit=crop"
                      alt=""
                      onError={showFallbackImage}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.7 }}
                    />
                    <div style={{ position: 'absolute', top: '0.9rem', left: '0.9rem' }}>
                      <span className="badge-type">APARTMENT</span>
                    </div>
                    <div style={{ position: 'absolute', top: '0.9rem', right: '0.9rem' }}>
                      <span className="badge-360"><i className="bi bi-badge-vr" /> 360°</span>
                    </div>
                  </div>
                  <div style={{ padding: '1.25rem 1.5rem' }}>
                    <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-main)', marginBottom: '0.4rem' }}>Modern Studio in Thamel</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.83rem', marginBottom: '1rem' }}>
                      <i className="bi bi-geo-alt-fill" style={{ color: 'var(--primary)' }} />Thamel, Kathmandu
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 700 }}>Monthly Rent</div>
                        <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.3rem', color: 'var(--primary)' }}>Rs. 18,000</div>
                      </div>
                      <span className="badge-rh badge-rh-success">Available</span>
                    </div>
                  </div>
                </div>

                {/* Floating badge - verified */}
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
                  style={{ position: 'absolute', top: -46, right: -16, background: 'var(--bg-surface)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 'var(--r-lg)', padding: '0.65rem 1rem', boxShadow: 'var(--shadow-lg)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--success-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <i className="bi bi-shield-fill-check" style={{ color: 'var(--success)', fontSize: '0.9rem' }} />
                  </div>
                  <div>
                    <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-main)' }}>Verified Listing</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Landlord verified</div>
                  </div>
                </motion.div>

                {/* Floating badge - booking */}
                <motion.div
                  animate={{ y: [0, 8, 0] }}
                  transition={{ duration: 3.5, repeat: Infinity, delay: 1 }}
                  style={{ position: 'absolute', bottom: -46, left: -16, background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: 'var(--r-lg)', padding: '0.65rem 1rem', boxShadow: 'var(--shadow-lg)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <i className="bi bi-calendar-check-fill" style={{ color: 'var(--primary)', fontSize: '0.9rem' }} />
                  </div>
                  <div>
                    <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-main)' }}>Online Booking</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Request sent</div>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS BAND ── */}
      {stats && (<div style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="container py-5">
          <div className="row g-4">
            {STATS.map(s => (
              <div className="col-6 col-md-3" key={s.label}>
                <CounterStat num={stats[s.key].toLocaleString()} label={s.label} icon={s.icon} color={s.color} />
              </div>
            ))}
          </div>
        </div>
      </div>)}

      {/* ── BROWSE PROPERTIES ── */}
      <div className="container py-5 my-2">
        <div className="d-flex flex-wrap justify-content-between align-items-end mb-4 gap-3">
          <div>
            <span className="section-label">Live Listings</span>
            <h2 className="section-heading">Browse Properties</h2>
          </div>
          <button id="view-all-properties" onClick={() => navigate('/search')} className="btn-rh btn-rh-ghost" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            View all <i className="bi bi-arrow-right ms-1" />
          </button>
        </div>

        {/* Type filter chips */}
        <div className="d-flex flex-wrap gap-2 mb-5">
          {TYPES.map(t => (
            <button
              key={t.value}
              id={`type-filter-${t.value || 'all'}`}
              onClick={() => { if (t.value !== activeType) { setFeaturedLoading(true); setActiveType(t.value) } }}
              className="btn-rh d-flex align-items-center gap-2"
              style={{
                padding: '0.5rem 1.1rem',
                fontSize: '0.87rem',
                background: activeType === t.value ? 'linear-gradient(135deg, var(--primary), var(--primary-dark))' : 'var(--bg-surface)',
                color: activeType === t.value ? 'white' : 'var(--text-sub)',
                border: `1px solid ${activeType === t.value ? 'transparent' : 'var(--border-light)'}`,
                boxShadow: activeType === t.value ? '0 4px 12px var(--primary-glow)' : 'none',
                borderRadius: 'var(--r-pill)',
              }}
            >
              <i className={`bi ${t.icon}`} />{t.label}
            </button>
          ))}
        </div>

        {featuredLoading ? (
          <div className="row g-4">
            {[...Array(6)].map((_, i) => (
              <div className="col-sm-6 col-lg-4" key={i}><PropertyCardSkeleton /></div>
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="text-center py-5">
            <i className="bi bi-houses d-block mb-3" style={{ fontSize: '3rem', color: 'var(--border-light)' }} />
            <p style={{ color: 'var(--text-muted)' }}>No properties found for this type. Try another filter.</p>
          </div>
        ) : (
          <div className="row g-4">
            {featured.map((p, i) => (
              <div className="col-sm-6 col-lg-4 animate-fade-up" style={{ animationDelay: `${i * 60}ms` }} key={p.id}>
                <PropertyCard property={p} />
              </div>
            ))}
          </div>
        )}

        <div className="text-center mt-5">
          <button id="browse-all-btn" onClick={() => navigate('/search')} className="btn-rh btn-rh-outline" style={{ padding: '0.85rem 2.5rem', fontSize: '0.95rem' }}>
            <i className="bi bi-grid me-2" />View All Properties
          </button>
        </div>
      </div>

      {/* ── RECOMMENDED (logged-in students) ── */}
      {user?.role === 'STUDENT' && recommended.length > 0 && (
        <div style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
          <div className="container py-5">
            <div className="text-center mb-5">
              <span className="section-label">Personalised For You</span>
              <h2 className="section-heading">Recommended Listings</h2>
            </div>
            <div className="row g-4">
              {recommended.slice(0, 3).map(p => (
                <div className="col-sm-6 col-lg-4" key={p.id}><PropertyCard property={p} /></div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── HOW IT WORKS ── */}
      <div className="container py-5 my-3">
        <div className="text-center mb-5">
          <span className="section-label">Simple Process</span>
          <h2 className="section-heading">How RentHub Works</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: 480, margin: '0.75rem auto 0', fontSize: '1rem', lineHeight: 1.7 }}>
            From searching to signing — we've made renting simple, safe, and stress-free.
          </p>
        </div>
        <div className="row g-4 justify-content-center">
          {HOW_IT_WORKS.map((s, i) => (
            <div className="col-md-4 animate-fade-up" style={{ animationDelay: `${i * 120}ms` }} key={s.step}>
              <div style={{ textAlign: 'center', padding: '2rem 1.5rem', background: 'var(--bg-surface)', borderRadius: 'var(--r-xl)', border: '1px solid var(--border-subtle)', height: '100%' }}>
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: '1.5rem' }}>
                  <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', fontSize: '2rem', color: 'var(--primary)' }}>
                    <i className={`bi ${s.icon}`} />
                  </div>
                  <span style={{ position: 'absolute', top: -4, right: -4, width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--accent))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 800, color: 'white', fontFamily: 'Outfit', border: '2px solid var(--bg-main)' }}>
                    {s.step}
                  </span>
                </div>
                <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-main)' }}>{s.title}</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.7, margin: 0 }}>{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="text-center mt-5">
          <button id="hiw-cta" onClick={() => navigate('/register')} className="btn-rh btn-rh-primary" style={{ padding: '0.9rem 2.5rem', fontSize: '1rem' }}>
            Get Started Free <i className="bi bi-arrow-right ms-2" />
          </button>
        </div>
      </div>

      {/* ── MAP CTA ── */}
      <div style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, var(--primary-dark) 0%, #0d1b3e 100%)' }}>
        <div style={{ position: 'absolute', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, transparent 70%)', top: '-30%', right: '-10%', filter: 'blur(60px)', pointerEvents: 'none' }} />
        <div className="container py-5 text-center" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ padding: '2rem 0' }}>
            <span className="section-label" style={{ color: 'rgba(255,255,255,0.5)' }}>Interactive Map</span>
            <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', color: 'white', marginBottom: '1rem' }}>
              <i className="bi bi-map-fill me-3" style={{ color: 'var(--accent)' }} />
              Explore Listings on the Map
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.6)', maxWidth: 480, margin: '0 auto 2rem', fontSize: '1rem', lineHeight: 1.7 }}>
              See available properties plotted across Kathmandu, Pokhara, Lalitpur and beyond.
            </p>
            <button id="map-cta-btn" onClick={() => navigate('/search')} className="btn-rh btn-rh-accent" style={{ padding: '0.9rem 2.5rem', fontSize: '1rem' }}>
              Open Map Search <i className="bi bi-arrow-right ms-2" />
            </button>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}
