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
  toast.dismiss() // dismiss any existing toasts to prevent stacking
  toast.success(message, { ...BASE_OPTIONS, toastId: 'success' })
}

export function notifyError(message) {
  const msg = message || 'Something went wrong. Please try again.'
  toast.dismiss()
  toast.error(msg, { ...BASE_OPTIONS, toastId: 'error', autoClose: 4000 })
}

export function notifyInfo(message) {
  if (!message) return
  toast.dismiss()
  toast.info(message, { ...BASE_OPTIONS, toastId: 'info' })
}

export function notifyWarning(message) {
  if (!message) return
  toast.dismiss()
  toast.warning(message, { ...BASE_OPTIONS, toastId: 'warning' })
}
