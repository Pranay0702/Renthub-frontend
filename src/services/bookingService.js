import { get, patch, post } from './http'

export const getMyBookings = () => get('/bookings/my').then((r) => r || [])
export const getLandlordBookings = () => get('/bookings/landlord').then((r) => r || [])
export const createBooking = (request) => post('/bookings', request)
export const setBookingStatus = (id, status) => patch(`/bookings/${id}/status`, { status })
export const cancelBooking = (id) => patch(`/bookings/${id}/cancel`)
export const sendTenancyNotice = (id, message, noticeDays) =>
  post(`/bookings/${id}/tenancy-notice`, { message, noticeDays })
