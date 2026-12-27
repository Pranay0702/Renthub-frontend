const TYPES = {
  BOOKING_REQUEST:       { icon: 'bi-calendar-plus-fill',      color: '#0f766e', bg: '#e0f0ed' },
  BOOKING_APPROVED:      { icon: 'bi-check-circle-fill',       color: '#059669', bg: '#d1fae5' },
  BOOKING_REJECTED:      { icon: 'bi-x-circle-fill',           color: '#dc2626', bg: '#fee2e2' },
  BOOKING_CANCELLED:     { icon: 'bi-dash-circle-fill',        color: '#d97706', bg: '#fef3c7' },
  NEW_MESSAGE:           { icon: 'bi-chat-dots-fill',          color: '#0f766e', bg: '#e0f0ed' },
  TENANCY_NOTICE:        { icon: 'bi-exclamation-diamond-fill', color: '#d97706', bg: '#fef3c7' },
  TENANCY_ENDED:         { icon: 'bi-door-open-fill',          color: '#475569', bg: '#e2e8f0' },
  VERIFICATION_REQUEST:  { icon: 'bi-person-vcard-fill',       color: '#0f766e', bg: '#e0f0ed' },
  VERIFICATION_APPROVED: { icon: 'bi-patch-check-fill',        color: '#059669', bg: '#d1fae5' },
  VERIFICATION_REJECTED: { icon: 'bi-x-octagon-fill',          color: '#dc2626', bg: '#fee2e2' },
  PROPERTY_REJECTED:     { icon: 'bi-house-x-fill',            color: '#dc2626', bg: '#fee2e2' },
  PROPERTY_RESTORED:     { icon: 'bi-house-check-fill',        color: '#059669', bg: '#d1fae5' },
  REPORT_RESOLVED:       { icon: 'bi-flag-fill',               color: '#0f766e', bg: '#ccfbf1' },
  PAYMENT_SUCCESS:       { icon: 'bi-cash-coin',               color: '#059669', bg: '#d1fae5' },
  PAYMENT_PENDING:       { icon: 'bi-hourglass-split',         color: '#d97706', bg: '#fef3c7' },
  PAYMENT_DUE:           { icon: 'bi-calendar-event-fill',     color: '#d97706', bg: '#fef3c7' },
  LEASE_SIGNED:          { icon: 'bi-pen-fill',                color: '#0f766e', bg: '#e0f0ed' },
  NEW_MATCHES:           { icon: 'bi-house-heart-fill',        color: '#0f766e', bg: '#e0f0ed' },
  VISIT:                 { icon: 'bi-calendar2-week-fill',     color: '#0f766e', bg: '#e0f0ed' },
  ACCOUNT_STATUS:        { icon: 'bi-person-fill-gear',        color: '#475569', bg: '#e2e8f0' },
}

export const notificationStyle = (type) => TYPES[type] || { icon: 'bi-bell-fill', color: '#0f766e', bg: '#e0f0ed' }

/** Where a notification leads for this role, or null when there is nothing more to see. */
export const notificationRoute = (type = '', role) => {
  const area = role === 'LANDLORD' ? '/landlord' : '/student'
  if (type.startsWith('BOOKING') || type.startsWith('TENANCY') || type === 'LEASE_SIGNED' || type === 'PAYMENT_DUE') return `${area}/bookings`
  if (type.startsWith('PAYMENT')) return `${area}/payments`
  if (type === 'VISIT') return `${area}/visits`
  if (type === 'NEW_MATCHES') return '/student/saved-searches'
  if (type === 'NEW_MESSAGE') return '/messages'
  if (type.startsWith('VERIFICATION')) return role === 'ADMIN' ? '/admin/dashboard' : '/profile?tab=verification'
  if (type.startsWith('PROPERTY') && role === 'LANDLORD') return '/landlord/dashboard'
  return null
}
