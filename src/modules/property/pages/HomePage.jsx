import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="animate-fade-up">
      {/* Cinematic Hero Section */}
      <div 
        className="position-relative d-flex align-items-center justify-content-center text-center text-white overflow-hidden" 
        style={{ 
          minHeight: '90vh', 
          background: 'var(--bg-main)'
        }}
      >
        {/* Abstract Background Elements */}
        <div className="position-absolute w-100 h-100 top-0 start-0 z-0">
            <img src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=2675&auto=format&fit=crop" className="w-100 h-100 object-fit-cover" style={{ opacity: 0.3, filter: 'grayscale(30%)' }} alt="Hero"/>
            <div className="position-absolute w-100 h-100 top-0 start-0" style={{ background: 'linear-gradient(to bottom, rgba(15,23,42,0.6), rgba(15,23,42,1))' }}></div>
        </div>

        {/* Content */}
        <div className="container position-relative z-1 px-4 mt-5">
          <span className="badge rounded-pill shadow-lg text-white mb-4 px-3 py-2 animate-fade-up" style={{ animationDelay: '0.1s', background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', letterSpacing: '1px', fontWeight: 600 }}>
            <i className="bi bi-geo-alt-fill me-2 text-primary"/> DISCOVER YOUR NEXT SANCTUARY
          </span>
          <h1 className="fw-bolder mb-4 animate-fade-up text-white" style={{ fontFamily: 'Outfit', fontSize: '5rem', lineHeight: 1.1, animationDelay: '0.2s', textShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
            Elevated Living, <br/> 
            <span style={{ color: 'var(--primary)' }}>Redefined.</span>
          </h1>
          <p className="lead mb-5 mx-auto animate-fade-up text-white-50" style={{ maxWidth: '650px', fontSize: '1.25rem', animationDelay: '0.3s' }}>
            Experience the most intelligent real estate platform designed exclusively for premium student housing and verified landlord portfolios.
          </p>

          <div className="d-flex flex-column flex-sm-row justify-content-center gap-3 animate-fade-up" style={{ animationDelay: '0.4s' }}>
            <button 
              onClick={() => navigate('/search')}
              className="btn-rh btn-rh-primary py-3 px-5 d-flex align-items-center justify-content-center gap-2 shadow-lg"
              style={{ fontSize: '1.1rem', borderRadius: 'var(--radius-pill)', minWidth: '220px' }}
            >
              <i className="bi bi-map-fill" />
              Explore Interactive Map
            </button>
            
            {user ? (
               <button 
                onClick={() => navigate(user.role === 'STUDENT' ? '/student/dashboard' : '/landlord/dashboard')}
                className="btn-rh py-3 px-5 text-white fw-bold d-flex align-items-center justify-content-center gap-2"
                style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)', borderRadius: 'var(--radius-pill)', border: '1px solid rgba(255,255,255,0.1)', minWidth: '220px' }}
              >
                <i className="bi bi-speedometer2" /> Access Dashboard
              </button>
            ) : (
                <button 
                onClick={() => navigate('/register')}
                className="btn-rh py-3 px-5 text-white fw-bold d-flex align-items-center justify-content-center gap-2"
                style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)', borderRadius: 'var(--radius-pill)', border: '1px solid rgba(255,255,255,0.1)', minWidth: '220px', transition: 'var(--transition-fast)' }}
                onMouseOver={e=>e.currentTarget.style.background='rgba(255,255,255,0.1)'}
                onMouseOut={e=>e.currentTarget.style.background='rgba(255,255,255,0.05)'}
              >
                Join the Network <i className="bi bi-arrow-right" />
              </button>
            )}
          </div>
        </div>

        {/* Floating gradient orb for aesthetic lighting */}
        <div className="position-absolute rounded-circle" style={{ width: 600, height: 600, background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)', opacity: 0.15, top: '20%', right: '-10%', filter: 'blur(60px)', pointerEvents: 'none' }}></div>
      </div>

      {/* Map Splite Preview Section */}
      <div className="container-fluid px-0 py-5 my-5">
         <div className="row g-0 align-items-center">
            <div className="col-lg-6 px-4 px-md-5 mb-5 mb-lg-0 text-center text-lg-start">
               <span className="text-primary fw-bold text-uppercase" style={{ letterSpacing: '2px', fontSize: '0.85rem' }}>The Discovery Engine</span>
               <h2 className="fw-bolder text-dark mb-4 mt-2" style={{ fontFamily: 'Outfit', fontSize: '3rem', lineHeight: 1.1 }}>
                  Find your space.<br/>Visually.
               </h2>
               <p className="text-muted fs-5 mb-5" style={{ maxWidth: '500px', margin: '0 auto', marginLeft: 'lg-0' }}>
                  Our proprietary split-screen map interface allows you to glide across the city, instantly viewing verified listing prices in your desired neighborhoods.
               </p>
               
               <div className="d-flex flex-column gap-4 mb-5" style={{ maxWidth: '400px', margin: '0 auto', marginLeft: 'lg-0' }}>
                   <div className="d-flex align-items-start gap-3 text-start">
                      <div className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 48, height: 48 }}><i className="bi bi-crosshair fs-5"/></div>
                      <div>
                          <h5 className="fw-bold text-dark mb-1" style={{fontFamily: 'Outfit'}}>Precision Filtering</h5>
                          <p className="text-muted small mb-0">Filter by budget, layout, and world-class amenities in real-time.</p>
                      </div>
                   </div>
                   <div className="d-flex align-items-start gap-3 text-start">
                      <div className="rounded-circle bg-accent bg-opacity-10 text-accent d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 48, height: 48 }}><i className="bi bi-lightning-charge-fill fs-5"/></div>
                      <div>
                          <h5 className="fw-bold text-dark mb-1" style={{fontFamily: 'Outfit'}}>Live Availability</h5>
                          <p className="text-muted small mb-0">Instantly see what's open. No ghost listings, guaranteed.</p>
                      </div>
                   </div>
               </div>

               <button onClick={() => navigate('/search')} className="btn-rh btn-rh-outline px-5 py-3 rounded-pill fw-bold d-inline-flex align-items-center gap-2">
                   Open Map Engine <i className="bi bi-arrow-right"/>
               </button>
            </div>
            
            <div className="col-lg-6 position-relative ps-lg-5">
               {/* Mockup of the map interface */}
               <div className="rounded-start-pill overflow-hidden shadow-lg position-relative d-flex justify-content-end align-items-center" style={{ height: '600px', background: 'var(--bg-main)', border: '1px solid var(--border-light)', borderRight: 'none' }} onClick={() => navigate('/search')}>
                  <img src="https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=2000&auto=format&fit=crop" className="position-absolute w-100 h-100 object-fit-cover" style={{ opacity: 0.6, cursor: 'pointer', filter: 'grayscale(50%)' }} alt="Map Blur"/>
                  <div className="position-absolute w-100 h-100 bg-dark bg-opacity-50" style={{ cursor: 'pointer' }}></div>
                  
                  {/* Floating Price Pills Mock */}
                  <div className="position-absolute badge rounded-pill bg-dark text-white shadow-lg border border-secondary" style={{ top: '30%', left: '20%', padding: '0.5rem 1rem', fontSize: '0.9rem', cursor: 'pointer' }}>$1.2k</div>
                  <div className="position-absolute badge rounded-pill bg-primary text-white shadow-lg border border-primary z-1 transform-scale-110" style={{ top: '45%', left: '40%', padding: '0.5rem 1rem', fontSize: '0.9rem', cursor: 'pointer' }}>$2.4k</div>
                  <div className="position-absolute badge rounded-pill bg-dark text-white shadow-lg border border-secondary" style={{ top: '65%', left: '30%', padding: '0.5rem 1rem', fontSize: '0.9rem', cursor: 'pointer' }}>$900</div>
                  <div className="position-absolute badge rounded-pill bg-dark text-white shadow-lg border border-secondary" style={{ top: '55%', left: '70%', padding: '0.5rem 1rem', fontSize: '0.9rem', cursor: 'pointer' }}>$3.1k</div>

                  <div className="position-relative z-2 bg-primary text-white rounded-circle d-flex align-items-center justify-content-center shadow-lg me-5" style={{ width: 80, height: 80, cursor: 'pointer', transition: 'transform 0.3s' }} onMouseOver={e=>e.currentTarget.style.transform='scale(1.1)'} onMouseOut={e=>e.currentTarget.style.transform='scale(1)'}>
                      <i className="bi bi-play-fill fs-1"/>
                  </div>
               </div>
            </div>
         </div>
      </div>
      
      {/* Featured Curations */}
      <div className="container py-5 mb-5">
         <div className="d-flex justify-content-between align-items-end border-bottom pb-4 mb-5">
            <div>
               <h2 className="fw-bolder text-dark mb-1" style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>Curated Portfolios</h2>
               <p className="text-muted mb-0 fs-5">Hand-selected tier-one properties.</p>
            </div>
            <button onClick={() => navigate('/search')} className="btn text-primary fw-bold d-none d-md-block">View Directory <i className="bi bi-arrow-right ms-1"/></button>
         </div>

         <div className="row g-4">
             {[
               {id: 1, title: 'The Glasshouse Loft', loc: 'Downtown Arts District', price: 'High-Tier', img: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1200' },
               {id: 2, title: 'Ivy League Studios', loc: 'University Gate', price: 'Mid-Tier', img: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=1200' },
               {id: 3, title: 'Minimalist Haven', loc: 'Tech Corridor', price: 'Premium', img: 'https://images.unsplash.com/photo-1502672260266-1c1de2d93688?q=80&w=1200' }
             ].map(p => (
                <div className="col-md-4" key={p.id}>
                    <div className="panel p-0 overflow-hidden border-0 shadow-sm position-relative" style={{ borderRadius: 'var(--radius-xl)', height: '400px', cursor: 'pointer' }} onClick={() => navigate('/search')}>
                        <img src={p.img} className="w-100 h-100 object-fit-cover" style={{ transition: 'transform 0.6s ease' }} onMouseOver={e=>e.target.style.transform='scale(1.05)'} onMouseOut={e=>e.target.style.transform='scale(1)'} alt="Property"/>
                        <div className="position-absolute w-100 h-100 top-0 start-0" style={{ background: 'linear-gradient(to top, rgba(15,23,42,0.9), transparent)' }}></div>
                        <div className="position-absolute w-100 bottom-0 start-0 p-4">
                            <span className="badge bg-primary bg-opacity-25 text-white border border-primary rounded-pill mb-2 px-3 py-1 scale-up" style={{ backdropFilter: 'blur(5px)' }}>{p.price}</span>
                            <h4 className="text-white fw-bold mb-1" style={{ fontFamily: 'Outfit' }}>{p.title}</h4>
                            <div className="text-white-50 small"><i className="bi bi-geo-alt-fill text-primary me-1"/> {p.loc}</div>
                        </div>
                    </div>
                </div>
             ))}
         </div>
      </div>
      
    </div>
  )
}
