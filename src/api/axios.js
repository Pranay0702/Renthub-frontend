import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isUnauthorized = err.response?.status === 401 || err.response?.status === 403;
    const isJwtError = err.response?.data?.message?.toLowerCase().includes('jwt expired');
    const isServerJwtError = err.response?.status === 500 && (isJwtError || err.response?.data?.error === 'Unauthorized');

    if (isUnauthorized || isJwtError || isServerJwtError) {
      localStorage.clear()
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
