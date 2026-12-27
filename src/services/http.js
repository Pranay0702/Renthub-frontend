import api from '@/api/axios'

/** Every endpoint answers { success, message, data }. These helpers return just the data. */
const unwrap = (promise) => promise.then((res) => res.data.data)

export const get = (url, params, config) => unwrap(api.get(url, { params, ...config }))
export const post = (url, body, config) => unwrap(api.post(url, body, config))
export const put = (url, body, config) => unwrap(api.put(url, body, config))
export const patch = (url, body, config) => unwrap(api.patch(url, body, config))
export const del = (url, config) => unwrap(api.delete(url, config))
export const getBlob = (url) => api.get(url, { responseType: 'blob' }).then((res) => res.data)

/** Page payloads look like { content, page: { totalPages, totalElements, number } }. */
export const toPage = (data) => {
  const content = data?.content || []
  return {
    items: content,
    totalPages: data?.page?.totalPages ?? 1,
    totalElements: data?.page?.totalElements ?? content.length,
    number: data?.page?.number ?? 0,
  }
}

export const toFormData = (fields) => {
  const fd = new FormData()
  Object.entries(fields).forEach(([key, value]) => {
    if (Array.isArray(value)) value.forEach((v) => fd.append(key, v))
    else if (value != null) fd.append(key, value)
  })
  return fd
}
