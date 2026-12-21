import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation, Link } from 'react-router-dom'
import { ProductRail } from './ProductRail'
import type { CataloguePiece } from '@/types'

vi.mock('./ProductCard', () => ({
  ProductCard: ({ piece }: { piece: CataloguePiece }) => (
    <Link to={`/product/${piece.id}`}>{piece.name}</Link>
  ),
}))

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location">{location.pathname}</div>
}

const pieces: CataloguePiece[] = [
  { id: 'p1', name: 'Shirt One', price: '10.00', images: [], isAvailable: true, category: 'Shirts' } as unknown as CataloguePiece,
  { id: 'p2', name: 'Shirt Two', price: '12.00', images: [], isAvailable: true, category: 'Shirts' } as unknown as CataloguePiece,
]

afterEach(cleanup)

describe('ProductRail', () => {
  it('navigates to product detail on normal click', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<ProductRail pieces={pieces} label="New Arrivals" />} />
          <Route path="/product/:id" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('link', { name: 'Shirt One' }))
    expect(screen.getByTestId('location').textContent).toBe('/product/p1')
  })

  it('does not navigate when a genuine mouse drag occurs', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <ProductRail pieces={pieces} label="Best Sellers" />
                <LocationDisplay />
              </>
            }
          />
          <Route path="/product/:id" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: 'Shirt Two' })
    const track = link.closest('[data-card]')?.parentElement as HTMLElement
    expect(track).toBeTruthy()

    fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, clientX: 100, pointerId: 1 })
    fireEvent.pointerMove(track, { pointerType: 'mouse', clientX: 160, pointerId: 1 })
    fireEvent.pointerUp(track, { pointerType: 'mouse', clientX: 160, pointerId: 1 })
    fireEvent.click(link)

    expect(screen.getByTestId('location').textContent).toBe('/')
  })
})
