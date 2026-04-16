import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/context/AuthContext'
import PropertyCard from '@/modules/property/components/PropertyCard'
import PropertyCardSkeleton from '../../../shared/components/PropertyCardSkeleton'
import api from '@/api/axios'

const TYPES = [
  { label: 'All', value: '', icon: 'bi-grid-fill' },
  { label: 'Room', value: 'ROOM', icon: 'bi-door-open-fill' },
  { label: 'Flat', value: 'FLAT', icon: 'bi-building' },
  { label: 'Apartment', value: 'APARTMENT', icon: 'bi-buildings-fill' },
  { label: 'Hostel', value: 'HOSTEL', icon: 'bi-house-heart-fill' },
]

const STATS = [
  { num: '500+', label: 'Properties Listed', icon: 'bi-houses-fill', color: 'primary' },
  { num: '1,200+', label: 'Happy Students', icon: 'bi-people-fill', color: 'success' },
  { num: '150+', label: 'Verified Landlords', icon: 'bi-shield-fill-check', color: 'accent' },
  { num: '6', label: 'Cities Covered', icon: 'bi-map-fill', color: 'warning' },
]

const HOW_IT_WORKS = [
  { step: '01', icon: 'bi-search', title: 'Search', desc: 'Browse hundreds of verified properties across Nepal with powerful filters and an interactive map.' },
  { step: '02', icon: 'bi-calendar-check-fill', title: 'Book', desc: 'Send a lease request directly to the landlord and get notified of their response instantly.' },
  { step: '03', icon: 'bi-house-heart-fill', title: 'Move In', desc: 'Confirm your booking, coordinate with the landlord, and move into your new home stress-free.' },
]

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [featured, setFeatured] = useState([])
  const [featuredLoading, setFeaturedLoading] = useState(true)
  const [activeType, setActiveType] = useState('')
  const [keyword, setKeyword] = useState('')

  useEffect(() => {
    const params = { page: 0, size: 6 }
    if (activeType) params.type = activeType
    setFeaturedLoading(true)
    api.get('/properties', { params })
      .then(res => setFeatured(res.data.data?.content || []))
      .catch(() => setFeatured([]))
      .finally(() => setFeaturedLoading(false))
  }, [activeType])

  const handleHeroSearch = (e) => {
    e.preventDefault()
    navigate(keyword.trim() ? `/search?keyword=${encodeURIComponent(keyword)}` : '/search')
  }

  return (
    <div>
      {/* ── HERO ── */}
      <div
        className="position-relative d-flex align-items-center justify-content-center text-center text-white overflow-hidden"
        style={{ minHeight: '92vh', background: 'var(--bg-main)' }}
      >
        <div className="position-absolute w-100 h-100 top-0 start-0">
          <img
            src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=2675&auto=format&fit=crop"
            className="w-100 h-100 object-fit-cover"
            style={{ opacity: 0.28, filter: 'grayscale(20%)' }}
            loading="lazy"
            alt="Hero background"
          />
          <div className="position-absolute w-100 h-100 top-0 start-0"
            style={{ background: 'linear-gradient(to bottom, rgba(15,23,42,0.55), rgba(15,23,42,0.97))' }} />
        </div>

        <div className="container position-relative px-4" style={{ zIndex: 1, paddingTop: '6rem' }}>
          <span
            className="badge rounded-pill text-white mb-4 px-4 py-2 animate-fade-up"
            style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', letterSpacing: '1.5px', fontWeight: 600, animationDelay: '0.05s' }}
          >
            <i className="bi bi-geo-alt-fill me-2 text-primary" /> NEPAL'S PREMIER STUDENT HOUSING PLATFORM
          </span>

          <h1
            className="fw-bolder mb-4 text-white animate-fade-up"
            style={{ fontFamily: 'Outfit', fontSize: 'clamp(2.8rem, 7vw, 5.5rem)', lineHeight: 1.08, letterSpacing: '-2px', textShadow: '0 10px 40px rgba(0,0,0,0.4)', animationDelay: '0.1s' }}
          >
            Find Your Perfect <br />
            <span style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Home in Nepal.
            </span>
          </h1>

          <p
            className="lead mb-5 mx-auto text-white animate-fade-up"
            style={{ maxWidth: 620, fontSize: '1.2rem', color: 'rgba(255,255,255,0.7) !important', lineHeight: 1.7, animationDelay: '0.2s' }}
          >
            Verified rooms, flats, apartments and hostels — with real photos, honest prices, and instant booking.
          </p>

          {/* Hero search bar */}
          <div className="animate-fade-up mx-auto mb-5" style={{ maxWidth: 640, animationDelay: '0.3s' }}>
            <form onSubmit={handleHeroSearch}>
              <div className="d-flex gap-2 p-2 rounded-pill shadow-lg"
                style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <div className="position-relative flex-grow-1">
                  <i className="bi bi-search position-absolute text-white-50"
                    style={{ left: 18, top: '50%', transform: 'translateY(-50%)', fontSize: '1rem' }} />
                  <input
                    type="text"
                    value={keyword}
                    onChange={e => setKeyword(e.target.value)}
                    placeholder="Search by area, title, or keyword..."
                    className="form-control border-0 bg-transparent text-white ps-5"
                    style={{ fontSize: '1rem', color: 'white', boxShadow: 'none', caretColor: 'white' }}
                  />
                </div>
                <button type="submit" className="btn-rh btn-rh-primary rounded-pill px-4" style={{ whiteSpace: 'nowrap' }}>
                  Search <i className="bi bi-arrow-right ms-1" />
                </button>
              </div>
            </form>
          </div>

          <div className="d-flex flex-column flex-sm-row justify-content-center gap-3 animate-fade-up" style={{ animationDelay: '0.4s' }}>
            <button
              onClick={() => navigate('/search')}
              className="btn-rh btn-rh-primary py-3 px-5 shadow-lg"
              style={{ fontSize: '1.05rem', minWidth: 200 }}
            >
              <i className="bi bi-map-fill me-2" /> Explore on Map
            </button>
            {user ? (
              <button
                onClick={() => navigate(user.role === 'STUDENT' ? '/student/dashboard' : '/landlord/dashboard')}
                className="btn-rh py-3 px-5 text-white fw-bold"
                style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)', minWidth: 200 }}
              >
                <i className="bi bi-speedometer2 me-2" /> My Dashboard
              </button>
            ) : (
              <button
                onClick={() => navigate('/register')}
                className="btn-rh py-3 px-5 text-white fw-bold"
                style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)', minWidth: 200 }}
              >
                Join Free <i className="bi bi-arrow-right ms-1" />
              </button>
            )}
          </div>
        </div>

        {/* Decorative orb */}
        <div className="position-absolute rounded-circle" style={{ width: 700, height: 700, background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)', opacity: 0.12, top: '5%', right: '-15%', filter: 'blur(60px)', pointerEvents: 'none' }} />
      </div>

      {/* ── STATS BAND ── */}
      <div style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border-light)', borderBottom: '1px solid var(--border-light)' }}>
        <div className="container py-5">
          <div className="row g-4 text-center">
            {STATS.map(s => (
              <div className="col-6 col-md-3" key={s.label}>
                <div className={`text-${s.color} mb-2`} style={{ fontSize: '1.75rem' }}><i className={`bi ${s.icon}`} /></div>
                <div className="fw-bolder text-dark" style={{ fontFamily: 'Outfit', fontSize: '2.25rem', lineHeight: 1 }}>{s.num}</div>
                <div className="text-muted mt-1" style={{ fontSize: '0.9rem' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── FEATURED PROPERTIES ── */}
      <div className="container py-5 my-3">
        <div className="d-flex flex-wrap justify-content-between align-items-end mb-4 pb-3 border-bottom gap-3">
          <div>
            <span className="text-primary fw-bold text-uppercase" style={{ letterSpacing: '2px', fontSize: '0.8rem' }}>Live Listings</span>
            <h2 className="fw-bolder text-dark mb-0 mt-1" style={{ fontFamily: 'Outfit', fontSize: '2.25rem' }}>Browse Properties</h2>
          </div>
          <button onClick={() => navigate('/search')} className="btn text-primary fw-bold d-flex align-items-center gap-1">
            View all <i className="bi bi-arrow-right" />
          </button>
        </div>

        {/* Type Filter Chips */}
        <div className="d-flex flex-wrap gap-2 mb-5">
          {TYPES.map(t => (
            <button
              key={t.value}
              onClick={() => setActiveType(t.value)}
              className={`btn rounded-pill px-4 py-2 fw-bold d-flex align-items-center gap-2 ${activeType === t.value ? 'btn-primary shadow-sm' : 'btn-light border'}`}
              style={{ fontSize: '0.9rem', transition: 'var(--transition-fast)' }}
            >
              <i className={`bi ${t.icon}`} /> {t.label}
            </button>
          ))}
        </div>

        {featuredLoading ? (
          <div className="row g-4">
            {[...Array(6)].map((_, i) => (
              <div className="col-sm-6 col-lg-4" key={i}>
                <PropertyCardSkeleton />
              </div>
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="text-center py-5">
            <div className="mb-3" style={{ fontSize: '3rem', color: 'var(--border-light)' }}><i className="bi bi-houses" /></div>
            <p className="text-muted">No properties found for this type. Try another filter.</p>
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
          <button onClick={() => navigate('/search')} className="btn-rh btn-rh-outline px-5 py-3">
            <i className="bi bi-grid me-2" /> View All Properties
          </button>
        </div>
      </div>

      {/* ── HOW IT WORKS ── */}
      <div style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border-light)' }}>
        <div className="container py-5 my-3">
          <div className="text-center mb-5">
            <span className="text-primary fw-bold text-uppercase" style={{ letterSpacing: '2px', fontSize: '0.8rem' }}>Simple Process</span>
            <h2 className="fw-bolder mt-2 mb-3" style={{ fontFamily: 'Outfit', fontSize: '2.25rem' }}>How RentHub Works</h2>
            <p className="text-muted mx-auto" style={{ maxWidth: 500, fontSize: '1.05rem' }}>
              From searching to signing — we've made renting simple, safe, and stress-free.
            </p>
          </div>
          <div className="row g-4 justify-content-center">
            {HOW_IT_WORKS.map((s, i) => (
              <div className="col-md-4 text-center animate-fade-up" style={{ animationDelay: `${i * 100}ms` }} key={s.step}>
                <div className="position-relative d-inline-block mb-4">
                  <div
                    className="rounded-circle d-flex align-items-center justify-content-center mx-auto"
                    style={{ width: 80, height: 80, background: 'var(--primary-light)', color: 'var(--primary)', fontSize: '2rem' }}
                  >
                    <i className={`bi ${s.icon}`} />
                  </div>
                  <span
                    className="position-absolute top-0 end-0 bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold"
                    style={{ width: 28, height: 28, fontSize: '0.7rem', border: '2px solid var(--bg-surface)' }}
                  >
                    {s.step}
                  </span>
                </div>
                <h4 className="fw-bold text-dark" style={{ fontFamily: 'Outfit' }}>{s.title}</h4>
                <p className="text-muted mx-auto" style={{ maxWidth: 280, lineHeight: 1.65 }}>{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-5">
            <button onClick={() => navigate('/register')} className="btn-rh btn-rh-primary px-5 py-3">
              Get Started Free <i className="bi bi-arrow-right ms-2" />
            </button>
          </div>
        </div>
      </div>

      {/* ── MAP CTA STRIP ── */}
      <div
        className="position-relative overflow-hidden py-5"
        style={{ background: 'linear-gradient(135deg, var(--secondary) 0%, #1e3a5f 100%)' }}
      >
        <div className="container py-4 text-center text-white position-relative" style={{ zIndex: 1 }}>
          <h2 className="fw-bolder mb-3" style={{ fontFamily: 'Outfit', fontSize: '2.25rem' }}>
            <i className="bi bi-map-fill me-3 text-primary" />Explore Listings on the Map
          </h2>
          <p className="mb-4 mx-auto" style={{ maxWidth: 480, color: 'rgba(255,255,255,0.7)', fontSize: '1.05rem' }}>
            See available properties plotted in real-time across Kathmandu, Pokhara, and beyond.
          </p>
          <button onClick={() => navigate('/search')} className="btn-rh btn-rh-primary py-3 px-5 shadow-lg" style={{ fontSize: '1.05rem' }}>
            Open Map Search <i className="bi bi-arrow-right ms-2" />
          </button>
        </div>
        <div className="position-absolute rounded-circle" style={{ width: 400, height: 400, background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)', opacity: 0.1, top: '-20%', left: '-5%', filter: 'blur(40px)', pointerEvents: 'none' }} />
      </div>
    </div>
  )
}



// import React from 'react'
// import { Link, useNavigate } from 'react-router-dom'
// import { useAuth } from '@/modules/auth/context/AuthContext'

// export default function HomePage() {
//   const { user } = useAuth()
//   const navigate = useNavigate()

//   return (
//     <div className="animate-fade-up">
//       {/* Cinematic Hero Section */}
//       <div 
//         className="position-relative d-flex align-items-center justify-content-center text-center text-white overflow-hidden" 
//         style={{ 
//           minHeight: '90vh', 
//           background: 'var(--bg-main)'
//         }}
//       >
//         {/* Abstract Background Elements */}
//         <div className="position-absolute w-100 h-100 top-0 start-0 z-0">
//             <img src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=2675&auto=format&fit=crop" className="w-100 h-100 object-fit-cover" style={{ opacity: 0.3, filter: 'grayscale(30%)' }} alt="Hero"/>
//             <div className="position-absolute w-100 h-100 top-0 start-0" style={{ background: 'linear-gradient(to bottom, rgba(15,23,42,0.6), rgba(15,23,42,1))' }}></div>
//         </div>

//         {/* Content */}
//         <div className="container position-relative z-1 px-4 mt-5">
//           <span className="badge rounded-pill shadow-lg text-white mb-4 px-3 py-2 animate-fade-up" style={{ animationDelay: '0.1s', background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', letterSpacing: '1px', fontWeight: 600 }}>
//             <i className="bi bi-geo-alt-fill me-2 text-primary"/> DISCOVER YOUR NEXT SANCTUARY
//           </span>
//           <h1 className="fw-bolder mb-4 animate-fade-up text-white" style={{ fontFamily: 'Outfit', fontSize: '5rem', lineHeight: 1.1, animationDelay: '0.2s', textShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
//             Elevated Living, <br/> 
//             <span style={{ color: 'var(--primary)' }}>Redefined.</span>
//           </h1>
//           <p className="lead mb-5 mx-auto animate-fade-up text-white-50" style={{ maxWidth: '650px', fontSize: '1.25rem', animationDelay: '0.3s' }}>
//             Experience the most intelligent real estate platform designed exclusively for premium student housing and verified landlord portfolios.
//           </p>

//           <div className="d-flex flex-column flex-sm-row justify-content-center gap-3 animate-fade-up" style={{ animationDelay: '0.4s' }}>
//             <button 
//               onClick={() => navigate('/search')}
//               className="btn-rh btn-rh-primary py-3 px-5 d-flex align-items-center justify-content-center gap-2 shadow-lg"
//               style={{ fontSize: '1.1rem', borderRadius: 'var(--radius-pill)', minWidth: '220px' }}
//             >
//               <i className="bi bi-map-fill" />
//               Explore Interactive Map
//             </button>
            
//             {user ? (
//                <button 
//                 onClick={() => navigate(user.role === 'STUDENT' ? '/student/dashboard' : '/landlord/dashboard')}
//                 className="btn-rh py-3 px-5 text-white fw-bold d-flex align-items-center justify-content-center gap-2"
//                 style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)', borderRadius: 'var(--radius-pill)', border: '1px solid rgba(255,255,255,0.1)', minWidth: '220px' }}
//               >
//                 <i className="bi bi-speedometer2" /> Access Dashboard
//               </button>
//             ) : (
//                 <button 
//                 onClick={() => navigate('/register')}
//                 className="btn-rh py-3 px-5 text-white fw-bold d-flex align-items-center justify-content-center gap-2"
//                 style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)', borderRadius: 'var(--radius-pill)', border: '1px solid rgba(255,255,255,0.1)', minWidth: '220px', transition: 'var(--transition-fast)' }}
//                 onMouseOver={e=>e.currentTarget.style.background='rgba(255,255,255,0.1)'}
//                 onMouseOut={e=>e.currentTarget.style.background='rgba(255,255,255,0.05)'}
//               >
//                 Join the Network <i className="bi bi-arrow-right" />
//               </button>
//             )}
//           </div>
//         </div>

//         {/* Floating gradient orb for aesthetic lighting */}
//         <div className="position-absolute rounded-circle" style={{ width: 600, height: 600, background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)', opacity: 0.15, top: '20%', right: '-10%', filter: 'blur(60px)', pointerEvents: 'none' }}></div>
//       </div>

//       {/* Map Splite Preview Section */}
//       <div className="container-fluid px-0 py-5 my-5">
//          <div className="row g-0 align-items-center">
//             <div className="col-lg-6 px-4 px-md-5 mb-5 mb-lg-0 text-center text-lg-start">
//                <span className="text-primary fw-bold text-uppercase" style={{ letterSpacing: '2px', fontSize: '0.85rem' }}>The Discovery Engine</span>
//                <h2 className="fw-bolder text-dark mb-4 mt-2" style={{ fontFamily: 'Outfit', fontSize: '3rem', lineHeight: 1.1 }}>
//                   Find your space.<br/>Visually.
//                </h2>
//                <p className="text-muted fs-5 mb-5" style={{ maxWidth: '500px', margin: '0 auto', marginLeft: 'lg-0' }}>
//                   Our proprietary split-screen map interface allows you to glide across the city, instantly viewing verified listing prices in your desired neighborhoods.
//                </p>
               
//                <div className="d-flex flex-column gap-4 mb-5" style={{ maxWidth: '400px', margin: '0 auto', marginLeft: 'lg-0' }}>
//                    <div className="d-flex align-items-start gap-3 text-start">
//                       <div className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 48, height: 48 }}><i className="bi bi-crosshair fs-5"/></div>
//                       <div>
//                           <h5 className="fw-bold text-dark mb-1" style={{fontFamily: 'Outfit'}}>Precision Filtering</h5>
//                           <p className="text-muted small mb-0">Filter by budget, layout, and world-class amenities in real-time.</p>
//                       </div>
//                    </div>
//                    <div className="d-flex align-items-start gap-3 text-start">
//                       <div className="rounded-circle bg-accent bg-opacity-10 text-accent d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 48, height: 48 }}><i className="bi bi-lightning-charge-fill fs-5"/></div>
//                       <div>
//                           <h5 className="fw-bold text-dark mb-1" style={{fontFamily: 'Outfit'}}>Live Availability</h5>
//                           <p className="text-muted small mb-0">Instantly see what's open. No ghost listings, guaranteed.</p>
//                       </div>
//                    </div>
//                </div>

//                <button onClick={() => navigate('/search')} className="btn-rh btn-rh-outline px-5 py-3 rounded-pill fw-bold d-inline-flex align-items-center gap-2">
//                    Open Map Engine <i className="bi bi-arrow-right"/>
//                </button>
//             </div>
            
//             <div className="col-lg-6 position-relative ps-lg-5">
//                {/* Mockup of the map interface */}
//                <div className="rounded-start-pill overflow-hidden shadow-lg position-relative d-flex justify-content-end align-items-center" style={{ height: '600px', background: 'var(--bg-main)', border: '1px solid var(--border-light)', borderRight: 'none' }} onClick={() => navigate('/search')}>
//                   <img src="https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=2000&auto=format&fit=crop" className="position-absolute w-100 h-100 object-fit-cover" style={{ opacity: 0.6, cursor: 'pointer', filter: 'grayscale(50%)' }} alt="Map Blur"/>
//                   <div className="position-absolute w-100 h-100 bg-dark bg-opacity-50" style={{ cursor: 'pointer' }}></div>
                  
//                   {/* Floating Price Pills Mock */}
//                   <div className="position-absolute badge rounded-pill bg-dark text-white shadow-lg border border-secondary" style={{ top: '30%', left: '20%', padding: '0.5rem 1rem', fontSize: '0.9rem', cursor: 'pointer' }}>$1.2k</div>
//                   <div className="position-absolute badge rounded-pill bg-primary text-white shadow-lg border border-primary z-1 transform-scale-110" style={{ top: '45%', left: '40%', padding: '0.5rem 1rem', fontSize: '0.9rem', cursor: 'pointer' }}>$2.4k</div>
//                   <div className="position-absolute badge rounded-pill bg-dark text-white shadow-lg border border-secondary" style={{ top: '65%', left: '30%', padding: '0.5rem 1rem', fontSize: '0.9rem', cursor: 'pointer' }}>$900</div>
//                   <div className="position-absolute badge rounded-pill bg-dark text-white shadow-lg border border-secondary" style={{ top: '55%', left: '70%', padding: '0.5rem 1rem', fontSize: '0.9rem', cursor: 'pointer' }}>$3.1k</div>

//                   <div className="position-relative z-2 bg-primary text-white rounded-circle d-flex align-items-center justify-content-center shadow-lg me-5" style={{ width: 80, height: 80, cursor: 'pointer', transition: 'transform 0.3s' }} onMouseOver={e=>e.currentTarget.style.transform='scale(1.1)'} onMouseOut={e=>e.currentTarget.style.transform='scale(1)'}>
//                       <i className="bi bi-play-fill fs-1"/>
//                   </div>
//                </div>
//             </div>
//          </div>
//       </div>
      
//       {/* Featured Curations */}
//       <div className="container py-5 mb-5">
//          <div className="d-flex justify-content-between align-items-end border-bottom pb-4 mb-5">
//             <div>
//                <h2 className="fw-bolder text-dark mb-1" style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>Curated Portfolios</h2>
//                <p className="text-muted mb-0 fs-5">Hand-selected tier-one properties.</p>
//             </div>
//             <button onClick={() => navigate('/search')} className="btn text-primary fw-bold d-none d-md-block">View Directory <i className="bi bi-arrow-right ms-1"/></button>
//          </div>

//          <div className="row g-4">
//              {[
//                {id: 1, title: 'The Glasshouse Loft', loc: 'Downtown Arts District', price: 'High-Tier', img: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1200' },
//                {id: 2, title: 'Ivy League Studios', loc: 'University Gate', price: 'Mid-Tier', img: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=1200' },
//                {id: 3, title: 'Minimalist Haven', loc: 'Tech Corridor', price: 'Premium', img: 'https://images.unsplash.com/photo-1502672260266-1c1de2d93688?q=80&w=1200' }
//              ].map(p => (
//                 <div className="col-md-4" key={p.id}>
//                     <div className="panel p-0 overflow-hidden border-0 shadow-sm position-relative" style={{ borderRadius: 'var(--radius-xl)', height: '400px', cursor: 'pointer' }} onClick={() => navigate('/search')}>
//                         <img src={p.img} className="w-100 h-100 object-fit-cover" style={{ transition: 'transform 0.6s ease' }} onMouseOver={e=>e.target.style.transform='scale(1.05)'} onMouseOut={e=>e.target.style.transform='scale(1)'} alt="Property"/>
//                         <div className="position-absolute w-100 h-100 top-0 start-0" style={{ background: 'linear-gradient(to top, rgba(15,23,42,0.9), transparent)' }}></div>
//                         <div className="position-absolute w-100 bottom-0 start-0 p-4">
//                             <span className="badge bg-primary bg-opacity-25 text-white border border-primary rounded-pill mb-2 px-3 py-1 scale-up" style={{ backdropFilter: 'blur(5px)' }}>{p.price}</span>
//                             <h4 className="text-white fw-bold mb-1" style={{ fontFamily: 'Outfit' }}>{p.title}</h4>
//                             <div className="text-white-50 small"><i className="bi bi-geo-alt-fill text-primary me-1"/> {p.loc}</div>
//                         </div>
//                     </div>
//                 </div>
//              ))}
//          </div>
//       </div>
      
//     </div>
//   )
// }
