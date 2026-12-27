import { del, get, patch, post, put, toFormData, toPage } from './http'

export const searchProperties = (params) => get('/properties', params).then(toPage)
export const getProperty = (id) => get(`/properties/${id}`)
export const recordView = (id) => post(`/properties/${id}/view`)

export const getMyProperties = () => get('/landlord/properties').then((d) => (Array.isArray(d) ? d : d?.content || []))
export const createProperty = (details) => post('/landlord/properties', details)
export const updateProperty = (id, details) => put(`/landlord/properties/${id}`, details)
export const deleteProperty = (id) => del(`/landlord/properties/${id}`)

const media = (id) => `/landlord/properties/${id}`
export const uploadImages = (id, files) => post(`${media(id)}/images?is360=false`, toFormData({ files }))
export const deleteImage = (id, imageId) => del(`${media(id)}/images/${imageId}`)
export const setCoverImage = (id, imageId) => patch(`${media(id)}/images/${imageId}/cover`)
export const uploadTour = (id, file) => post(`${media(id)}/tours`, toFormData({ file }))
export const deleteTour = (id, tourId) => del(`${media(id)}/tours/${tourId}`)
export const uploadVideo = (id, file) => post(`${media(id)}/videos`, toFormData({ file }))
export const deleteVideo = (id, videoId) => del(`${media(id)}/videos/${videoId}`)

export const getRooms = (id) => get(`${media(id)}/rooms`).then((r) => r || [])
export const addRoom = (id, room) => post(`${media(id)}/rooms`, room)
export const deleteRoom = (id, roomId) => del(`${media(id)}/rooms/${roomId}`)

export const getAmenities = () => get('/amenities').then((r) => r || [])
export const getColleges = () => get('/colleges').then((r) => r || [])
export const getCollegeDistances = (id) => get(`/colleges/property/${id}/distances`).then((r) => r || [])
export const getPublicStats = () => get('/public/stats')
export const getCities = () => get('/public/cities').then((r) => r || [])

export const getRecommendations = () => get('/recommendations/for-me').then((r) => r || [])
export const getSimilar = (id) => get(`/recommendations/similar/${id}`).then((r) => r || [])

export const getReviews = (id) =>
  get(`/reviews/property/${id}`).then((d) => (Array.isArray(d) ? d : d?.reviews || d?.content || []))
export const addReview = (review) => post('/reviews', review)
export const reportProperty = (propertyId, reason) => post('/reports', { propertyId, reason })
