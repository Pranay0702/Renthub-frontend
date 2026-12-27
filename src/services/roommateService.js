import { del, get, put } from './http'

export const getRoommateProfile = () => get('/roommates/profile').then((r) => r || {})
export const saveRoommateProfile = (profile) => put('/roommates/profile', profile)
export const deleteRoommateProfile = () => del('/roommates/profile')
export const getRoommateMatches = (city) => get('/roommates/matches', city ? { city } : {}).then((r) => r || [])
