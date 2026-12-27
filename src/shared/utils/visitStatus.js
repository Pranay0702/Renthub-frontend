const STATUS = {
  REQUESTED: { label: 'Waiting for landlord', badge: 'warning' },
  PROPOSED:  { label: 'New time suggested', badge: 'warning' },
  ACCEPTED:  { label: 'Confirmed', badge: 'success' },
  DECLINED:  { label: 'Declined', badge: 'danger' },
  CANCELLED: { label: 'Cancelled', badge: 'muted' },
  COMPLETED: { label: 'Visited', badge: 'muted' },
  EXPIRED:   { label: 'Time passed', badge: 'muted' },
}

export const visitStatus = (status) => STATUS[status] || { label: status, badge: 'muted' }

/** Still to come, and not declined or cancelled. */
export const isOpenVisit = (visit) =>
  ['REQUESTED', 'PROPOSED', 'ACCEPTED'].includes(visit.status) && new Date(visit.visitAt) > new Date()

/** The visits this person has to answer. */
export const needsAnswer = (visit, landlord) =>
  isOpenVisit(visit) && visit.status === (landlord ? 'REQUESTED' : 'PROPOSED')
