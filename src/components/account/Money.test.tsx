import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Money } from './Bits'

afterEach(() => cleanup())

describe('Money (historical transaction safety)', () => {
  it('renders using the explicit record currency, not an assumed USD', () => {
    render(<Money amount="490000.00" currency="KHR" />)
    expect(screen.getByText('KHR 490,000', { selector: 'span' })).toBeTruthy()
  })

  it('keeps USD record formatting when record currency is USD', () => {
    render(<Money amount="1290.00" currency="USD" />)
    expect(screen.getByText('$1,290.00')).toBeTruthy()
  })

  it('falls back to USD only when currency is missing (legacy safety)', () => {
    render(<Money amount="10.00" />)
    expect(screen.getByText('$10.00')).toBeTruthy()
  })
})
