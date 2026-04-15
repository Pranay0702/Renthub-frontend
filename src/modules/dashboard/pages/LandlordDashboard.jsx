import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'

const INITIAL_CHART_DATA = [
  { name: 'JAN', value: 12000 },
  { name: 'FEB', value: 14500 },
  { name: 'MAR', value: 13000 },
  { name: 'APR', value: 18000 },
  { name: 'MAY', value: 20000 },
  { name: 'JUN', value: 24850 },
  { name: 'JUL', value: 21000 },
  { name: 'AUG', value: 22500 },
  { name: 'SEP', value: 23000 },
  { name: 'OCT', value: 26000 },
  { name: 'NOV', value: 24850 },
  { name: 'DEC', value: 0 }
]

const UPCOMING_TASKS = [
  { id: 1, type: 'Maintenance', title: 'Unit 4B Leak', desc: 'Scheduled for Tomorrow, 10 AM', icon: 'bi-wrench-adjustable', color: '#EF4444' },
  { id: 2, type: 'Lease', title: 'Renew: The Ivy Lofts', desc: 'Expires in 14 days', icon: 'bi-journal-check', color: '#10B981' },
  { id: 3, type: 'Inspection', title: 'Unit 2A Inspection', desc: 'Move-out audit pending', icon: 'bi-clipboard-check', color: '#64748B' }
]

export default function LandlordDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [properties, setProperties] = useState([])
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    api.get('/landlord/properties')
      .then(res => setProperties(res.data.data))
      .catch(() => toast.error('Failed to load properties'))
      .finally(() => setLoading(false))
  }, [])

  const available = properties.filter(p => p.status === 'AVAILABLE').length
  const rented    = properties.filter(p => p.status === 'RENTED').length
  
  // Calculate total monthly rent of all properties just for aesthetics
  const totalRent = properties.reduce((acc, p) => acc + Number(p.pricePerMonth), 0) || 24850

  if (loading) return (
    <div className="spinner-overlay"><div className="spinner-border" style={{ color: 'var(--primary)' }} /></div>
  )

  return (
    <div className="container py-5 animate-fade-up">
      
      {/* Header Section */}
      <div className="mb-5">
        <p className="text-muted text-uppercase fw-bold mb-1" style={{ fontSize: '0.85rem', letterSpacing: '1px' }}>Overview</p>
        <h1 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: '3.5rem', letterSpacing: '-1px' }}>
          Good Morning, {user?.firstName || 'Landlord'}.
        </h1>
        <p className="text-muted mb-0 fs-5" style={{ maxWidth: '600px', lineHeight: 1.5 }}>
          Your portfolio is performing at 98% occupancy this quarter. Three renewals are pending review.
        </p>
      </div>

      {/* Dynamic Stats Row */}
      <div className="row g-4 mb-5">
        {/* Stat 1: Revenue */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="panel p-4 h-100 d-flex flex-column justify-content-between outline-on-hover transition-all">
            <div className="d-flex justify-content-between align-items-start mb-4">
              <div className="rounded-2 d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary" style={{ width: 44, height: 44 }}>
                <i className="bi bi-cash-stack fs-5" />
              </div>
            </div>
            <div>
              <div className="text-muted fw-bold small text-uppercase mb-1">Monthly Revenue</div>
              <h2 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>
                Rs. {totalRent.toLocaleString()}
              </h2>
              <div className="text-success small fw-bold d-flex align-items-center gap-1">
                 <i className="bi bi-graph-up-arrow"/> +12.5% from last month
              </div>
            </div>
          </div>
        </div>

        {/* Stat 2: Total Properties */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="panel p-4 h-100 d-flex flex-column justify-content-between outline-on-hover transition-all">
            <div className="d-flex justify-content-between align-items-start mb-4">
              <div className="rounded-2 d-flex align-items-center justify-content-center bg-info bg-opacity-10 text-info" style={{ width: 44, height: 44 }}>
                <i className="bi bi-house-door-fill fs-5" />
              </div>
            </div>
            <div>
              <div className="text-muted fw-bold small text-uppercase mb-1">Total Properties</div>
              <h2 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>
                {properties.length} Units
              </h2>
              <div className="text-muted small d-flex align-items-center gap-1">
                 <i className="bi bi-check-circle-fill text-success"/> 100% maintenance uptime
              </div>
            </div>
          </div>
        </div>

        {/* Stat 3: Tenants */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="panel p-4 h-100 d-flex flex-column justify-content-between outline-on-hover transition-all">
            <div className="d-flex justify-content-between align-items-start mb-4">
              <div className="rounded-2 d-flex align-items-center justify-content-center bg-success bg-opacity-10 text-success" style={{ width: 44, height: 44 }}>
                <i className="bi bi-people-fill fs-5" />
              </div>
            </div>
            <div>
              <div className="text-muted fw-bold small text-uppercase mb-1">Active Tenants</div>
              <h2 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>
                {rented * 2 || 28} Residents
              </h2>
              <div className="text-muted small d-flex align-items-center gap-1">
                 <i className="bi bi-star-fill text-warning"/> 4.9 Avg. Rating
              </div>
            </div>
          </div>
        </div>

        {/* Stat 4: Occupancy */}
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="panel p-4 h-100 d-flex flex-column justify-content-between outline-on-hover transition-all">
            <div className="d-flex justify-content-between align-items-start mb-4">
              <div className="rounded-2 d-flex align-items-center justify-content-center text-primary" style={{ width: 44, height: 44, border: '2px dashed var(--primary)' }}>
                <i className="bi bi-pie-chart-fill fs-5" />
              </div>
            </div>
            <div>
              <div className="text-muted fw-bold small text-uppercase mb-1">Occupancy Rate</div>
              <h2 className="fw-bolder text-dark mb-3" style={{ fontFamily: 'Outfit', fontSize: '2.5rem' }}>
                98.2%
              </h2>
              <div className="progress" style={{ height: '6px' }}>
                <div className="progress-bar bg-primary" role="progressbar" style={{ width: '98.2%' }} aria-valuenow="98.2" aria-valuemin="0" aria-valuemax="100"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Section: Chart & Tasks */}
      <div className="row g-4 mb-5">
        {/* Recharts Bar Chart */}
        <div className="col-12 col-xl-8">
          <div className="panel p-4 h-100">
             <div className="d-flex justify-content-between align-items-start mb-4">
                <div>
                   <h4 className="fw-bold text-dark mb-1" style={{fontFamily: 'Outfit'}}>Financial Growth</h4>
                   <p className="text-muted small mb-0">Year-to-date performance vs budget</p>
                </div>
                <select className="form-select w-auto border-0 shadow-none bg-light text-muted fw-bold rounded-pill text-uppercase" style={{fontSize: '0.8rem'}}>
                    <option>2026</option>
                    <option>2025</option>
                </select>
             </div>
             <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={INITIAL_CHART_DATA} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--text-muted)', fontWeight: 600 }} dy={10} />
                    <Tooltip 
                       cursor={{fill: 'var(--bg-main)'}}
                       contentStyle={{ backgroundColor: 'var(--bg-surface)', border: 'none', borderRadius: '12px', boxShadow: 'var(--shadow-lg)' }}
                       itemStyle={{ color: 'var(--primary)', fontWeight: 700 }}
                       labelStyle={{ color: 'var(--text-muted)' }}
                       formatter={(value) => [`Rs. ${value.toLocaleString()}`, 'Revenue']}
                    />
                    <Bar dataKey="value" radius={[6, 6, 6, 6]}>
                      {INITIAL_CHART_DATA.map((entry, index) => (
                        <cell key={`cell-${index}`} fill={index === 10 ? 'var(--accent)' : 'var(--primary)'} opacity={index === 10 ? 1 : 0.8} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
             </div>
          </div>
        </div>

        {/* Upcoming Tasks */}
        <div className="col-12 col-xl-4">
          <div className="panel p-4 h-100 d-flex flex-column">
             <div className="mb-4">
                <h4 className="fw-bold text-dark mb-1" style={{fontFamily: 'Outfit'}}>Upcoming Tasks</h4>
                <p className="text-muted small mb-0">Action items for this week</p>
             </div>
             <div className="flex-grow-1 d-flex flex-column justify-content-center gap-4">
                {UPCOMING_TASKS.map(task => (
                  <div key={task.id} className="d-flex align-items-center gap-3">
                     <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, backgroundColor: `${task.color}15`, color: task.color }}>
                        <i className={`bi ${task.icon} fs-5`} />
                     </div>
                     <div>
                        <h6 className="fw-bold text-dark mb-0" style={{fontFamily: 'Outfit'}}>{task.title}</h6>
                        <small className="text-muted">{task.desc}</small>
                     </div>
                  </div>
                ))}
             </div>
             <div className="pt-4 mt-3 border-top">
                <Link to="/messages" className="text-primary text-decoration-none fw-bold small d-flex align-items-center gap-1">
                   View All Tasks <i className="bi bi-arrow-right" />
                </Link>
             </div>
          </div>
        </div>
      </div>

      {/* Active Listings / Portfolio */}
      <div className="mb-4 d-flex justify-content-between align-items-end border-bottom pb-3">
          <div>
            <h2 className="fw-bold text-dark mb-1" style={{fontFamily: 'Outfit'}}>Active Listings</h2>
            <p className="text-muted mb-0">Your current architectural portfolio</p>
          </div>
          <div className="d-flex gap-2">
             <button className="btn btn-dark rounded-circle" style={{ width: 44, height: 44 }}><i className="bi bi-grid-fill"/></button>
             <button className="btn btn-light border text-muted rounded-circle" style={{ width: 44, height: 44 }}><i className="bi bi-list-ul"/></button>
          </div>
      </div>

      {properties.length === 0 ? (
        <div className="panel p-5 text-center">
            <h4 className="fw-bold text-dark mb-3">No active properties</h4>
            <Link to="/landlord/properties/new" className="btn-rh btn-rh-primary px-4 py-2 text-decoration-none rounded-pill">Post Listing</Link>
        </div>
      ) : (
        <div className="row g-4">
            {properties.map((p, index) => (
                <div key={p.id} className={`col-12 ${index === 0 ? 'col-lg-8' : 'col-lg-4'}`}>
                   <Link to={`/landlord/properties/${p.id}/edit`} className="d-block text-decoration-none position-relative overflow-hidden w-100 property-bare-card" style={{ height: index === 0 ? '450px' : '300px', borderRadius: 'var(--radius-xl)' }} onMouseOver={e => e.currentTarget.querySelector('img').style.transform = 'scale(1.05)'} onMouseOut={e => e.currentTarget.querySelector('img').style.transform = 'scale(1)'}>
                      <img src={p.images?.[0]?.imageUrl || 'https://placehold.co/1200x800'} alt={p.title} className="w-100 h-100 object-fit-cover" style={{ transition: 'transform 0.6s ease' }} onError={e => { e.target.src = 'https://placehold.co/1200x800?text=No+Image' }}/>
                      
                      {/* Gradient Overlay for Text Visibility */}
                      <div className="position-absolute top-0 start-0 w-100 h-100" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0) 40%, rgba(15,23,42,0.9) 100%)' }}></div>

                      <div className="position-absolute bottom-0 start-0 w-100 p-4">
                          <span className="badge rounded-pill text-white mb-3 shadow-sm" style={{ backgroundColor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.3)', padding: '0.4rem 0.8rem', fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                             {p.status}
                          </span>
                          <div className="d-flex justify-content-between align-items-end">
                              <div>
                                 <h3 className="text-white fw-bold mb-1" style={{fontFamily: 'Outfit'}}>{p.title}</h3>
                                 <p className="text-white-50 small mb-0 d-flex align-items-center gap-1">
                                    <i className="bi bi-geo-alt-fill"/> {p.city}
                                 </p>
                              </div>
                              <div className="text-end">
                                 <div className="text-white-50 small text-uppercase mb-1" style={{fontSize: '0.7rem', letterSpacing: '0.5px'}}>Monthly Rent</div>
                                 <h3 className="text-white fw-bold mb-0" style={{fontFamily: 'Outfit', color: 'var(--accent) !important'}}>
                                    Rs. {Number(p.pricePerMonth).toLocaleString()}
                                 </h3>
                              </div>
                          </div>
                      </div>
                   </Link>
                </div>
            ))}
        </div>
      )}
    </div>
  )
}
