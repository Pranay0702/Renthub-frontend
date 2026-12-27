/** Homes are in Nepal, so a visit is always at Nepal time, wherever the person looking at it is. */
const ZONE = 'Asia/Kathmandu'

/** "2027-01-05" and "15:00" in Nepal as a moment the server understands. */
export const nepalMoment = (day, time) => new Date(`${day}T${time}:00+05:45`).toISOString()

export const formatMoment = (value) =>
  new Date(value).toLocaleString('en-US', { timeZone: ZONE, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/** Today plus some days, as yyyy-mm-dd in Nepal. */
export const nepalDay = (days = 0) =>
  new Date(Date.now() + days * 86400000).toLocaleDateString('en-CA', { timeZone: ZONE })
