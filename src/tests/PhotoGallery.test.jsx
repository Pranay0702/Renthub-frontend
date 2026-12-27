import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import PhotoGallery from '@/modules/property/components/PhotoGallery'

const photos = (n) => Array.from({ length: n }, (_, i) => ({ id: i, imageUrl: `/uploads/properties/p${i}.jpg` }))

describe('PhotoGallery', () => {
  it.each([[1, 1], [2, 2], [3, 3], [4, 3], [5, 5], [9, 5]])('with %i photos it shows %i tiles and no placeholder', (count, tiles) => {
    render(<PhotoGallery photos={photos(count)} title="Flat" />)
    expect(screen.getAllByRole('button', { name: /^Open photo/ })).toHaveLength(tiles)
    expect(screen.queryByAltText('No photo yet')).not.toBeInTheDocument()
  })

  it('shows one placeholder when there are no photos', () => {
    render(<PhotoGallery photos={[]} title="Flat" />)
    expect(screen.getByAltText('No photo yet')).toBeInTheDocument()
  })

  it('opens full screen, moves with the arrow keys and closes with Escape', async () => {
    const user = userEvent.setup()
    render(<PhotoGallery photos={photos(3)} title="Flat" />)
    await user.click(screen.getByRole('button', { name: 'Open photo 2 of 3' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('2 of 3')
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(screen.getByRole('dialog')).toHaveTextContent('1 of 3')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('offers the 360° tour only when there is one', async () => {
    const open = vi.fn()
    const { rerender } = render(<PhotoGallery photos={photos(2)} title="Flat" />)
    expect(screen.queryByRole('button', { name: /360/ })).not.toBeInTheDocument()
    rerender(<PhotoGallery photos={photos(2)} title="Flat" onOpenTour={open} />)
    await userEvent.click(screen.getByRole('button', { name: /360/ }))
    expect(open).toHaveBeenCalledOnce()
  })
})
