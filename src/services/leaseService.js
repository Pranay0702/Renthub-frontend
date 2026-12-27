import { get, getBlob, patch, post } from './http'

const lease = (bookingId) => `/leases/booking/${bookingId}`
export const getLease = (bookingId) => get(lease(bookingId))
export const generateLease = (bookingId) => post(`${lease(bookingId)}/generate`)
export const signLease = (bookingId) => patch(`${lease(bookingId)}/sign`)
export const getLeasePdf = (bookingId) => getBlob(`${lease(bookingId)}/pdf`)
