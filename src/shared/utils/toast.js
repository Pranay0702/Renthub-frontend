import { toast } from 'react-toastify'

const BASE_OPTIONS = {
  autoClose: 3000,
  closeOnClick: true,
  closeButton: true,
  pauseOnHover: false,
  draggable: false,
  hideProgressBar: false,
}

export function notifySuccess(message) {
  if (!message) return
  toast.success(message, { ...BASE_OPTIONS })
}

export function notifyError(message) {
  const msg = message || 'Something went wrong. Please try again.'
  toast.error(msg, { ...BASE_OPTIONS, autoClose: 4000 })
}

export function notifyInfo(message) {
  if (!message) return
  toast.info(message, { ...BASE_OPTIONS })
}

export function notifyWarning(message) {
  if (!message) return
  toast.warning(message, { ...BASE_OPTIONS })
}
