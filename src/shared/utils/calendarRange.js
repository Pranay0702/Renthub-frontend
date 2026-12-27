import { toLocalDateString } from './dates'

/** Same 28-day window as AvailabilityCalendar (Sun–Sat × 4 weeks). */
export function getCalendarDateRange() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const startSunday = new Date(today)
  startSunday.setDate(today.getDate() - today.getDay())
  const end = new Date(startSunday)
  end.setDate(startSunday.getDate() + 27)
  return { from: toLocalDateString(startSunday), to: toLocalDateString(end) }
}

export function normalizeAvailabilitySlots(slots = []) {
  return slots.map(s => {
    let slotDate = s.slotDate || s.date
    if (Array.isArray(slotDate)) {
      const [y, m, d] = slotDate
      slotDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    } else if (slotDate && typeof slotDate === 'string' && slotDate.length > 10) {
      slotDate = slotDate.slice(0, 10)
    }
    return { ...s, slotDate, status: (s.status || 'AVAILABLE').toUpperCase() }
  })
}
