import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api, { getFullImageUrl } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'

// Analytics data is now generated dynamically inside the component

// --- Custom Premium Tooltip for Recharts ---
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-3 rounded-4 shadow-lg border" style={{ background: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(10px)', borderColor: 'var(--border-light)' }}>
        <p className="fw-bold text-dark mb-2" style={{ fontFamily: 'Outfit' }}>{label}</p>
        {payload.map((entry, index) => (
          <div key={index} className="d-flex align-items-center gap-2 mb-1" style={{ fontSize: '0.9rem' }}>
            <span className="rounded-circle" style={{ width: 10, height: 10, background: entry.color }}></span>
            <span className="text-muted fw-medium">{entry.name}:</span>
            <span className="fw-bold text-dark">{entry.value}</span>
          </div>
        ))}
      </div>
    )
  }
  return null
}

export default function LandlordDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [properties, setProperties] = useState([])
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch properties and bookings independently so one failure doesn't hide the other
    api.get('/landlord/properties')
      .then(res => {
        const d = res.data?.data
        setProperties(Array.isArray(d) ? d : (d?.content || []))
      })
      .catch(err => {
        console.error('Properties fetch failed:', err)
        toast.error('Failed to load your properties')
      })

    api.get('/bookings/landlord')
      .then(res => {
        const d = res.data?.data
        setRequests(Array.isArray(d) ? d : (d?.content || []))
      })
      .catch(() => toast.error('Failed to load booking requests'))
      .finally(() => setLoading(false))
  }, [])

  const handleDeleteProperty = async (e, id) => {
    e.preventDefault()
    e.stopPropagation()
    if (window.confirm("Are you sure you want to completely delete this property listing? This action cannot be undone.")) {
      try {
        await api.delete(`/landlord/properties/${id}`)
        setProperties(prev => prev.filter(p => p.id !== id))
        toast.success("Property deleted successfully")
      } catch (err) {
        toast.error("Failed to delete property")
      }
    }
  }

  const handleBookingAction = async (bookingId, action) => {
    const label = action === 'APPROVED' ? 'approve' : 'reject'
    if (!window.confirm(`Are you sure you want to ${label} this booking request?`)) return
    try {
      await api.put(`/bookings/${bookingId}/status`, { status: action })
      setRequests(prev => prev.map(r => r.id === bookingId ? { ...r, status: action } : r))
      toast.success(`Booking ${action === 'APPROVED' ? 'approved' : 'rejected'} successfully`)
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${label} booking`)
    }
  }

  // Calculate dynamic KPIs
  const totalRevenue = properties
    .filter(p => p.status === 'RENTED')
    .reduce((sum, p) => sum + Number(p.pricePerMonth), 0)

  const activeLeases = properties.filter(p => p.status === 'RENTED').length
  const pendingRequests = requests.filter(r => r.status === 'PENDING').length

  // --- Dynamic Chart Data Generation ---
  // Calculates Lease Inquiries and Estimated Revenue dynamically over the past 5 months
  const chartData = React.useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const dataMap = months.map(name => ({ name, revenue: 0, inquiries: 0 }))
    
    const now = new Date()
    
    requests.forEach(r => {
       const d = new Date(r.createdAt || now.getTime())
       const monthIndex = d.getMonth()
       if (monthIndex >= 0 && monthIndex < 12) {
          dataMap[monthIndex].inquiries += 1
          
          if (r.status === 'APPROVED') {
             const prop = properties.find(p => p.id === r.propertyId)
             dataMap[monthIndex].revenue += prop ? Number(prop.pricePerMonth) : 0
          }
       }
    })
    
    let startIndex = now.getMonth() - 4 // Last 5 months
    if (startIndex < 0) startIndex = 0
    return dataMap.slice(startIndex, now.getMonth() + 1)
  }, [requests, properties])

  if (loading) return (
    <div className="spinner-overlay" style={{ background: 'var(--bg-main)' }}>
      <div className="spinner-border" style={{ color: 'var(--primary)', width: '3rem', height: '3rem' }} />
    </div>
  )

  return (
    <div className="container py-5">
      {/* ── HEADER ── */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-5">
        <div>
          <h2 className="fw-bolder text-dark mb-1" style={{ fontFamily: 'Outfit', letterSpacing: '-0.5px' }}>
            Welcome back, {user?.fullName?.split(' ')[0] || 'Landlord'}
          </h2>
          <p className="text-muted mb-0">Here is what's happening with your properties today.</p>
        </div>
        <div className="mt-3 mt-md-0">
          <Link to="/landlord/properties/new" className="btn btn-primary rounded-pill px-4 py-2 shadow-sm fw-bold d-flex align-items-center gap-2 hover-lift">
            <i className="bi bi-plus-lg"></i> Add New Listing
          </Link>
        </div>
      </div>

      {/* ── KPI CARDS ── */}
      <div className="row g-4 mb-5">
        {[
          { title: 'Total Properties', value: properties.length, icon: 'bi-buildings', color: 'var(--primary)', bg: 'var(--primary-light)' },
          { title: 'Active Leases', value: activeLeases, icon: 'bi-key', color: '#059669', bg: '#d1fae5' },
          { title: 'Pending Requests', value: pendingRequests, icon: 'bi-bell', color: '#d97706', bg: '#fef3c7' },
          { title: 'Est. Monthly Revenue', value: `Rs. ${totalRevenue.toLocaleString()}`, icon: 'bi-wallet2', color: '#4f46e5', bg: '#e0e7ff' },
        ].map((kpi, idx) => (
          <div className="col-sm-6 col-xl-3" key={idx}>
            <div className="card border-0 p-4 shadow-sm h-100 hover-lift" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
              <div className="d-flex align-items-center gap-3 mb-3">
                <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, background: kpi.bg, color: kpi.color }}>
                  <i className={`bi ${kpi.icon} fs-5`}></i>
                </div>
                <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>{kpi.title}</div>
              </div>
              <h3 className="fw-bolder mb-0" style={{ fontFamily: 'Outfit', color: 'var(--secondary)' }}>{kpi.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* ── ANALYTICS CHART ── */}
      <div className="card border-0 p-4 p-md-5 shadow-sm mb-5" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)' }}>
        <h4 className="fw-bolder mb-4" style={{ fontFamily: 'Outfit' }}>Performance Overview</h4>
        <div style={{ width: '100%', height: 350 }}>
          <ResponsiveContainer>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorInquiries" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-light)" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="revenue" name="Est. Revenue (Rs.)" stroke="var(--primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
              <Area type="monotone" dataKey="inquiries" name="Lease Inquiries" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorInquiries)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── MY PROPERTIES LIST ── */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4 className="fw-bolder mb-0" style={{ fontFamily: 'Outfit' }}>My Properties</h4>
      </div>

      {properties.length === 0 ? (
        <div className="text-center py-5 rounded-4 border border-dashed" style={{ borderColor: 'var(--border-light)', background: 'rgba(0,0,0,0.01)' }}>
          <i className="bi bi-houses text-muted d-block mb-3" style={{ fontSize: '3rem' }}></i>
          <h5 className="fw-bold">No properties listed yet</h5>
          <p className="text-muted mb-4">Start reaching students by adding your first property.</p>
          <Link to="/landlord/properties/new" className="btn btn-primary rounded-pill px-4 py-2">
            Add Property
          </Link>
        </div>
      ) : (
        <div className="row g-4">
          {properties.map(p => (
            <div className="col-md-6 col-lg-4" key={p.id}>
              <div className="card border-0 shadow-sm overflow-hidden h-100 hover-lift position-relative group" style={{ borderRadius: 'var(--radius-xl)' }}>

                {/* Actions Dropdown */}
                <div className="position-absolute top-0 end-0 p-3 z-3">
                  <div className="dropdown">
                    <button className="btn btn-light rounded-circle shadow-sm p-0 d-flex align-items-center justify-content-center" style={{ width: 36, height: 36, opacity: 0.9 }} data-bs-toggle="dropdown">
                      <i className="bi bi-three-dots-vertical"></i>
                    </button>
                    <ul className="dropdown-menu dropdown-menu-end shadow border-0 rounded-3">
                      <li><Link className="dropdown-item py-2 fw-medium" to={`/properties/${p.id}`}><i className="bi bi-eye me-2 text-primary"></i> View Public Page</Link></li>
                      <li><Link className="dropdown-item py-2 fw-medium" to={`/landlord/properties/${p.id}/edit`}><i className="bi bi-pencil-square me-2 text-warning"></i> Edit Listing</Link></li>
                      <li><hr className="dropdown-divider" /></li>
                      <li><button className="dropdown-item py-2 fw-medium text-danger" onClick={(e) => handleDeleteProperty(e, p.id)}><i className="bi bi-trash me-2"></i> Delete</button></li>
                    </ul>
                  </div>
                </div>

                {/* Image */}
                <div className="position-relative" style={{ height: 220 }}>
                <img src={getFullImageUrl(p.images?.[0]?.imageUrl, 'https://placehold.co/600x400?text=No+Photo')} className="w-100 h-100 object-fit-cover" alt={p.title} />
                  <div className="position-absolute w-100 h-100 top-0 start-0" style={{ background: 'linear-gradient(to top, rgba(15,23,42,0.8), transparent)' }}></div>

                  <div className="position-absolute bottom-0 start-0 w-100 p-4">
                    <span className="badge bg-white text-dark rounded-pill px-3 py-2 mb-2 fw-bold" style={{ fontSize: '0.7rem', letterSpacing: '0.5px' }}>
                      <span className={`badge-glow me-2 rounded-circle d-inline-block ${p.status === 'AVAILABLE' ? 'bg-success' : 'bg-warning'}`} style={{ width: 6, height: 6 }}></span>
                      {p.status}
                    </span>
                    <div className="d-flex justify-content-between align-items-end">
                      <div>
                        <h4 className="text-white fw-bolder mb-1 text-truncate" style={{ fontFamily: 'Outfit', maxWidth: '200px' }}>{p.title}</h4>
                        <p className="text-white-50 small mb-0 d-flex align-items-center gap-1 fw-bold">
                          <i className="bi bi-geo-alt-fill text-primary" /> {p.city}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Strip */}
                <div className="p-4 bg-white d-flex justify-content-between align-items-center">
                  <div>
                    <div className="text-muted small text-uppercase mb-1 fw-bold" style={{ fontSize: '0.7rem', letterSpacing: '0.5px' }}>Monthly Rent</div>
                    <h5 className="fw-bolder mb-0" style={{ fontFamily: 'Outfit', color: 'var(--primary)' }}>
                      Rs. {Number(p.pricePerMonth).toLocaleString()}
                    </h5>
                  </div>
                  <Link to={`/landlord/properties/${p.id}/edit`} className="btn btn-outline-primary rounded-circle p-0 d-flex align-items-center justify-content-center" style={{ width: 40, height: 40 }}>
                    <i className="bi bi-pencil"></i>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── BOOKING REQUESTS ── */}
      <div className="mt-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h4 className="fw-bolder mb-1" style={{ fontFamily: 'Outfit' }}>Booking Requests</h4>
            <p className="text-muted mb-0 small">Review and respond to student lease applications</p>
          </div>
          {requests.filter(r => r.status === 'PENDING').length > 0 && (
            <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: '#fef3c7', color: '#d97706', fontSize: '0.8rem' }}>
              {requests.filter(r => r.status === 'PENDING').length} pending
            </span>
          )}
        </div>

        {requests.length === 0 ? (
          <div className="text-center py-5 rounded-4 border border-dashed" style={{ borderColor: 'var(--border-light)', background: 'rgba(0,0,0,0.01)' }}>
            <i className="bi bi-inbox text-muted d-block mb-3" style={{ fontSize: '3rem' }} />
            <h5 className="fw-bold">No booking requests yet</h5>
            <p className="text-muted mb-0">Students who request your listings will appear here.</p>
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {requests.map(r => {
              const statusConfig = {
                PENDING:  { bg: '#fef3c7', color: '#d97706', icon: 'bi-clock-history', label: 'Pending' },
                APPROVED: { bg: '#d1fae5', color: '#059669', icon: 'bi-check-circle-fill', label: 'Approved' },
                REJECTED: { bg: '#fee2e2', color: '#dc2626', icon: 'bi-x-circle-fill', label: 'Rejected' },
              }
              const s = statusConfig[r.status] || statusConfig.PENDING
              return (
                <div key={r.id} className="card border-0 shadow-sm p-4 hover-lift" style={{ borderRadius: 'var(--radius-xl)', background: 'var(--bg-surface)', borderLeft: `4px solid ${s.color}` }}>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                    <div className="d-flex align-items-center gap-3">
                      <div className="rounded-circle text-white d-flex align-items-center justify-content-center fw-bold shadow-sm overflow-hidden"
                        style={{ width: 46, height: 46, fontSize: '1.1rem', background: 'linear-gradient(135deg, var(--primary), var(--accent))', flexShrink: 0 }}>
                        {r.studentImage ? <img src={getFullImageUrl(r.studentImage)} className="w-100 h-100 object-fit-cover" /> : (r.studentName || 'S').charAt(0)}
                      </div>
                      <div>
                        <div className="fw-bolder" style={{ fontFamily: 'Outfit', fontSize: '1rem', color: 'var(--secondary)' }}>
                          {r.studentName || 'Student'}
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.83rem' }}>
                          <i className="bi bi-building me-1" style={{ color: 'var(--primary)' }} />
                          {r.propertyTitle || `Property #${r.propertyId}`}
                          {r.moveInDate && (
                            <span className="ms-2">
                              <i className="bi bi-calendar3 me-1" />
                              Move-in: {new Date(r.moveInDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <span className="badge rounded-pill px-3 py-2 fw-bold d-flex align-items-center gap-1" style={{ background: s.bg, color: s.color, fontSize: '0.8rem' }}>
                        <i className={`bi ${s.icon}`} /> {s.label}
                      </span>
                      {r.status === 'PENDING' && (
                        <>
                          <button
                            className="btn btn-sm fw-bold rounded-pill px-3 d-flex align-items-center gap-1"
                            style={{ background: '#d1fae5', color: '#059669', border: 'none' }}
                            onClick={() => handleBookingAction(r.id, 'APPROVED')}
                          >
                            <i className="bi bi-check-lg" /> Accept
                          </button>
                          <button
                            className="btn btn-sm fw-bold rounded-pill px-3 d-flex align-items-center gap-1"
                            style={{ background: '#fee2e2', color: '#dc2626', border: 'none' }}
                            onClick={() => handleBookingAction(r.id, 'REJECTED')}
                          >
                            <i className="bi bi-x-lg" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {r.message && (
                    <div className="mt-3 pt-3 border-top" style={{ borderColor: 'var(--border-light)' }}>
                      <div className="text-muted" style={{ fontSize: '0.88rem' }}>
                        <i className="bi bi-chat-left-quote me-2 text-primary" />
                        {r.message}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}