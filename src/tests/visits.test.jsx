import React from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import VisitTimeDialog from '@/modules/visits/components/VisitTimeDialog'
import VisitsPage from '@/modules/visits/pages/VisitsPage'
import { getLandlordVisits, getMyVisits, updateVisit } from '@/services/visitService'
import { ConfirmProvider } from '@/shared/components/ConfirmProvider'
import { formatMoment, nepalMoment } from '@/shared/utils/nepalTime'

vi.mock('@/services/visitService')

const inDays = (days) => new Date(Date.now() + days * 86400000).toISOString()
const visit = { id: 'v1', propertyId: 'p1', propertyTitle: 'Sunny Room', visitAt: inDays(2), status: 'REQUESTED', studentId: 's', studentName: 'Anisha', landlordId: 'l', landlordName: 'Sunita' }
const show = (props) => render(<ConfirmProvider><MemoryRouter><VisitsPage {...props} /></MemoryRouter></ConfirmProvider>)

beforeEach(() => vi.resetAllMocks())

describe('visit times', () => {
  it('are always Nepal time', () => {
    expect(nepalMoment('2027-01-05', '15:00')).toBe('2027-01-05T09:15:00.000Z')
    expect(formatMoment('2027-01-05T09:15:00Z')).toBe('Tue, Jan 5, 3:00 PM')
  })

  it('stay on screen with the reason when the server refuses', async () => {
    const close = vi.fn()
    const submit = vi.fn().mockRejectedValue({ response: { data: { message: 'You already have a visit planned for this home' } } })
    render(<VisitTimeDialog title="Book a visit" submitLabel="Ask" onSubmit={submit} onClose={close} />)
    await userEvent.selectOptions(screen.getByLabelText('Time'), '3:00 pm')
    await userEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect(submit.mock.calls[0][0]).toMatch(/T09:15:00.000Z$/)
    expect(await screen.findByRole('alert')).toHaveTextContent('already have a visit')
    expect(close).not.toHaveBeenCalled()
  })
})

describe('VisitsPage', () => {
  it('lets the landlord accept a request', async () => {
    getLandlordVisits.mockResolvedValue([visit])
    updateVisit.mockResolvedValue({})
    show({ landlord: true })
    await userEvent.click(await screen.findByRole('button', { name: 'Accept this time' }))
    expect(updateVisit).toHaveBeenCalledWith('v1', 'ACCEPTED')
  })

  it('gives the student nothing to accept until another time is suggested', async () => {
    getMyVisits.mockResolvedValue([{ ...visit, id: 'v2', status: 'PROPOSED', propertyTitle: 'Lake Room' }, visit])
    show()
    const [waiting, proposed] = await screen.findAllByRole('article')
    expect(within(waiting).queryByRole('button', { name: 'Accept this time' })).not.toBeInTheDocument()
    expect(within(proposed).getByRole('button', { name: 'Accept this time' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Suggest another time' })).not.toBeInTheDocument()
  })

  it('cancels only after a yes', async () => {
    getMyVisits.mockResolvedValue([visit])
    updateVisit.mockResolvedValue({})
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel visit' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Go back' }))
    expect(updateVisit).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel visit' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel it' }))
    expect(updateVisit).toHaveBeenCalledWith('v1', 'CANCELLED')
  })

  it('keeps visits that are over under Past, without actions', async () => {
    getMyVisits.mockResolvedValue([{ ...visit, visitAt: inDays(-1), status: 'COMPLETED' }])
    show()
    expect(await screen.findByText('No visits planned')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Past (1)' }))
    expect(screen.getByText('Visited')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel visit' })).not.toBeInTheDocument()
  })
})
