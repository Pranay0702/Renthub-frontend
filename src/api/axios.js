import axios from 'axios'

export const TOKEN_KEY = 'token'
export const USER_KEY = 'user'
export const SESSION_EXPIRED_EVENT = 'renthub:session-expired'
export const NO_IMAGE = '/no-photo.svg'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

/** Photos come from the API's address when it is hosted on another domain. */
const MEDIA_HOST = /^https?:/.test(import.meta.env.VITE_API_URL || '') ? new URL(import.meta.env.VITE_API_URL).origin : ''

/** Turns a stored upload path into a URL the browser can load. */
export const getFullImageUrl = (url, fallback = NO_IMAGE) => {
  if (!url) return fallback
  if (/^(https?:|data:|blob:)/.test(url)) return url
  return MEDIA_HOST + (url.startsWith('/') ? url : `/${url}`)
}

/** Props for an <img> on a card or list: the small version of an uploaded photo, or the full one if it is missing. */
export const smallImage = (url) => {
  const full = getFullImageUrl(url)
  const small = full.replace(/(\/uploads\/(?:properties|profiles)\/[\w-]+)\.\w+$/, '$1-small.jpg')
  return { src: small, 'data-full': small === full ? undefined : full, onError: showFallbackImage }
}

/** For <img onError>: try the full photo, then show the placeholder once, without looping if it fails too. */
export const showFallbackImage = (e) => {
  const { full } = e.currentTarget.dataset
  if (full) {
    delete e.currentTarget.dataset.full
    e.currentTarget.src = full
    return
  }
  if (e.currentTarget.dataset.fallback) return
  e.currentTarget.dataset.fallback = 'true'
  e.currentTarget.src = NO_IMAGE
}

/** The message the server sent, or the given text when there was no usable answer. */
export const errorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  if (err?.response?.data?.message) return err.response.data.message
  if (err?.request && !err.response) return 'Cannot reach the server. Check your connection and try again.'
  return fallback
}

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // 401 means "not signed in". 403 means "signed in, but not allowed" and must not end the session.
    const isAuthCall = (err.config?.url || '').startsWith('/auth/')
    if (err.response?.status === 401 && !isAuthCall && localStorage.getItem(TOKEN_KEY)) {
      clearSession()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
    return Promise.reject(err)
  }
)

export default api
