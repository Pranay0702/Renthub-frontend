import { get, post, put, toFormData } from './http'

export const getMyProfile = () => get('/profile')
export const updateMyProfile = (details) => put('/profile', details)
export const changePassword = (currentPassword, newPassword) => put('/profile/password', { currentPassword, newPassword })
export const uploadProfilePicture = (file) => post('/profile/picture', toFormData({ file }))
export const uploadBanner = (file) => post('/profile/banner', toFormData({ file }))
export const getPublicProfile = (userId) => get(`/users/${userId}/profile`)

export const getStudentProfile = () => get('/student/profile')
export const updateStudentProfile = (details) => put('/student/profile', details)
export const getLandlordProfile = () => get('/landlord/profile')
export const updateLandlordProfile = (details) => put('/landlord/profile', details)

export const getVerification = () => get('/verification/status')
export const submitVerification = (documentType, document) =>
  post('/verification/submit', toFormData({ documentType, document }))
