import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type {
  CollectedRevenueResponse,
  CollectedRevenueTrendResponse,
} from '@/types/api'
import {
  fetchFinanceCollectedRevenue,
  fetchFinanceCollectedRevenueTrend,
} from '@/features/finance/api'
import CollectedRevenuePage from './CollectedRevenuePage'

vi.mock('@/features/finance/api', () => ({
  fetchFinanceCollectedRevenue: vi.fn(),
  fetchFinanceCollectedRevenueTrend: vi.fn(),
}))

const summaryMock = vi.mocked(fetchFinanceCollectedRevenue)
const trendMock = vi.mocked(fetchFinanceCollectedRevenueTrend)

const range = {
  from: '2026-10-01',
  to: '2026-10-31',
  timezone: 'Asia/Phnom_Penh',
}

const summaryResponse: CollectedRevenueResponse = {
  range,
  byCurrency: [
    {
      currency: 'USD',
      totalCollected: '543.00',
      orderCount: 12,
      online: { collected: '483.00', orderCount: 9 },
      pos: { collected: '60.00', orderCount: 3 },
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
      ],
    },
    {
      currency: 'KHR',
      totalCollected: '40000.00',
      orderCount: 5,
      online: { collected: '40000.00', orderCount: 5 },
      pos: { collected: '0.00', orderCount: 0 },
      paymentMethods: [
        {
          channel: 'ONLINE',
          method: 'COD',
          collected: '40000.00',
          orderCount: 5,
        },
      ],
    },
  ],
}

const trendResponse: CollectedRevenueTrendResponse = {
  range,
  granularity: 'day',
  timezone: 'Asia/Phnom_Penh',
  series: [
    {
      currency: 'USD',
      buckets: [
        {
          period: '2026-10-01',
          totalCollected: '72.00',
          orderCount: 3,
          onlineCollected: '12.00',
          onlineOrderCount: 1,
          posCollected: '60.00',
          posOrderCount: 2,
        },
      ],
    },
    {
      currency: 'KHR',
      buckets: [
        {
          period: '2026-10-01',
          totalCollected: '40000.00',
          orderCount: 5,
          onlineCollected: '40000.00',
          onlineOrderCount: 5,
          posCollected: '0.00',
          posOrderCount: 0,
        },
      ],
    },
  ],
}

const renderPage = (initialPath = '/admin/collected-revenue') =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route
          path="/admin/collected-revenue"
          element={<CollectedRevenuePage />}
        />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  summaryMock.mockReset()
  trendMock.mockReset()
  summaryMock.mockResolvedValue(summaryResponse)
  trendMock.mockResolvedValue(trendResponse)
})

afterEach(() => {
  cleanup()
})

describe('CollectedRevenuePage', () => {
  it('renders the summary, breakdown and trend from backend data', async () => {
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Collected Revenue' }),
    ).toBeTruthy()

    const usd = await screen.findByRole('region', {
      name: 'USD collected revenue',
    })
    const usdScope = within(usd)

    expect(usdScope.getAllByText('Total collected revenue').length).toBeGreaterThan(0)
    expect(usdScope.getAllByText('Online shop revenue').length).toBeGreaterThan(0)
    expect(usdScope.getAllByText('POS revenue').length).toBeGreaterThan(0)
    expect(usdScope.getAllByText('Qualifying orders').length).toBeGreaterThan(0)
    expect(usdScope.getAllByText(/543\.00/).length).toBeGreaterThan(0)
    expect(usdScope.getAllByText(/483\.00/).length).toBeGreaterThan(0)
    expect(usdScope.getAllByText(/60\.00/).length).toBeGreaterThan(0)

    // Every persisted method is shown inside its own channel.
    expect(usdScope.getByText('ABA PayWay')).toBeTruthy()
    expect(usdScope.getAllByText('Cash on delivery').length).toBeGreaterThan(0)
    expect(usdScope.getByText('Card terminal')).toBeTruthy()

    const cashRow = usdScope.getByText('Cash', { selector: 'span' }).closest('tr')!
    expect(within(cashRow).getByText('Physical store POS')).toBeTruthy()
    expect(within(cashRow).queryByText('ABA PayWay')).toBeNull()

    expect(usdScope.getAllByText(/346\.00/).length).toBeGreaterThan(0)
    expect(usdScope.getAllByText(/137\.00/).length).toBeGreaterThan(0)
    expect(usdScope.getAllByText(/40\.00/).length).toBeGreaterThan(0)

    // Currencies never merge: KHR has its own panel and total.
    const khr = await screen.findByRole('region', {
      name: 'KHR collected revenue',
    })
    expect(within(khr).getAllByText(/40,000\.00/).length).toBeGreaterThan(0)
    expect(
      screen.getByText(/Each currency is reported in its own panel/i),
    ).toBeTruthy()
  })

  it('applies one date window to both the summary and the trend', async () => {
    renderPage()

    await screen.findByRole('region', { name: 'USD collected revenue' })

    fireEvent.change(screen.getByLabelText('Start date'), {
      target: { value: '2026-09-01' },
    })
    fireEvent.change(screen.getByLabelText('End date'), {
      target: { value: '2026-09-30' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Apply filters/i }))

    await waitFor(() =>
      expect(summaryMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ from: '2026-09-01', to: '2026-09-30' }),
        expect.anything(),
      ),
    )
    await waitFor(() =>
      expect(trendMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ from: '2026-09-01', to: '2026-09-30' }),
        expect.anything(),
      ),
    )

    // The collected workspace never sends a delivered/booked basis.
    expect(summaryMock).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ basis: expect.anything() }),
      expect.anything(),
    )
  })

  it('updates quick ranges and trend granularity consistently', async () => {
    renderPage()
    await screen.findByRole('region', { name: 'USD collected revenue' })

    fireEvent.click(screen.getByRole('button', { name: 'Today' }))

    await waitFor(() =>
      expect(summaryMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ from: expect.any(String), to: expect.any(String) }),
        expect.anything(),
      ),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Monthly', pressed: false }),
    )

    await waitFor(() =>
      expect(trendMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ granularity: 'month' }),
        expect.anything(),
      ),
    )
  })

  it('keeps the summary and trend requests scoped to the selected currency', async () => {
    renderPage('/admin/collected-revenue?currency=KHR')
    await screen.findByRole('region', { name: 'USD collected revenue' })

    await waitFor(() =>
      expect(summaryMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ currency: 'KHR' }),
        expect.anything(),
      ),
    )
    await waitFor(() =>
      expect(trendMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ currency: 'KHR' }),
        expect.anything(),
      ),
    )
  })

  it('classifies POS QR Code - ABA under Physical store POS, never under Online ABA PayWay', async () => {
    summaryMock.mockResolvedValueOnce({
      range,
      byCurrency: [
        {
          currency: 'USD',
          totalCollected: '145.00',
          orderCount: 3,
          online: { collected: '100.00', orderCount: 1 },
          pos: { collected: '45.00', orderCount: 2 },
          paymentMethods: [
            {
              channel: 'ONLINE',
              method: 'ABA_PAYWAY',
              collected: '100.00',
              orderCount: 1,
            },
            {
              channel: 'POS',
              method: 'CASH',
              collected: '20.00',
              orderCount: 1,
            },
            {
              channel: 'POS',
              method: 'QR_CODE',
              collected: '25.00',
              orderCount: 1,
            },
          ],
        },
      ],
    })

    renderPage()
    const usd = await screen.findByRole('region', {
      name: 'USD collected revenue',
    })
    const usdScope = within(usd)

    const qrRow = usdScope.getByText('QR Code - ABA', { selector: 'span' }).closest('tr')!
    expect(within(qrRow).getByText('Physical store POS')).toBeTruthy()
    expect(within(qrRow).queryByText('Online shop')).toBeNull()
    expect(within(qrRow).queryByText('ABA PayWay')).toBeNull()
    expect(within(qrRow).getByText(/25\.00/)).toBeTruthy()
  })
})
