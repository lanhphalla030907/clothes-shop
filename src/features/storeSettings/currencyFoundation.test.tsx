import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Money } from '@/components/account/Bits'

afterEach(() => cleanup())

/**
 * Guardrail: historical transaction components must keep rendering the
 * transaction/record currency they receive, even when store currency may differ.
 * (Store currency is used for live storefront/catalog flows in later stages.)
 */
describe('historical transaction currency guardrail', () => {
  it('does not replace a KHR order/payment amount with USD formatting', () => {
    render(<Money amount="2500.00" currency="KHR" />)
    expect(screen.getByText('KHR 2,500', { selector: 'span' })).toBeTruthy()
    expect(screen.queryByText('$2,500.00')).toBeNull()
  })
})
