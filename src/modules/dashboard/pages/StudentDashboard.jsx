import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'

const MOCK_ACTIVITY_DATA = [
  { name: 'Mon', views: 4, saves: 1 },
  { name: 'Tue', views: 7, saves: 2 },
  { name: 'Wed', views: 2, saves: 0 },
  { name: 'Thu', views: 9, saves: 3 },
  { name: 'Fri', views: 12, saves: 5 },
  { name: 'Sat', views: 15, saves: 8 },
  { name: 'Sun', views: 5, saves: 1 },
]

export default function StudentDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [bookings, setBookings] = useState([])
  const [unread, setUnread]     = useState(0)
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/bookings/my'),
      api.get('/messages/unread-count'),
    ])
      .then(([bRes, mRes]) => {
        setBookings(bRes.data.data)
        setUnread(mRes.data.data)
      })
      .catch(() => toast.error('Failed to load dashboard data'))
      .finally(() => setLoading(false))
  }, [])

  const pending  = bookings.filter(b => b.status === 'PENDING').length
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

  if (loading) return (
    <div className="spinner-overlay"><div className="spinner-border" style={{ color: 'var(--primary)' }} /></div>
  )

  return (
    <div className="container py-5 animate-fade-up">

      {/* Header */}
      <div className="mb-5 border-bottom pb-4">
        <p className="text-muted text-uppercase fw-bold mb-1" style={{ fontSize: '0.85rem', letterSpacing: '1px' }}>Student Hub</p>
        <h1 className="fw-bolder text-dark mb-2" style={{ fontFamily: 'Outfit', fontSize: '3.5rem', letterSpacing: '-1px' }}>
          Welcome back, {user?.fullName?.split(' ')[0]}.
        </h1>
        <p className="text-muted mb-0 fs-5" style={{ maxWidth: '600px', lineHeight: 1.5 }}>
          You have {pending} pending application{pending !== 1 && 's'} and {unread} unread message{unread !== 1 && 's'}.
        </p>
      </div>

      {/* Stats Row */}
      <div className="row g-4 mb-5">
        {[
          { label: 'Total Applications',  value: bookings.length, icon: 'bi-file-earmark-text-fill', color: 'primary' },
          { label: 'Pending Review',      value: pending,         icon: 'bi-hourglass-split', color: 'warning' },
          { label: 'Approved Leases',     value: approved,        icon: 'bi-check-circle-fill', color: 'success' },
          { label: 'Unread Messages',     value: unread,          icon: 'bi-chat-dots-fill', color: 'accent' },
        ].map((s, idx) => (
          <div className="col-12 col-sm-6 col-xl-3" key={s.label}>
             <div className="panel p-4 h-100 d-flex flex-column justify-content-between outline-on-hover transition-all border-0 shadow-sm" style={{ background: 'var(--bg-surface)' }}>
                <div className="d-flex justify-content-between align-items-start mb-4">
                  <div className={`rounded-3 d-flex align-items-center justify-content-center bg-${s.color} bg-opacity-10 text-${s.color}`} style={{ width: 44, height: 44 }}>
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
             <div className="panel p-4 h-100 shadow-sm">
                <div className="d-flex justify-content-between align-items-start mb-4">
                    <div>
                       <h4 className="fw-bold text-dark mb-1" style={{fontFamily: 'Outfit'}}>Discovery Activity</h4>
                       <p className="text-muted small mb-0">Properties viewed vs saved this week</p>
                    </div>
                </div>
                <div style={{ width: '100%', height: 300 }}>
                   <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={MOCK_ACTIVITY_DATA} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorSaves" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: 'var(--bg-surface)', border: 'none', borderRadius: '12px', boxShadow: 'var(--shadow-lg)' }}
                            labelStyle={{ color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}
                          />
                          <Area type="monotone" dataKey="views" stroke="var(--primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorViews)" />
                          <Area type="monotone" dataKey="saves" stroke="var(--accent)" strokeWidth={3} fillOpacity={1} fill="url(#colorSaves)" />
                      </AreaChart>
                   </ResponsiveContainer>
                </div>
             </div>
          </div>

          {/* Quick Actions Array */}
          <div className="col-12 col-xl-4">
             <div className="panel p-4 h-100 d-flex flex-column shadow-sm">
                 <div className="mb-4">
                    <h4 className="fw-bold text-dark mb-1" style={{fontFamily: 'Outfit'}}>Quick Actions</h4>
                    <p className="text-muted small mb-0">Navigate your rental journey</p>
                 </div>
                 <div className="flex-grow-1 d-flex flex-column gap-3">
                     <Link to="/search" className="btn btn-dark w-100 d-flex align-items-center justify-content-between p-3 rounded-3" style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))', border: 'none' }}>
                        <div className="d-flex align-items-center gap-3">
                           <div className="bg-white bg-opacity-25 rounded-circle d-flex align-items-center justify-content-center" style={{ width: 40, height: 40 }}><i className="bi bi-map-fill text-white"/></div>
                           <div className="text-start">
                              <div className="fw-bold text-white" style={{fontFamily: 'Outfit'}}>Search Map</div>
                              <div className="text-white-50 small">Find your next home</div>
                           </div>
                        </div>
                        <i className="bi bi-chevron-right text-white-50"/>
                     </Link>

                     <Link to="/student/bookings" className="btn w-100 d-flex align-items-center justify-content-between p-3 rounded-3" style={{ background: 'var(--bg-main)', border: '1px solid var(--border-light)' }}>
                        <div className="d-flex align-items-center gap-3">
                           <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center" style={{ width: 40, height: 40 }}><i className="bi bi-journal-text"/></div>
                           <div className="text-start">
                              <div className="fw-bold text-dark" style={{fontFamily: 'Outfit'}}>My Applications</div>
                              <div className="text-muted small">Track approval status</div>
                           </div>
                        </div>
                        <i className="bi bi-chevron-right text-muted"/>
                     </Link>

                     <Link to="/profile" className="btn w-100 d-flex align-items-center justify-content-between p-3 rounded-3" style={{ background: 'var(--bg-main)', border: '1px solid var(--border-light)' }}>
                        <div className="d-flex align-items-center gap-3">
                           <div className="bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center" style={{ width: 40, height: 40 }}><i className="bi bi-shield-lock-fill"/></div>
                           <div className="text-start">
                              <div className="fw-bold text-dark" style={{fontFamily: 'Outfit'}}>Verify Identity</div>
                              <div className="text-muted small">Boost your approval odds</div>
                           </div>
                        </div>
                        <i className="bi bi-chevron-right text-muted"/>
                     </Link>
                 </div>
             </div>
          </div>
      </div>

      {/* Applications Table */}
      <div className="mb-4 d-flex justify-content-between align-items-end border-bottom pb-3">
          <div>
            <h2 className="fw-bold text-dark mb-1" style={{fontFamily: 'Outfit'}}>Recent Applications</h2>
            <p className="text-muted mb-0">Your lease requests and their current statuses</p>
          </div>
      </div>

      {bookings.length === 0 ? (
        <div className="panel p-5 text-center shadow-sm">
            <h4 className="fw-bold text-dark mb-3" style={{fontFamily: 'Outfit'}}>No applications yet</h4>
            <Link to="/search" className="btn-rh btn-rh-primary px-4 py-2 text-decoration-none rounded-pill">Explore the Map</Link>
        </div>
      ) : (
        <div className="panel px-0 py-0 overflow-hidden shadow-sm">
          <div className="table-responsive custom-scrollbar">
            <table className="table align-middle mb-0" style={{ minWidth: '800px' }}>
              <thead className="bg-light" style={{ borderColor: 'var(--border-light)' }}>
                <tr>
                  <th className="py-3 px-4 text-muted border-0" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Property</th>
                  <th className="py-3 px-4 text-muted border-0" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Move-in Date</th>
                  <th className="py-3 px-4 text-muted border-0" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Submitted</th>
                  <th className="py-3 px-4 text-muted border-0" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Status</th>
                  <th className="py-3 px-4 text-muted border-0 text-end" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Action</th>
                </tr>
              </thead>
              <tbody style={{ borderColor: 'var(--border-light)' }}>
                {bookings.map(b => (
                  <tr key={b.id} className="bg-white" style={{ transition: 'background 0.2s' }} onMouseOver={e => e.currentTarget.style.background = 'var(--bg-main)'} onMouseOut={e => e.currentTarget.style.background = 'white'} onClick={() => navigate(`/properties/${b.propertyId}`)}>
                    <td className="px-4 py-3" style={{ cursor: 'pointer' }}>
                      <div className="fw-bold text-dark text-truncate" style={{ fontFamily: 'Outfit', maxWidth: '300px' }}>{b.propertyTitle}</div>
                    </td>
                    <td className="px-4 py-3 text-muted fw-bold">{b.moveInDate}</td>
                    <td className="px-4 py-3 text-muted small">{new Date(b.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                        <span className={`badge rounded-pill bg-${getStatusColor(b.status)} bg-opacity-10 text-${getStatusColor(b.status)} border border-${getStatusColor(b.status)} px-3 py-1`} style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>{b.status}</span>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button className="btn btn-sm btn-light text-primary rounded-pill px-3 shadow-none border" onClick={(e) => { e.stopPropagation(); navigate(`/messages`) }}>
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
