import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CollectedRevenueCurrency } from '@/types/api'
import { PaymentBreakdownDonut } from './PaymentBreakdownDonut'

const usd: CollectedRevenueCurrency = {
  currency: 'USD',
  totalCollected: '558.00',
  orderCount: 13,
  online: { collected: '483.00', orderCount: 9 },
  pos: { collected: '75.00', orderCount: 4 },
  paymentMethods: [
    {
      channel: 'ONLINE',
      method: 'ABA_PAYWAY',
      collected: '346.00',
      orderCount: 6,
    },
    {
      channel: 'ONLINE',
      method: 'COD',
      collected: '137.00',
      orderCount: 3,
    },
    {
      channel: 'POS',
      method: 'CASH',
      collected: '20.00',
      orderCount: 2,
    },
    {
      channel: 'POS',
      method: 'CARD_TERMINAL',
      collected: '40.00',
      orderCount: 1,
    },
    {
      channel: 'POS',
      method: 'QR_CODE',
      collected: '15.00',
      orderCount: 1,
    },
  ],
}

const khr: CollectedRevenueCurrency = {
  currency: 'KHR',
  totalCollected: '80000.00',
  orderCount: 1,
  online: { collected: '0.00', orderCount: 0 },
  pos: { collected: '80000.00', orderCount: 1 },
  paymentMethods: [
    {
      channel: 'POS',
      method: 'QR_CODE',
      collected: '80000.00',
      orderCount: 1,
    },
  ],
}

afterEach(cleanup)

describe('PaymentBreakdownDonut', () => {
  it('keeps POS QR Code - ABA inside the physical-store channel', () => {
    render(
      <PaymentBreakdownDonut
        rows={[usd]}
        currency="USD"
        onCurrencyChange={vi.fn()}
      />,
    )

    const collection = screen.getByRole('region', {
      name: 'Payment collection breakdown',
    })
    const online = within(collection).getByRole('region', {
      name: 'Online Shop',
    })
    const pos = within(collection).getByRole('region', {
      name: 'Physical Store POS',
    })

    expect(within(online).getByText('ABA PayWay')).toBeTruthy()
    expect(within(online).getByText('Cash on delivery')).toBeTruthy()
    expect(within(online).queryByText('QR Code - ABA')).toBeNull()

    expect(within(pos).getByText('QR Code - ABA')).toBeTruthy()
    expect(within(pos).queryByText('ABA PayWay')).toBeNull()
  })

  it('keeps USD and KHR separate and reports the selected currency', () => {
    const onCurrencyChange = vi.fn()
    const { rerender } = render(
      <PaymentBreakdownDonut
        rows={[usd, khr]}
        currency="USD"
        onCurrencyChange={onCurrencyChange}
      />,
    )

    const usdButton = screen.getByRole('button', { name: 'USD' })
    const khrButton = screen.getByRole('button', { name: 'KHR' })
    expect(usdButton.getAttribute('aria-pressed')).toBe('true')
    expect(khrButton.getAttribute('aria-pressed')).toBe('false')

    fireEvent.click(khrButton)
    expect(onCurrencyChange).toHaveBeenCalledWith('KHR')

    rerender(
      <PaymentBreakdownDonut
        rows={[usd, khr]}
        currency="KHR"
        onCurrencyChange={onCurrencyChange}
      />,
    )

    expect(screen.getByRole('button', { name: 'KHR' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    const collection = screen.getByRole('region', {
      name: 'Payment collection breakdown',
    })
    expect(collection.textContent).toContain('80,000.00')
    expect(collection.textContent).not.toContain('$75.00')

    const pos = screen.getByRole('region', { name: 'Physical Store POS' })
    expect(within(pos).getByText('QR Code - ABA')).toBeTruthy()
    expect(within(pos).getByText('1 paid order')).toBeTruthy()
  })

  it('shows an empty state when no currency collected money', () => {
    render(
      <PaymentBreakdownDonut
        rows={[]}
        currency="USD"
        onCurrencyChange={vi.fn()}
      />,
    )

    expect(screen.getByText('No collections for this period')).toBeTruthy()
  })
})
