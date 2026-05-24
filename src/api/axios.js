import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
})

export const getFullImageUrl = (url, fallback = 'https://placehold.co/400x400?text=No+Image') => {
  if (!url) return fallback;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  if (url.startsWith('/uploads')) return url;
  return `http://localhost:8080${url.startsWith('/') ? '' : '/'}${url}`;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = (err.response?.data?.message || '').toLowerCase()
    const isUnauthorized = err.response?.status === 401 || err.response?.status === 403
    const isSessionExpired = msg.includes('session expired') || msg.includes('jwt expired')

    if (isUnauthorized || isSessionExpired) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export default api
