export const rupees = (amount) => `Rs. ${Number(amount || 0).toLocaleString()}`

export const initials = (name) =>
  (name || '?').trim().split(/\s+/).map((w) => w[0]).join('').toUpperCase().slice(0, 2)

export const titleCase = (value) =>
  (value || '').toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

/** "Street, City" without stray commas when a part is missing. */
export const addressLine = (...parts) => parts.filter(Boolean).join(', ') || 'Address not given'
