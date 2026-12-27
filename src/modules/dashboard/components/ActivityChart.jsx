import React from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const TICK = { fill: 'var(--text-muted)', fontSize: 13 }

/** series: [[dataKey, label, colour]] */
export default function ActivityChart({ data, series, height = 260 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 0, left: -28, bottom: 0 }} barGap={3}>
          <CartesianGrid vertical={false} stroke="var(--border-subtle)" />
          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={TICK} dy={6} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={TICK} />
          <Tooltip cursor={{ fill: 'var(--bg-elevated)' }} contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: 12, color: 'var(--text-main)' }} />
          <Legend iconType="circle" iconSize={9} wrapperStyle={{ paddingTop: 12 }} formatter={label => <span style={{ color: 'var(--text-sub)' }}>{label}</span>} />
          {series.map(([key, label, color]) => <Bar key={key} dataKey={key} name={label} fill={color} radius={[5, 5, 0, 0]} maxBarSize={26} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
