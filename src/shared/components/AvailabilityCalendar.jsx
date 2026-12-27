import React, { useMemo } from 'react'
import { toLocalDateString } from '@/shared/utils/dates'

const STATUS_STYLE = {
  AVAILABLE: { bg: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#34d399', label: 'Available' },
  RESERVED: { bg: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.35)', color: '#fbbf24', label: 'Reserved' },
  OCCUPIED: { bg: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#f87171', label: 'Occupied' },
}

export default function AvailabilityCalendar({ slots = [], editable = false, onSetStatus }) {
  const weeks = useMemo(() => {
    const map = new Map()
    slots.forEach(s => {
      const d = s.slotDate || s.date
      if (!d) return
      map.set(d, s.status || 'AVAILABLE')
    })

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    // Find the Sunday of the current week
    const currentDayOfWeek = today.getDay() // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    const startSunday = new Date(today)
    startSunday.setDate(today.getDate() - currentDayOfWeek)

    const days = []
    // Generate exactly 28 days (4 complete Sunday-to-Saturday weeks)
    for (let i = 0; i < 28; i++) {
      const d = new Date(startSunday)
      d.setDate(startSunday.getDate() + i)
      const key = toLocalDateString(d)
      const isPast = d < today

      days.push({
        date: key,
        label: d.getDate(),
        monthLabel: d.toLocaleDateString('en-US', { month: 'short' }),
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        status: map.get(key) || 'AVAILABLE',
        isPast
      })
    }

    const chunks = []
    for (let i = 0; i < days.length; i += 7) {
      chunks.push(days.slice(i, i + 7))
    }
    return chunks
  }, [slots])

  const cycleStatus = (date, current) => {
    if (!editable || !onSetStatus) return
    const order = ['AVAILABLE', 'RESERVED', 'OCCUPIED']
    const next = current ? order[(order.indexOf(current) + 1) % order.length] : 'AVAILABLE'
    onSetStatus(date, next)
  }

  return (
    <div>
      <div className="d-flex flex-wrap gap-3 mb-3">
        {Object.entries(STATUS_STYLE).map(([k, v]) => (
          <span key={k} className="d-flex align-items-center gap-2 small text-muted">
            <span className="rounded-circle" style={{ width: 10, height: 10, background: v.color }} />
            {v.label}
          </span>
        ))}
        {editable && <span className="small text-muted ms-auto">Click a day to cycle status</span>}
      </div>
      {weeks.map((week, wi) => (
        <div key={wi} className="row g-2 mb-2">
          {week.map(day => {
            const style = day.isPast
              ? { bg: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', color: 'var(--text-faint)' }
              : (day.status ? STATUS_STYLE[day.status] : STATUS_STYLE.AVAILABLE)

            const opacity = day.isPast ? 0.35 : 1
            const cursor = day.isPast ? 'not-allowed' : (editable ? 'pointer' : 'default')

            return (
              <div key={day.date} className="col">
                <button
                  type="button"
                  disabled={!editable || day.isPast}
                  onClick={() => cycleStatus(day.date, day.status)}
                  className="w-100 rounded-3 py-2 text-center"
                  style={{
                    background: style.bg,
                    border: style.border,
                    color: style.color,
                    cursor,
                    opacity,
                    minHeight: 56,
                    transition: 'all 0.15s ease'
                  }}
                  title={day.date + (day.isPast ? ' (Past)' : '')}
                >
                  <div className="fw-bold" style={{ fontSize: '0.62rem', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{day.weekday}</div>
                  <div className="fw-bolder" style={{ fontSize: '1.05rem', fontFamily: 'Outfit' }}>
                    {day.label}
                    {day.label === 1 && (
                      <span style={{ fontSize: '0.65rem', marginLeft: 2, color: 'var(--text-muted)' }}>{day.monthLabel}</span>
                    )}
                  </div>
                </button>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
