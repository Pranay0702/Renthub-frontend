import { del, get, post } from './http'

export const getFavorites = () => get('/favorites').then((r) => r || [])
export const getFavoriteIds = () => get('/favorites/ids').then((r) => r || [])
export const toggleFavorite = (propertyId) => post(`/favorites/${propertyId}`).then((d) => Boolean(d?.saved ?? d))
export const removeFavorite = (propertyId) => del(`/favorites/${propertyId}`)
