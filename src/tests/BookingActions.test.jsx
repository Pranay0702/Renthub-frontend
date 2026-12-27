import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import BookingActions from '@/modules/booking/components/BookingActions'
import { initiatePayment, goToCheckout } from '@/services/paymentService'
import { daysFromToday } from '@/shared/utils/dates'

vi.mock('@/services/paymentService')

const booking = { id: 'b1', status: 'CONFIRMED', bookingAmount: 18000, durationMonths: 12, paidMonths: 3, nextPaymentMonth: 4, nextPaymentDue: daysFromToday(10) }
const methods = [{ method: 'ESEWA', label: 'eSewa', testMode: true }, { method: 'KHALTI', label: 'Khalti', testMode: false }, { method: 'CASH', label: 'Cash', testMode: false }]
const show = (changes, onRefresh) => render(<MemoryRouter><BookingActions methods={methods} booking={{ ...booking, ...changes }} onRefresh={onRefresh} /></MemoryRouter>)

describe('BookingActions', () => {
  it('shows nothing until the landlord approves', () => {
    show({ status: 'PENDING' })
    expect(screen.queryByText(/Next steps/)).not.toBeInTheDocument()
  })

  it('pays the next month with eSewa', async () => {
    initiatePayment.mockResolvedValue({ checkoutUrl: 'x' })
    show()
    expect(screen.getByText('3 of 12 months paid.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Pay Rs. 18,000 with eSewa' }))
    expect(initiatePayment).toHaveBeenCalledWith('b1', 'ESEWA', 4)
    expect(goToCheckout).toHaveBeenCalledWith({ checkoutUrl: 'x' })
  })

  it('pays with Khalti when it is chosen, and warns only in test mode', async () => {
    initiatePayment.mockResolvedValue({ checkoutUrl: 'https://pay' })
    show()
    expect(screen.getByText(/eSewa is in test mode/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Khalti' }))
    expect(screen.queryByText(/test mode/)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Pay Rs. 18,000 with Khalti' }))
    expect(initiatePayment).toHaveBeenCalledWith('b1', 'KHALTI', 4)
  })

  it('records cash and reloads instead of leaving the page', async () => {
    initiatePayment.mockResolvedValue({})
    goToCheckout.mockClear()
    const refresh = vi.fn()
    show({}, refresh)
    await userEvent.click(screen.getByRole('button', { name: 'Cash' }))
    await userEvent.click(screen.getByRole('button', { name: 'Pay Rs. 18,000 in cash' }))
    expect(initiatePayment).toHaveBeenCalledWith('b1', 'CASH', 4)
    expect(refresh).toHaveBeenCalled()
    expect(goToCheckout).not.toHaveBeenCalled()
  })

  it('says when rent is overdue', () => {
    show({ nextPaymentDue: daysFromToday(-2) })
    expect(screen.getByText(/was due on/)).toBeInTheDocument()
  })

  it('has no pay button when nothing is owed', () => {
    show({ nextPaymentMonth: null })
    expect(screen.queryByRole('button', { name: /^Pay/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open lease agreement' })).toHaveAttribute('href', '/leases/booking/b1')
  })
})
