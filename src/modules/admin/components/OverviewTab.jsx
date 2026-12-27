import React from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function OverviewTab({ stats, verificationCount, onOpen }) {
  const roleChartData = [
    { name: 'Students', value: stats.totalStudents || 0, color: '#0f766e' },
    { name: 'Landlords', value: stats.totalLandlords || 0, color: '#d9902f' },
  ].filter(d => d.value > 0)
  const platformChartData = [
    { name: 'Listings', value: stats.totalProperties || 0 },
    { name: 'Bookings', value: stats.totalBookings || 0 },
    { name: 'Open reports', value: stats.pendingReports || 0 },
    { name: 'Pending verify', value: stats.pendingVerifications || verificationCount || 0 },
  ]

  return (
    <div className="animate-fade-up">
      <div className="stats">
        {[['People', stats.totalUsers, 'users', `${stats.totalStudents} students, ${stats.totalLandlords} landlords`], ['Homes listed', stats.totalProperties, 'properties'],
          ['Bookings', stats.totalBookings, 'bookings'], ['Waiting for verification', verificationCount, 'verifications'], ['Open complaints', stats.pendingReports, 'reports']].map(([label, value, tab, more]) => (
          <button key={tab} type="button" onClick={() => onOpen(tab)}><strong>{value}</strong><span>{label}{more && <><br />{more}</>}</span></button>
        ))}
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <div className="card border-0 p-4 h-100" >
            <h5 className="fw-bold mb-1" style={{ fontFamily: 'Outfit' }}>Users by role</h5>
            <p className="text-muted small mb-3">Student vs landlord distribution</p>
            <div style={{ height: 240 }}>
              {roleChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={roleChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}>
                      {roleChartData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, fontFamily: 'Outfit' }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-muted text-center py-5">No user data yet</div>
              )}
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card border-0 p-4 h-100" >
            <h5 className="fw-bold mb-1" style={{ fontFamily: 'Outfit' }}>Platform activity</h5>
            <p className="text-muted small mb-3">Listings, bookings, and moderation queue</p>
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platformChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, fontFamily: 'Outfit' }} />
                  <Bar dataKey="value" fill="var(--primary)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}
