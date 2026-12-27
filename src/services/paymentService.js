import { get, post } from './http'

export const getMyPayments = () => get('/payments/my').then((r) => r || [])
export const getLandlordPayments = () => get('/payments/landlord').then((r) => r || [])
/** The ways to pay that the server has switched on: [{ method, label, testMode }]. */
export const getPaymentMethods = () => get('/payments/methods').then((r) => r || [])
export const initiatePayment = (bookingId, paymentMethod, monthNumber) => post('/payments/initiate', { bookingId, paymentMethod, monthNumber })
export const verifyEsewa = (data) => post('/payments/esewa/verify', { data })
export const verifyKhalti = (pidx) => post('/payments/khalti/verify', { pidx })
export const recheckPayment = (id) => post(`/payments/${id}/check`)
export const confirmCash = (id) => post(`/payments/${id}/confirm-cash`)

/** Leaves for the provider's payment page. eSewa only accepts a real browser form; Khalti is a normal link. */
export const goToCheckout = ({ checkoutUrl, formFields }) => {
  if (!formFields) {
    window.location.assign(checkoutUrl)
    return
  }
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = checkoutUrl
  Object.entries(formFields).forEach(([name, value]) => {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = name
    input.value = value
    form.appendChild(input)
  })
  document.body.appendChild(form)
  form.submit()
}
