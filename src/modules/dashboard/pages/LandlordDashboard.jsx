import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import api from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'

export default function LandlordDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  
  const [properties, setProperties] = useState([])
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/landlord/properties').catch(() => ({ data: { data: [] } })),
      api.get('/bookings/landlord').catch(() => ({ data: { data: [] } }))
    ])
      .then(([pRes, bRes]) => {
        setProperties(pRes.data?.data || [])
        setRequests(bRes.data?.data || [])
      })
      .catch(() => toast.error('Failed to load dashboard data'))
      .finally(() => setLoading(false))
  }, [])

  const handleDeleteProperty = async (e, id) => {
    e.preventDefault()
    e.stopPropagation()
    if (window.confirm("Are you sure you want to completely delete this property listing? This action cannot be undone.")) {
      try {
        await api.delete(`/properties/${id}`)
        setProperties(prev => prev.filter(p => p.id !== id))
        toast.success("Property deleted successfully")
      } catch {
        toast.error("Failed to delete property")
      }
    }
  }

  // Purely dynamic calculations from fetched backend data
  const available = properties.filter(p => p.status === 'AVAILABLE').length
  const rented = properties.filter(p => p.status !== 'AVAILABLE').length
  const pendingRequests = requests.filter(r => r.status === 'PENDING')
  
  const totalRent = properties.reduce((acc, p) => acc + Number(p.pricePerMonth || 0), 0)
  const activeRent = properties.filter(p => p.status !== 'AVAILABLE').reduce((acc, p) => acc + Number(p.pricePerMonth || 0), 0)
  const occupancyRate = properties.length > 0 ? ((rented / properties.length) * 100).toFixed(1) : 0

  // Dynamic Chart Generation (Grouping revenue from approved requests by month loosely)
  const chartData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const dataMap = months.map(name => ({ name, value: 0 }))
    
    // We proxy revenue generation strictly off approved bookings' move-in dates
    requests.forEach(r => {
       if (r.status === 'APPROVED' && r.moveInDate) {
          const monthIndex = new Date(r.moveInDate).getMonth()
          if (monthIndex >= 0 && monthIndex < 12) {
             const prop = properties.find(p => p.id === r.propertyId)
             dataMap[monthIndex].value += prop ? Number(prop.pricePerMonth) : 0
          }
       }
    })
    return dataMap
  }, [requests, properties])

  // Dynamic Tasks based strictly on Pending interactions
  const dynamicTasks = pendingRequests.map(req => ({
      id: req.id,
      title: 'Review Lease Request',
      desc: `${req.propertyTitle} - ${new Date(req.createdAt).toLocaleDateString()}`,
      icon: 'bi-file-earmark-check',
      color: 'var(--warning)'
  })).slice(0, 5)

  if (loading) return (
    <div className="spinner-overlay bg-main"><div className="spinner-border text-primary" style={{ width: '3rem', height: '3rem' }} /></div>
  )

  return (
    <div className="container py-5 animate-fade-up">
      
      {/* Header Section */}
      <div className="mb-5 border-bottom pb-4 d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3">
        <div>
          <p className="text-muted text-uppercase fw-bold mb-1" style={{ fontSize: '0.85rem', letterSpacing: '1px' }}>Landlord Portal</p>
          <h1 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', letterSpacing: '-1px' }}>
            Good Morning, {user?.firstName || 'Landlord'}.
          </h1>
          <p className="text-muted mb-0 fs-5">
            You have {properties.length} properties listed. 
            {pendingRequests.length > 0 && (
              <span className="badge bg-warning text-dark ms-2 rounded-pill px-3 py-2 shadow-sm align-middle mb-1">
                <i className="bi bi-bell-fill me-1" /> {pendingRequests.length} Pending Request{pendingRequests.length > 1 && 's'}
              </span>
            )}
          </p>
        </div>
        <Link to="/landlord/properties/new" className="btn btn-primary rounded-pill px-4 py-3 fw-bold shadow hover-lift d-flex align-items-center gap-2">
          <i className="bi bi-plus-lg fs-5" /> List New Property
        </Link>
      </div>

      {/* Dynamic Stats Row */}
      <div className="row g-4 mb-5">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card p-4 h-100 d-flex flex-column justify-content-between outline-on-hover border-0 shadow-sm hover-lift transition-all" style={{ borderRadius: 'var(--radius-xl)' }}>
            <div className="d-flex justify-content-between align-items-start mb-4">
              <div className="rounded-circle d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary" style={{ width: 48, height: 48 }}>
                <i className="bi bi-cash-stack fs-5" />
              </div>
            </div>
            <div>
              <div className="text-muted fw-bold small text-uppercase mb-1">Theoretical Revenue</div>
              <h2 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>
                Rs. {totalRent.toLocaleString()}
              </h2>
              <div className="text-success small fw-bold d-flex align-items-center gap-1">
                 <i className="bi bi-graph-up-arrow"/> Rs. {activeRent.toLocaleString()} Active
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card p-4 h-100 d-flex flex-column justify-content-between outline-on-hover border-0 shadow-sm hover-lift transition-all" style={{ borderRadius: 'var(--radius-xl)' }}>
            <div className="d-flex justify-content-between align-items-start mb-4">
              <div className="rounded-circle d-flex align-items-center justify-content-center bg-info bg-opacity-10 text-info" style={{ width: 48, height: 48 }}>
                <i className="bi bi-buildings-fill fs-5" />
              </div>
            </div>
            <div>
              <div className="text-muted fw-bold small text-uppercase mb-1">Total Properties</div>
              <h2 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>
                {properties.length} Units
              </h2>
              <div className="text-muted small d-flex align-items-center gap-1">
                 <i className="bi bi-check-circle-fill text-success"/> {available} Available
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card p-4 h-100 d-flex flex-column justify-content-between outline-on-hover border-0 shadow-sm hover-lift transition-all" style={{ borderRadius: 'var(--radius-xl)' }}>
            <div className="d-flex justify-content-between align-items-start mb-4">
              <div className="rounded-circle d-flex align-items-center justify-content-center bg-success bg-opacity-10 text-success" style={{ width: 48, height: 48 }}>
                <i className="bi bi-people-fill fs-5" />
              </div>
            </div>
            <div>
              <div className="text-muted fw-bold small text-uppercase mb-1">Rentals Granted</div>
              <h2 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>
                {rented} Approved
              </h2>
              <div className="text-muted small d-flex align-items-center gap-1">
                 <i className="bi bi-inbox-fill text-warning"/> {requests.length} Application{requests.length !== 1 && 's'} Found
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card p-4 h-100 d-flex flex-column justify-content-between outline-on-hover border-0 shadow-sm hover-lift transition-all" style={{ borderRadius: 'var(--radius-xl)' }}>
            <div className="d-flex justify-content-between align-items-start mb-4">
              <div className="rounded-circle d-flex align-items-center justify-content-center text-primary" style={{ width: 48, height: 48, border: '2px dashed var(--primary)' }}>
                <i className="bi bi-pie-chart-fill fs-5" />
              </div>
            </div>
            <div>
              <div className="text-muted fw-bold small text-uppercase mb-1">Occupancy Rate</div>
              <h2 className="fw-bolder text-dark mb-3" style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>
                {occupancyRate}%
              </h2>
              <div className="progress bg-light" style={{ height: '8px', borderRadius: '4px' }}>
                <div className="progress-bar bg-primary" role="progressbar" style={{ width: `${occupancyRate}%`, borderRadius: '4px' }} aria-valuenow={occupancyRate} aria-valuemin="0" aria-valuemax="100"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Section: Chart & Tasks */}
      <div className="row g-4 mb-5">
        {/* Recharts Bar Chart - Made entirely dynamic based on approved requests over months */}
        <div className="col-12 col-xl-8">
          <div className="card p-4 p-md-5 h-100 border-0 shadow-sm" style={{ borderRadius: 'var(--radius-xl)' }}>
             <div className="d-flex justify-content-between align-items-start mb-4">
                <div>
                   <h4 className="fw-bolder text-dark mb-1" style={{fontFamily: 'Outfit'}}>Booking Revenue Trend</h4>
                   <p className="text-muted small mb-0">Projected income based on approved move-in dates</p>
                </div>
             </div>
             
             {chartData.every(d => d.value === 0) ? (
                 <div className="d-flex flex-column align-items-center justify-content-center h-100 py-5">
                     <i className="bi bi-bar-chart text-muted mb-3" style={{fontSize: '3rem'}} />
                     <h5 className="fw-bold text-dark">No Revenue Data Yet</h5>
                     <p className="text-muted small">Approve booking requests to see your financial projections.</p>
                 </div>
             ) : (
                 <div style={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-muted)', fontWeight: 600 }} dy={10} />
                        <Tooltip 
                           cursor={{fill: 'var(--bg-main)'}}
                           contentStyle={{ backgroundColor: 'var(--bg-surface)', border: 'none', borderRadius: '12px', boxShadow: 'var(--shadow-lg)' }}
                           itemStyle={{ color: 'var(--primary)', fontWeight: 700 }}
                           labelStyle={{ color: 'var(--text-muted)' }}
                           formatter={(value) => [`Rs. ${value.toLocaleString()}`, 'Revenue Projection']}
                        />
                        <Bar dataKey="value" radius={[6, 6, 6, 6]}>
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.value > 0 ? 'var(--primary)' : 'var(--bg-main)'} opacity={0.8} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                 </div>
             )}
          </div>
        </div>

        {/* Dynamic Action Tasks */}
        <div className="col-12 col-xl-4">
          <div className="card p-4 p-md-5 h-100 d-flex flex-column border-0 shadow-sm" style={{ borderRadius: 'var(--radius-xl)' }}>
             <div className="mb-4">
                <h4 className="fw-bolder text-dark mb-1" style={{fontFamily: 'Outfit'}}>Pending Actions</h4>
                <p className="text-muted small mb-0">Items requiring your attention</p>
             </div>
             
             {dynamicTasks.length === 0 ? (
                 <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center py-5">
                     <div className="rounded-circle bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center mb-3" style={{width: 60, height:60}}>
                        <i className="bi bi-check2-all fs-2" />
                     </div>
                     <h6 className="fw-bold text-dark">All caught up!</h6>
                     <span className="text-muted small text-center">No pending requests to review.</span>
                 </div>
             ) : (
                 <div className="flex-grow-1 d-flex flex-column justify-content-start gap-3 overflow-auto custom-scrollbar">
                    {dynamicTasks.map(task => (
                      <div key={task.id} className="d-flex align-items-center gap-3 p-3 rounded-4 hover-bg-light transition-all cursor-pointer border" style={{ borderColor: 'var(--border-light)' }} onClick={() => navigate('/landlord/bookings')}>
                         <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 44, height: 44, backgroundColor: `${task.color}15`, color: task.color }}>
                            <i className={`bi ${task.icon} fs-5`} />
                         </div>
                         <div>
                            <h6 className="fw-bold text-dark mb-0 fs-6" style={{fontFamily: 'Outfit'}}>{task.title}</h6>
                            <small className="text-muted">{task.desc}</small>
                         </div>
                      </div>
                    ))}
                 </div>
             )}
             
             <div className="pt-4 mt-2 border-top">
                <Link to="/landlord/bookings" className="btn btn-outline-primary w-100 rounded-pill fw-bold hover-lift">
                   Manage All Bookings
                </Link>
             </div>
          </div>
        </div>
      </div>

      {/* Active Listings / Portfolio */}
      <div className="mb-4 d-flex justify-content-between align-items-end border-bottom pb-4">
          <div>
            <h2 className="fw-bolder text-dark mb-1" style={{fontFamily: 'Outfit'}}>My Properties</h2>
            <p className="text-muted mb-0">Manage your architectural portfolio</p>
          </div>
          <div className="d-flex gap-2">
             <button className="btn btn-dark rounded-circle shadow-sm" style={{ width: 44, height: 44 }}><i className="bi bi-grid-fill"/></button>
          </div>
      </div>

      {properties.length === 0 ? (
        <div className="card p-5 text-center border-0 shadow-sm mb-5" style={{ borderRadius: 'var(--radius-xl)' }}>
            <div className="mx-auto rounded-circle bg-light d-flex align-items-center justify-content-center mb-4" style={{ width: 80, height: 80 }}>
               <i className="bi bi-houses text-muted fs-2" />
            </div>
            <h4 className="fw-bold text-dark mb-2" style={{fontFamily: 'Outfit'}}>No properties found</h4>
            <p className="text-muted mb-4">Start generating revenue by listing your first rental unit.</p>
            <Link to="/landlord/properties/new" className="btn btn-primary px-5 py-3 text-decoration-none rounded-pill shadow-sm mx-auto fw-bold">Post First Listing</Link>
        </div>
      ) : (
        <div className="row g-4 mb-5">
            {properties.map((p, index) => (
                <div key={p.id} className={`col-12 ${index === 0 ? 'col-lg-8' : 'col-lg-4'}`}>
                   <div className="position-relative w-100 rounded-lg shadow-sm hover-lift" style={{ height: index === 0 ? '450px' : '300px', borderRadius: 'var(--radius-xl)' }}>
                      <Link to={`/properties/${p.id}`} className="d-block w-100 h-100 overflow-hidden text-decoration-none rounded-inherit">
                         <img src={p.images?.[0]?.imageUrl || 'https://placehold.co/1200x800'} alt={p.title} className="w-100 h-100 object-fit-cover" style={{ transition: 'transform 0.6s ease' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'} onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'} onError={e => { e.target.src = 'https://placehold.co/1200x800?text=No+Image' }}/>
                         
                         {/* Gradient Overlay for Text Visibility */}
                         <div className="position-absolute top-0 start-0 w-100 h-100" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0) 40%, rgba(15,23,42,0.9) 100%)', pointerEvents: 'none' }}></div>
                      </Link>

                      {/* Overlaid Edit & Delete Buttons */}
                      <div className="position-absolute top-0 end-0 p-3 d-flex gap-2 z-2">
                        <button className="btn btn-light rounded-circle shadow-sm d-flex align-items-center justify-content-center" style={{ width: 40, height: 40, backdropFilter: 'blur(4px)', background: 'rgba(255,255,255,0.9)' }} onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigate(`/landlord/properties/${p.id}/edit`) }}>
                           <i className="bi bi-pencil-fill text-primary" />
                        </button>
                        <button className="btn btn-danger rounded-circle shadow-sm d-flex align-items-center justify-content-center" style={{ width: 40, height: 40 }} onClick={(e) => handleDeleteProperty(e, p.id)}>
                           <i className="bi bi-trash3-fill" />
                        </button>
                      </div>

                      <div className="position-absolute bottom-0 start-0 w-100 p-4 z-1 pointer-events-none">
                          <span className="badge rounded-pill text-white mb-3 shadow-sm px-3 py-2 fw-bold" style={{ backgroundColor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.3)', letterSpacing: '0.5px' }}>
                             <span className={`badge-glow me-2 rounded-circle d-inline-block ${p.status === 'AVAILABLE' ? 'bg-success' : 'bg-warning'}`} style={{width: 6, height: 6}}></span>
                             {p.status}
                          </span>
                          <div className="d-flex justify-content-between align-items-end">
                              <div>
                                 <h3 className="text-white fw-bolder mb-1" style={{fontFamily: 'Outfit'}}>{p.title}</h3>
                                 <p className="text-white-50 small mb-0 d-flex align-items-center gap-1 fw-bold">
                                    <i className="bi bi-geo-alt-fill text-primary"/> {p.city}
                                 </p>
                              </div>
                              <div className="text-end">
                                 <div className="text-white-50 small text-uppercase mb-1 fw-bold" style={{fontSize: '0.7rem', letterSpacing: '0.5px'}}>Monthly Rent</div>
                                 <h3 className="text-white fw-bolder mb-0" style={{fontFamily: 'Outfit', color: 'var(--success)'}}>
                                    Rs. {Number(p.pricePerMonth).toLocaleString()}
                                 </h3>
                              </div>
                          </div>
                      </div>
                   </div>
                </div>
            ))}
        </div>
      )}
    </div>
  )
}
