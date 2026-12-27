import { get } from './http'

export const getStudentAnalytics = () => get('/analytics/student')
export const getLandlordAnalytics = () => get('/analytics/landlord')
