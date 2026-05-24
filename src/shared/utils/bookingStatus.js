export function isApprovedStatus(status) {
  return status === 'CONFIRMED' || status === 'APPROVED' || status === 'COMPLETED'
}

export function isRejectedStatus(status) {
  return status === 'REJECTED' || status === 'CANCELLED'
}

export function statusBadgeClass(status) {
  if (isApprovedStatus(status)) return 'success'
  if (status === 'PENDING') return 'warning'
  if (status === 'REJECTED') return 'danger'
  if (status === 'CANCELLED') return 'secondary'
  return 'secondary'
}
