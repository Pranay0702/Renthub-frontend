import { get, post } from './http'

export const getMyPayments = () => get('/payments/my').then((r) => r || [])
export const getLandlordPayments = () => get('/payments/landlord').then((r) => r || [])
export const initiatePayment = (bookingId, paymentMethod, monthNumber) => post('/payments/initiate', { bookingId, paymentMethod, monthNumber })
export const verifyEsewa = (data) => post('/payments/esewa/verify', { data })
export const recheckEsewa = (id) => post(`/payments/${id}/esewa/check`)
export const confirmCash = (id) => post(`/payments/${id}/confirm-cash`)

/** eSewa only accepts a real browser form POST, so build the signed form and submit it. */
export const redirectToEsewa = ({ formUrl, formFields }) => {
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = formUrl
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
