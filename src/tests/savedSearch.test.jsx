import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import SaveSearchDialog from '@/modules/property/search/SaveSearchDialog'
import { fromSavedFilters, parseFiltersFromSearch, toSavedFilters, toSearch } from '@/modules/property/search/filterState'
import { saveSearch } from '@/services/savedSearchService'

vi.mock('@/services/savedSearchService')

const ADDRESS = '?city=Pokhara&type=ROOM&maxPrice=9000&amenityIds=a1%2Ca2&bounds=27.1%2C85.1%2C27.9%2C85.9'

describe('saved searches', () => {
  it('keeps only the filters in use, without page or order', () => {
    expect(toSavedFilters(parseFiltersFromSearch(`${ADDRESS}&sort=price_asc&page=3`))).toEqual({
      city: 'Pokhara', type: 'ROOM', maxPrice: '9000', amenityIds: ['a1', 'a2'], south: 27.1, west: 85.1, north: 27.9, east: 85.9,
    })
  })

  it('opens again as the same search', () => {
    const filters = parseFiltersFromSearch(ADDRESS)
    const stored = JSON.parse(JSON.stringify(toSavedFilters(filters))) // as it travels to the server and back
    expect(fromSavedFilters(stored)).toEqual(filters)
    expect(toSearch(fromSavedFilters({ ...stored, maxPrice: 9000 }))).toBe(toSearch(filters))
  })

  it('asks for a name and shows why saving failed', async () => {
    const close = vi.fn()
    render(<SaveSearchDialog filters={parseFiltersFromSearch(ADDRESS)} suggestedName="Pokhara" onClose={close} />)
    await userEvent.clear(screen.getByLabelText('Name'))
    await userEvent.click(screen.getByRole('button', { name: 'Save search' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Give this search a name')
    expect(saveSearch).not.toHaveBeenCalled()

    saveSearch.mockRejectedValueOnce({ response: { data: { message: 'You have already saved this search' } } })
    await userEvent.type(screen.getByLabelText('Name'), 'Lake')
    await userEvent.click(screen.getByRole('button', { name: 'Save search' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('already saved')
    expect(close).not.toHaveBeenCalled()

    saveSearch.mockResolvedValueOnce({})
    await userEvent.click(screen.getByRole('button', { name: 'Save search' }))
    expect(saveSearch).toHaveBeenLastCalledWith('Lake', expect.objectContaining({ city: 'Pokhara' }))
    expect(close).toHaveBeenCalled()
  })
})
