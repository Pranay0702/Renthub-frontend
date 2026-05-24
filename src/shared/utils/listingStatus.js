export const LISTING_STATUS_LABELS = {
  AVAILABLE: 'Available',
  FEW_LEFT: 'Few left',
  FULLY_BOOKED: 'Fully booked',
  OCCUPIED: 'Fully booked',
  RESERVED: 'Reserved',
}

export const LISTING_STATUS_STYLES = {
  AVAILABLE: { bg: 'var(--success-light)', color: 'var(--success)' },
  FEW_LEFT: { bg: 'var(--warning-light)', color: 'var(--amber)' },
  FULLY_BOOKED: { bg: 'var(--danger-light)', color: 'var(--danger)' },
  OCCUPIED: { bg: 'var(--danger-light)', color: 'var(--danger)' },
  RESERVED: { bg: 'var(--warning-light)', color: 'var(--amber)' },
}

export function getListingStatusLabel(status) {
  return LISTING_STATUS_LABELS[status] || status || 'Available'
}

export function getListingStatusStyle(status) {
  return LISTING_STATUS_STYLES[status] || LISTING_STATUS_STYLES.AVAILABLE
}
