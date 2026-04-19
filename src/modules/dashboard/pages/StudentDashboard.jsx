import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'

export default function StudentDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  
  const [bookings, setBookings] = useState([])
  const [favorites, setFavorites] = useState([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/bookings/my').catch(() => ({ data: { data: [] } })),
      api.get('/messages/unread-count').catch(() => ({ data: { data: 0 } })),
      api.get('/favorites').catch(() => ({ data: { data: [] } }))
    ])
      .then(([bRes, mRes, fRes]) => {
        setBookings(bRes.data?.data || [])
        setUnread(mRes.data?.data || 0)
        setFavorites(fRes.data?.data || [])
      })
      .catch(() => toast.error('Failed to load some dashboard data'))
      .finally(() => setLoading(false))
  }, [])

  const pending = bookings.filter(b => b.status === 'PENDING').length
  const approved = bookings.filter(b => b.status === 'APPROVED').length

  const getStatusColor = (status) => {
      switch(status) {
          case 'APPROVED': return 'success';
          case 'PENDING': return 'warning';
          case 'REJECTED': return 'danger';
          case 'CANCELLED': return 'secondary';
          default: return 'warning';
      }
  }

  // Purely dynamic chart based on this week's favorites and bookings!
  const chartData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const dataMap = []
    const today = new Date()
    
    // Create buckets for the last 7 days
    for (let i = 6; i >= 0; i--) {
        const d = new Date(today)
        d.setDate(d.getDate() - i)
        dataMap.push({ name: days[d.getDay()], applications: 0, saves: 0, rawDate: d.toDateString() })
    }
    
    favorites.forEach(f => {
       const fd = new Date(f.createdAt || today.getTime()).toDateString() // Failover if missing
       const match = dataMap.find(d => d.rawDate === fd)
       if (match) match.saves += 1
    })
    
    bookings.forEach(b => {
       const bd = new Date(b.createdAt || today.getTime()).toDateString() // Failover if missing
       const match = dataMap.find(d => d.rawDate === bd)
       if (match) match.applications += 1
    })
    
    return dataMap
  }, [favorites, bookings])

  if (loading) return (
    <div className="spinner-overlay bg-main"><div className="spinner-border text-primary" style={{ width: '3rem', height: '3rem' }} /></div>
  )

  return (
    <div className="container py-5 animate-fade-up">

      {/* Header */}
      <div className="mb-5 border-bottom pb-4 d-flex justify-content-between align-items-end">
        <div>
           <p className="text-muted text-uppercase fw-bold mb-1" style={{ fontSize: '0.85rem', letterSpacing: '1px' }}>Student Hub</p>
           <h1 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', letterSpacing: '-1px' }}>
             Welcome back, {user?.fullName?.split(' ')[0] || 'Student'}.
           </h1>
           <p className="text-muted mb-0 fs-5" style={{ maxWidth: '600px', lineHeight: 1.5 }}>
             You have {pending} pending application{pending !== 1 && 's'} and {unread} unread message{unread !== 1 && 's'}.
           </p>
        </div>
        <Link to="/search" className="btn btn-primary rounded-pill px-4 py-2 d-none d-md-flex align-items-center gap-2 fw-bold shadow-sm hover-lift">
          <i className="bi bi-search" /> Explore Rentals
        </Link>
      </div>

      {/* Stats Row */}
      <div className="row g-4 mb-5">
        {[
          { label: 'Total Applications',  value: bookings.length, icon: 'bi-file-earmark-text-fill', color: 'primary' },
          { label: 'Pending Review',      value: pending,         icon: 'bi-hourglass-split', color: 'warning' },
          { label: 'Approved Leases',     value: approved,        icon: 'bi-check-circle-fill', color: 'success' },
          { label: 'Saved Properties',    value: favorites.length,icon: 'bi-heart-fill', color: 'danger' },
        ].map(s => (
          <div className="col-12 col-sm-6 col-xl-3" key={s.label}>
             <div className="card p-4 h-100 d-flex flex-column justify-content-between border-0 shadow-sm hover-lift transition-all" style={{ background: 'var(--bg-surface)', borderRadius: 'var(--radius-xl)' }}>
                <div className="d-flex justify-content-between align-items-start mb-4">
                  <div className={`rounded-circle d-flex align-items-center justify-content-center bg-${s.color} bg-opacity-10 text-${s.color}`} style={{ width: 48, height: 48 }}>
                    <i className={`bi ${s.icon} fs-5`} />
                  </div>
                </div>
                <div>
                  <div className="text-muted fw-bold small text-uppercase mb-1" style={{ letterSpacing: '0.5px' }}>{s.label}</div>
                  <h2 className={`fw-bolder text-${s.color} mb-0`} style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>
                    {s.value}
                  </h2>
                </div>
             </div>
          </div>
        ))}
      </div>

      {/* Interactive Graph & Actions Row */}
      <div className="row g-4 mb-5">
          {/* Recharts Area Chart for Discovery Activity */}
          <div className="col-12 col-xl-8">
             <div className="card p-4 p-md-5 h-100 shadow-sm border-0" style={{ borderRadius: 'var(--radius-xl)' }}>
                <div className="d-flex justify-content-between align-items-start mb-4">
                    <div>
                       <h4 className="fw-bolder text-dark mb-1" style={{fontFamily: 'Outfit'}}>Weekly Activity Timeline</h4>
                       <p className="text-muted small mb-0">Your lease applications vs saved properties this week</p>
                    </div>
                </div>
                
                {chartData.every(d => d.applications === 0 && d.saves === 0) ? (
                    <div className="d-flex flex-column align-items-center justify-content-center h-100 py-5">
                       <i className="bi bi-graph-up text-muted mb-3" style={{fontSize: '3rem'}} />
                       <h5 className="fw-bold text-dark">No Activity Yet</h5>
                       <p className="text-muted small">Save properties or submit applications to start generating your timeline data.</p>
                   </div>
                ) : (
                    <div style={{ width: '100%', height: 300 }}>
                       <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                              <defs>
                                <linearGradient id="colorApplications" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                                </linearGradient>
                                <linearGradient id="colorSaves" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="var(--danger)" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="var(--danger)" stopOpacity={0}/>
                                </linearGradient>
                              </defs>
                              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} dy={10} />
                              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                              <Tooltip 
                                contentStyle={{ backgroundColor: 'var(--bg-surface)', border: 'none', borderRadius: '12px', boxShadow: 'var(--shadow-lg)' }}
                                labelStyle={{ color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}
                              />
                              <Area type="monotone" dataKey="applications" stroke="var(--primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorApplications)" />
                              <Area type="monotone" dataKey="saves" stroke="var(--danger)" strokeWidth={3} fillOpacity={1} fill="url(#colorSaves)" />
                          </AreaChart>
                       </ResponsiveContainer>
                    </div>
                )}
             </div>
          </div>

          {/* Quick Actions Array */}
          <div className="col-12 col-xl-4">
             <div className="card p-4 p-md-5 h-100 d-flex flex-column shadow-sm border-0" style={{ borderRadius: 'var(--radius-xl)' }}>
                 <div className="mb-4">
                    <h4 className="fw-bolder text-dark mb-1" style={{fontFamily: 'Outfit'}}>Quick Actions</h4>
                    <p className="text-muted small mb-0">Navigate your rental journey</p>
                 </div>
                 <div className="flex-grow-1 d-flex flex-column gap-3">
                     <Link to="/search" className="btn btn-dark w-100 d-flex align-items-center justify-content-between p-3 rounded-4 shadow-sm hover-lift" style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))', border: 'none' }}>
                        <div className="d-flex align-items-center gap-3">
                           <div className="bg-white bg-opacity-25 rounded-circle d-flex align-items-center justify-content-center" style={{ width: 44, height: 44 }}><i className="bi bi-map-fill text-white"/></div>
                           <div className="text-start">
                              <div className="fw-bold text-white fs-6" style={{fontFamily: 'Outfit'}}>Search Map</div>
                              <div className="text-white-50 small" style={{ fontSize: '0.8rem' }}>Find your next home</div>
                           </div>
                        </div>
                        <i className="bi bi-chevron-right text-white-50"/>
                     </Link>

                     <Link to="/student/favorites" className="btn bg-white w-100 d-flex align-items-center justify-content-between p-3 rounded-4 shadow-sm hover-lift border">
                        <div className="d-flex align-items-center gap-3">
                           <div className="bg-danger bg-opacity-10 text-danger rounded-circle d-flex align-items-center justify-content-center" style={{ width: 44, height: 44 }}><i className="bi bi-heart-fill"/></div>
                           <div className="text-start">
                              <div className="fw-bold text-dark fs-6" style={{fontFamily: 'Outfit'}}>Saved Properties</div>
                              <div className="text-muted small" style={{ fontSize: '0.8rem' }}>View your {favorites.length} saved listings</div>
                           </div>
                        </div>
                        <i className="bi bi-chevron-right text-muted"/>
                     </Link>

                     <Link to="/profile" className="btn bg-white w-100 d-flex align-items-center justify-content-between p-3 rounded-4 shadow-sm hover-lift border">
                        <div className="d-flex align-items-center gap-3">
                           <div className="bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center" style={{ width: 44, height: 44 }}><i className="bi bi-shield-lock-fill"/></div>
                           <div className="text-start">
                              <div className="fw-bold text-dark fs-6" style={{fontFamily: 'Outfit'}}>Verify Identity</div>
                              <div className="text-muted small" style={{ fontSize: '0.8rem' }}>Boost your approval odds</div>
                           </div>
                        </div>
                        <i className="bi bi-chevron-right text-muted"/>
                     </Link>
                 </div>
             </div>
          </div>
      </div>

      {/* Saved Properties Section */}
      <div className="mb-4 d-flex justify-content-between align-items-end border-bottom pb-3">
          <div>
            <h2 className="fw-bolder text-dark mb-1" style={{fontFamily: 'Outfit'}}>Saved Properties</h2>
            <p className="text-muted mb-0">Your top choices waiting for a decision</p>
          </div>
          {favorites.length > 0 && (
             <Link to="/student/favorites" className="btn btn-outline-primary rounded-pill btn-sm px-3 fw-bold">View All</Link>
          )}
      </div>

      {favorites.length === 0 ? (
        <div className="card p-5 text-center shadow-sm border-0 mb-5" style={{ borderRadius: 'var(--radius-xl)' }}>
            <div className="mx-auto rounded-circle bg-light d-flex align-items-center justify-content-center mb-4" style={{ width: 80, height: 80 }}>
               <i className="bi bi-heart text-muted fs-2" />
            </div>
            <h4 className="fw-bold text-dark mb-2" style={{fontFamily: 'Outfit'}}>No saved properties</h4>
            <p className="text-muted mb-4">Keep track of homes you love by tapping the heart icon.</p>
            <Link to="/search" className="btn btn-primary px-4 py-2 text-decoration-none rounded-pill shadow-sm mx-auto">Explore the Map</Link>
        </div>
      ) : (
        <div className="row g-4 mb-5">
           {favorites.slice(0, 3).map(f => (
             <div key={f.id} className="col-12 col-md-4">
                <Link to={`/properties/${f.propertyId}`} className="card border-0 shadow-sm h-100 hover-lift text-decoration-none" style={{ borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
                    <img src={f.primaryImageUrl || 'https://placehold.co/400x250?text=No+Image'} className="card-img-top object-fit-cover" style={{ height: 200 }} alt={f.propertyTitle} />
                    <div className="card-body p-4">
                       <span className="badge bg-primary bg-opacity-10 text-primary mb-2 rounded-pill px-3 py-2 fw-bold">Rs. {Number(f.pricePerMonth).toLocaleString()}/mo</span>
                       <h6 className="fw-bolder text-dark fs-5 text-truncate mb-1" style={{fontFamily: 'Outfit'}}>{f.propertyTitle}</h6>
                       <div className="text-muted small">
                          <i className="bi bi-geo-alt-fill text-primary me-1" /> {f.propertyAddress}, {f.propertyCity}
                       </div>
                    </div>
                </Link>
             </div>
           ))}
        </div>
      )}

      {/* Applications Table */}
      <div className="mb-4 d-flex justify-content-between align-items-end border-bottom pb-3">
          <div>
            <h2 className="fw-bolder text-dark mb-1" style={{fontFamily: 'Outfit'}}>Recent Applications</h2>
            <p className="text-muted mb-0">Your lease requests and their current statuses</p>
          </div>
          {bookings.length > 5 && (
             <Link to="/student/bookings" className="btn btn-outline-primary rounded-pill btn-sm px-3 fw-bold">View All</Link>
          )}
      </div>

      {bookings.length === 0 ? (
        <div className="card p-5 text-center shadow-sm border-0" style={{ borderRadius: 'var(--radius-xl)' }}>
            <div className="mx-auto rounded-circle bg-light d-flex align-items-center justify-content-center mb-4" style={{ width: 80, height: 80 }}>
               <i className="bi bi-journal-text text-muted fs-2" />
            </div>
            <h4 className="fw-bold text-dark mb-2" style={{fontFamily: 'Outfit'}}>No applications yet</h4>
            <p className="text-muted mb-4">When you request to lease a property, it will appear here.</p>
        </div>
      ) : (
        <div className="card px-0 py-0 overflow-hidden shadow-sm border-0" style={{ borderRadius: 'var(--radius-xl)' }}>
          <div className="table-responsive custom-scrollbar">
            <table className="table align-middle mb-0" style={{ minWidth: '800px' }}>
              <thead className="bg-light">
                <tr>
                  <th className="py-3 px-4 text-muted border-0 fw-bold" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Property</th>
                  <th className="py-3 px-4 text-muted border-0 fw-bold" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Move-in Date</th>
                  <th className="py-3 px-4 text-muted border-0 fw-bold" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Submitted</th>
                  <th className="py-3 px-4 text-muted border-0 fw-bold" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Status</th>
                  <th className="py-3 px-4 text-muted border-0 fw-bold text-end" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {bookings.slice(0, 5).map(b => (
                  <tr key={b.id} className="bg-white hover-bg-light transition-all cursor-pointer border-bottom" onClick={() => navigate(`/properties/${b.propertyId}`)}>
                    <td className="px-4 py-4">
                      <div className="fw-bold text-dark text-truncate" style={{ fontFamily: 'Outfit', maxWidth: '300px', fontSize: '1.05rem' }}>{b.propertyTitle}</div>
                    </td>
                    <td className="px-4 py-4 text-muted fw-bold">{b.moveInDate}</td>
                    <td className="px-4 py-4 text-muted small">{new Date(b.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-4">
                        <span className={`badge rounded-pill bg-${getStatusColor(b.status)} bg-opacity-10 text-${getStatusColor(b.status)} border border-${getStatusColor(b.status)} px-3 py-2 fw-bolder`} style={{ fontSize: '0.7rem', letterSpacing: '0.5px' }}>{b.status}</span>
                    </td>
                    <td className="px-4 py-4 text-end">
                      <button className="btn btn-sm bg-primary bg-opacity-10 text-primary rounded-pill px-4 py-2 shadow-none border-0 fw-bold hover-lift" onClick={(e) => { e.stopPropagation(); navigate(`/messages`) }}>
                         Message
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
