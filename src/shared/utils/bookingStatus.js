const STATUS = {
  PENDING:   { label: 'Pending',   badge: 'warning',   bg: 'var(--warning-light)', color: 'var(--amber)',      icon: 'bi-clock-history' },
  CONFIRMED: { label: 'Confirmed', badge: 'success',   bg: 'var(--success-light)', color: 'var(--success)',    icon: 'bi-check-circle-fill' },
  COMPLETED: { label: 'Completed', badge: 'primary',   bg: 'var(--primary-light)', color: 'var(--primary)',    icon: 'bi-flag-fill' },
  REJECTED:  { label: 'Rejected',  badge: 'danger',    bg: 'var(--danger-light)',  color: 'var(--danger)',     icon: 'bi-x-circle-fill' },
  CANCELLED: { label: 'Cancelled', badge: 'secondary', bg: 'var(--bg-elevated)',   color: 'var(--text-muted)', icon: 'bi-dash-circle-fill' },
}

export const BOOKING_STATUSES = Object.keys(STATUS)
export const bookingStatus = (status) => STATUS[status] || STATUS.PENDING
export const isActiveBooking = (status) => status === 'CONFIRMED'
export const wasAccepted = (status) => status === 'CONFIRMED' || status === 'COMPLETED'
