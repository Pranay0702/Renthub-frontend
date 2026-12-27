import { del, get, patch, post } from './http'

export const getSavedSearches = () => get('/saved-searches').then((r) => r || [])
export const saveSearch = (name, filters) => post('/saved-searches', { name, filters })
export const setSearchEmails = (id, emailAlerts) => patch(`/saved-searches/${id}`, { emailAlerts })
export const deleteSavedSearch = (id) => del(`/saved-searches/${id}`)
