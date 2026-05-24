import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { notifySuccess, notifyError, notifyInfo } from '@/shared/utils/toast'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api, { getFullImageUrl } from '@/api/axios'
import { useAuth } from '@/modules/auth/context/AuthContext'

export default function LandlordDashboard() {
  const { user }   = useAuth()
  const navigate   = useNavigate()
  const [properties, setProperties] = useState([])
  const [requests, setRequests]     = useState([])
  const [analytics, setAnalytics]   = useState(null)
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    api.get('/analytics/landlord').then(r => setAnalytics(r.data.data)).catch(() => {})
    api.get('/landlord/properties')
      .then(r => { const d = r.data?.data; setProperties(Array.isArray(d) ? d : (d?.content || [])) })
      .catch(() => notifyError('Failed to load properties'))
    api.get('/bookings/landlord')
      .then(r => { const d = r.data?.data; setRequests(Array.isArray(d) ? d : (d?.content || [])) })
      .catch(() => notifyError('Failed to load requests'))
      .finally(() => setLoading(false))
  }, [])

  const handleDelete = async (e, id) => {
    e.preventDefault(); e.stopPropagation()
    if (!window.confirm('Delete this property? This cannot be undone.')) return
    try {
      await api.delete(`/landlord/properties/${id}`)
      setProperties(prev => prev.filter(p => p.id !== id))
      notifySuccess('Property deleted')
    } catch { notifyError('Failed to delete property') }
  }

  const handleBookingAction = async (bookingId, action) => {
    const label = action === 'APPROVED' ? 'approve' : 'reject'
    if (!window.confirm(`${label.charAt(0).toUpperCase() + label.slice(1)} this booking?`)) return
    try {
      const res = await api.patch(`/bookings/${bookingId}/status`, null, { params: { status: action } })
      const updated = res.data.data
      setRequests(prev => prev.map(r => r.id === bookingId ? { ...r, ...updated, status: updated.status || updated.bookingStatus } : r))
      notifySuccess(`Booking ${action === 'APPROVED' ? 'approved' : 'rejected'}`)
    } catch (err) { notifyError(err.response?.data?.message || `Failed to ${label} booking`) }
  }

  const totalRevenue  = analytics?.estimatedRevenue ?? properties.filter(p => p.status === 'RENTED' || p.status === 'OCCUPIED').reduce((s, p) => s + Number(p.pricePerMonth || 0), 0)
  const activeLeases  = analytics?.totalBookings ?? requests.filter(r => r.status === 'CONFIRMED' || r.status === 'APPROVED').length
  const pendingCount  = requests.filter(r => r.status === 'PENDING').length
  const totalViews    = analytics?.totalViews ?? 0

  const chartData = React.useMemo(() => {
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    const map = months.map(name => ({ name, revenue: 0, inquiries: 0 }))
    const now = new Date()
    requests.forEach(r => {
      const d = new Date(r.createdAt || now); const mi = d.getMonth()
      if (mi >= 0 && mi < 12) {
        map[mi].inquiries += 1
        if (r.status === 'APPROVED' || r.status === 'CONFIRMED') {
          const prop = properties.find(p => p.id === r.propertyId)
          map[mi].revenue += prop ? Number(prop.pricePerMonth || 0) : 0
        }
      }
    })
    let start = now.getMonth() - 4; if (start < 0) start = 0
    return map.slice(start, now.getMonth() + 1)
  }, [requests, properties])

  const statusCfg = {
    PENDING:   { bg: 'var(--warning-light)', color: 'var(--amber)',   icon: 'bi-clock-history',    label: 'Pending' },
    APPROVED:  { bg: 'var(--success-light)', color: 'var(--success)', icon: 'bi-check-circle-fill', label: 'Approved' },
    CONFIRMED: { bg: 'var(--success-light)', color: 'var(--success)', icon: 'bi-check-circle-fill', label: 'Confirmed' },
    REJECTED:  { bg: 'var(--danger-light)',  color: 'var(--danger)',  icon: 'bi-x-circle-fill',    label: 'Rejected' },
    CANCELLED: { bg: 'var(--danger-light)',  color: 'var(--danger)',  icon: 'bi-x-circle-fill',    label: 'Cancelled' },
  }

  const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

  if (loading) return <div className="spinner-overlay"><div className="spinner-rh" /></div>

  return (
    <div style={{ background: 'var(--bg-main)', minHeight: 'calc(100vh - 65px)', paddingBottom: '3rem' }}>
      {/* ── HEADER ── */}
      <div style={{ background: 'linear-gradient(135deg, #0d1b3e, var(--bg-base))', padding: '2.5rem 0', marginBottom: '2rem', borderBottom: '1px solid rgba(99,102,241,0.15)' }}>
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div style={{ fontFamily: 'Outfit', fontSize: '0.78rem', fontWeight: 700, color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '0.5rem' }}>
                Landlord Dashboard
              </div>
              <h1 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', color: 'white', margin: 0, letterSpacing: '-0.5px' }}>
                {greeting()}, {user?.fullName?.split(' ')[0] || 'Landlord'} 
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.5)', marginTop: '0.5rem', fontSize: '0.95rem', margin: '0.5rem 0 0' }}>
                {pendingCount > 0 ? `${pendingCount} booking request${pendingCount !== 1 ? 's' : ''} need${pendingCount === 1 ? 's' : ''} your response` : 'No pending requests right now'}
              </p>
            </div>
            <Link to="/landlord/properties/new" className="btn-rh btn-rh-primary" id="dash-add-property">
              <i className="bi bi-plus-lg me-2" />Add Listing
            </Link>
          </div>
        </div>
      </div>

      <div className="container">
        {/* ── KPI CARDS ── */}
        <div className="row g-4 mb-5">
          {[
            { label: 'Total Properties', value: analytics?.totalProperties ?? properties.length, icon: 'bi-buildings-fill',   variant: 'primary', id: 'kpi-props' },
            { label: 'Total Views',      value: totalViews,                                      icon: 'bi-eye-fill',          variant: 'accent',  id: 'kpi-views' },
            { label: 'Pending Requests', value: pendingCount,                                    icon: 'bi-bell-fill',         variant: 'warning', id: 'kpi-pend'  },
            { label: 'Est. Revenue',     value: `Rs. ${Number(totalRevenue).toLocaleString()}`,  icon: 'bi-wallet2',           variant: 'success', id: 'kpi-rev'   },
          ].map(s => (
            <div className="col-6 col-lg-3" key={s.label}>
              <div className={`stat-card stat-card-${s.variant}`} id={s.id}>
                <div className="stat-icon"><i className={`bi ${s.icon}`} /></div>
                <div className="stat-value" style={{ fontSize: typeof s.value === 'string' && s.value.length > 10 ? '1.4rem' : undefined }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── CHART ── */}
        <div className="chart-container mb-5" id="dash-revenue-chart">
          <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem' }}>Performance Overview</h4>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>Booking inquiries & estimated revenue over recent months</p>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="inqGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--success)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--success)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 12, boxShadow: 'var(--shadow-lg)', fontFamily: 'Outfit', color: 'var(--text-main)' }} />
                <Area type="monotone" dataKey="revenue" name="Est. Revenue (Rs.)" stroke="var(--primary)" strokeWidth={2.5} fillOpacity={1} fill="url(#revGrad)" />
                <Area type="monotone" dataKey="inquiries" name="Inquiries" stroke="var(--success)" strokeWidth={2.5} fillOpacity={1} fill="url(#inqGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── MY PROPERTIES ── */}
        <div className="d-flex justify-content-between align-items-center mb-4" id="dash-properties">
          <div>
            <span className="section-label">Listings</span>
            <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>My Properties</h3>
          </div>
          <Link to="/landlord/properties/new" className="btn-rh btn-rh-outline" style={{ padding: '0.5rem 1.1rem', fontSize: '0.85rem' }} id="add-prop-btn">
            <i className="bi bi-plus-lg me-1" />Add New
          </Link>
        </div>

        {properties.length === 0 ? (
          <div className="panel text-center py-5 mb-5">
            <i className="bi bi-houses d-block mb-3" style={{ fontSize: '2.5rem', color: 'var(--border-medium)' }} />
            <h5 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)' }}>No properties listed yet</h5>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Add your first property and start attracting students.</p>
            <Link to="/landlord/properties/new" className="btn-rh btn-rh-primary" id="add-prop-empty">Add Property</Link>
          </div>
        ) : (
          <div className="row g-4 mb-5">
            {properties.map(p => {
              const img = p.images?.[0]?.imageUrl
              const rejected = p.adminRejected
              const statusColor = rejected
                ? 'var(--danger)'
                : p.status === 'AVAILABLE'
                  ? 'var(--success)'
                  : p.status === 'OCCUPIED' || p.status === 'RENTED'
                    ? 'var(--amber)'
                    : 'var(--text-muted)'
              const statusLabel = rejected ? 'REJECTED' : p.status
              return (
                <div className="col-md-6 col-lg-4" key={p.id}>
                  <div style={{ background: 'var(--bg-surface)', borderRadius: 'var(--r-xl)', border: '1px solid var(--border-subtle)', overflow: 'hidden', transition: 'var(--t-normal)' }}
                    onMouseOver={e => { e.currentTarget.style.borderColor = 'var(--border-medium)'; e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = 'var(--shadow-lg)' }}
                    onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border-subtle)'; e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' }}
                    id={`prop-card-${p.id}`}
                  >
                    <div style={{ position: 'relative', height: 200, overflow: 'hidden' }}>
                      <img
                        src={getFullImageUrl(img) || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600&q=60'}
                        alt={p.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={e => { e.target.src = 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600&q=60' }}
                      />
                      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 50%)' }} />
                      {/* 3-dot dropdown */}
                      <div className="position-absolute" style={{ top: 10, right: 10 }}>
                        <div className="dropdown">
                          <button className="d-flex align-items-center justify-content-center border-0 rounded-circle" style={{ width: 34, height: 34, background: 'rgba(0,0,0,0.5)', color: 'white', cursor: 'pointer', backdropFilter: 'blur(4px)' }} data-bs-toggle="dropdown">
                            <i className="bi bi-three-dots-vertical" style={{ fontSize: '0.85rem' }} />
                          </button>
                          <ul className="dropdown-menu dropdown-menu-end">
                            <li><Link className="dropdown-item d-flex gap-2 align-items-center" to={`/properties/${p.id}`} id={`prop-view-${p.id}`}><i className="bi bi-eye" style={{ color: 'var(--primary)' }} />View Public Page</Link></li>
                            <li><Link className="dropdown-item d-flex gap-2 align-items-center" to={`/landlord/properties/${p.id}/edit`} id={`prop-edit-${p.id}`}><i className="bi bi-pencil-square" style={{ color: 'var(--amber)' }} />Edit Listing</Link></li>
                            <li><hr style={{ margin: '0.4rem 0', borderColor: 'var(--border-subtle)' }} /></li>
                            <li><button className="dropdown-item text-danger d-flex gap-2 align-items-center" onClick={e => handleDelete(e, p.id)} id={`prop-del-${p.id}`}><i className="bi bi-trash" />Delete</button></li>
                          </ul>
                        </div>
                      </div>
                      {/* Bottom overlay */}
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                          <span style={{ width: 7, height: 7, borderRadius: '50%', background: statusColor, display: 'inline-block' }} />
                          <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>{statusLabel}</span>
                        </div>
                        <div style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '1rem', color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.55)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <i className="bi bi-geo-alt-fill" style={{ color: 'var(--primary)' }} />{p.city}
                        </div>
                      </div>
                    </div>
                    {rejected && (
                      <div className="px-3 py-2" style={{ background: 'var(--danger-light)', borderTop: '1px solid rgba(239,68,68,0.2)', fontSize: '0.82rem', color: 'var(--danger)' }}>
                        <i className="bi bi-x-octagon-fill me-1" />
                        <strong>Rejected by RentHub moderation.</strong>
                        {p.adminRejectionNote ? ` ${p.adminRejectionNote}` : ' Contact support to appeal.'}
                      </div>
                    )}
                    <div style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700 }}>Monthly Rent</div>
                        <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '1.25rem', color: 'var(--primary)' }}>Rs. {Number(p.pricePerMonth).toLocaleString()}</div>
                      </div>
                      <Link to={`/landlord/properties/${p.id}/edit`} className="btn-rh btn-rh-outline" style={{ padding: '0.4rem 0.9rem', fontSize: '0.8rem' }}>
                        <i className="bi bi-pencil" />
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* ── BOOKING REQUESTS ── */}
        <div id="dash-booking-requests">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <div>
              <span className="section-label">Applications</span>
              <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Booking Requests</h3>
            </div>
            {pendingCount > 0 && (
              <span className="badge-rh badge-rh-warning" style={{ fontSize: '0.8rem', padding: '0.4rem 0.9rem' }}>{pendingCount} pending</span>
            )}
          </div>

          {requests.length === 0 ? (
            <div className="panel text-center py-5">
              <i className="bi bi-inbox d-block mb-3" style={{ fontSize: '2.5rem', color: 'var(--border-medium)' }} />
              <h5 style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)' }}>No requests yet</h5>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Students who apply for your listings will appear here.</p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {requests.map(r => {
                const s = statusCfg[r.status] || statusCfg.PENDING
                return (
                  <div key={r.id} className="panel" style={{ padding: '1.25rem 1.5rem', borderLeft: `3px solid ${s.color}` }} id={`req-${r.id}`}>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                      <div className="d-flex align-items-center gap-3">
                        <div style={{ width: 46, height: 46, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--accent))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: 'Outfit', fontWeight: 700, fontSize: '1rem', overflow: 'hidden', flexShrink: 0 }}>
                          {r.studentImage ? <img src={getFullImageUrl(r.studentImage)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Student" /> : (r.studentName || 'S').charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>{r.studentName || 'Student'}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <span><i className="bi bi-building me-1" style={{ color: 'var(--primary)' }} />{r.propertyTitle || `Property #${r.propertyId}`}</span>
                            {r.moveInDate && <span><i className="bi bi-calendar3 me-1" />Move-in: {new Date(r.moveInDate).toLocaleDateString()}</span>}
                          </div>
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.73rem', fontWeight: 700, padding: '0.3rem 0.8rem', borderRadius: 'var(--r-pill)', background: s.bg, color: s.color, textTransform: 'uppercase' }}>
                          <i className={`bi ${s.icon}`} />{s.label}
                        </span>
                        {r.status === 'PENDING' && (
                          <>
                            <button className="btn-rh btn-rh-success" style={{ padding: '0.35rem 0.9rem', fontSize: '0.82rem' }} onClick={() => handleBookingAction(r.id, 'APPROVED')} id={`approve-${r.id}`}>
                              <i className="bi bi-check-lg me-1" />Accept
                            </button>
                            <button className="btn-rh btn-rh-danger" style={{ padding: '0.35rem 0.9rem', fontSize: '0.82rem' }} onClick={() => handleBookingAction(r.id, 'REJECTED')} id={`reject-${r.id}`}>
                              <i className="bi bi-x-lg me-1" />Reject
                            </button>
                          </>
                        )}
                        <button className="btn-rh btn-rh-ghost" style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem', color: 'var(--accent)' }} onClick={() => navigate('/messages')} id={`msg-${r.id}`}>
                          <i className="bi bi-chat-dots me-1" />Message
                        </button>
                      </div>
                    </div>
                    {r.message && (
                      <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', fontSize: '0.85rem', color: 'var(--text-sub)', fontStyle: 'italic' }}>
                        <i className="bi bi-chat-left-quote me-2" style={{ color: 'var(--primary)' }} />"{r.message}"
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}