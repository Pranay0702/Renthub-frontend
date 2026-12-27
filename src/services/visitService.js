import { get, patch, post } from './http'

export const getMyVisits = () => get('/visits/my').then((r) => r || [])
export const getLandlordVisits = () => get('/visits/landlord').then((r) => r || [])
export const requestVisit = (propertyId, visitAt, note) => post('/visits', { propertyId, visitAt, note })
/** `status` is ACCEPTED, DECLINED, PROPOSED (needs visitAt) or CANCELLED. */
export const updateVisit = (id, status, details) => patch(`/visits/${id}`, { status, ...details })
