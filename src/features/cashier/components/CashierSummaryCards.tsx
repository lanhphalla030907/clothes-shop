import { Banknote, QrCode, Receipt, ShoppingBag } from 'lucide-react'
import { AdminStatCard } from '@/components/admin/AdminStatCard'
import { formatCount } from '@/features/finance/utils'
import { formatMoney } from '@/lib/money'
import type { CashierCurrencyTotals, CashierMethodTotals } from '@/types/api'
import { filterMethodTotals, sortCurrencyTotals } from '../reporting'

interface CashierSummaryCardsProps {
  todayDate?: string
  currencies?: readonly CashierCurrencyTotals[]
  methods?: readonly CashierMethodTotals[]
  loading: boolean
}

function CurrencyAmountStack({
  items,
  emptyLabel = 'No sales today',
  large = false,
}: {
  items: ReadonlyArray<{ currency: string; amount: string; count?: number }>
  emptyLabel?: string
  large?: boolean
}) {
  if (items.length === 0) {
    return (
      <span className="block font-mono text-[1.15rem] font-semibold text-slate-400">
        {emptyLabel}
      </span>
    )
  }

  return (
    <span className="flex flex-col gap-1">
      {items.map((item) => {
        const formatted = formatMoney(item.amount, item.currency)
        return (
          <span
            key={item.currency}
            className="flex items-baseline justify-between gap-2"
          >
            <span
              className={`truncate font-mono font-bold leading-tight tracking-tight text-slate-900 tabular-nums ${
                items.length === 1
                  ? large
                    ? 'text-[1.65rem]'
                    : 'text-[1.4rem]'
                  : 'text-[1.15rem]'
              }`}
              title={formatted}
            >
              {formatted}
            </span>
            {item.count !== undefined && (
              <span className="shrink-0 font-mono text-[11px] font-medium text-slate-400 tabular-nums">
                {formatCount(item.count)} txn
              </span>
            )}
          </span>
        )
      })}
    </span>
  )
}

export function CashierSummaryCards({
  todayDate,
  currencies = [],
  methods = [],
  loading,
}: CashierSummaryCardsProps) {
  const sortedCurrencies = sortCurrencyTotals(currencies)
  const totalTransactions = sortedCurrencies.reduce(
    (sum, row) => sum + row.transactionCount,
    0,
  )
  const totalItemsSold = sortedCurrencies.reduce(
    (sum, row) => sum + row.itemCount,
    0,
  )

  const cashByCurrency = filterMethodTotals(methods, 'CASH').map((m) => ({
    currency: m.currency,
    amount: m.amount,
    count: m.count,
  }))
  const qrByCurrency = filterMethodTotals(methods, 'QR_CODE').map((m) => ({
    currency: m.currency,
    amount: m.amount,
    count: m.count,
  }))

  const transactionBreakdownHint =
    sortedCurrencies.length > 0
      ? sortedCurrencies
          .map((row) => `${formatCount(row.transactionCount)} ${row.currency}`)
          .join(' · ') + ` · ${formatCount(totalItemsSold)} items`
      : 'Completed POS orders today'

  const dateHint = todayDate ? `Completed POS sales · ${todayDate}` : 'Completed POS sales today'

  return (
    <section aria-label="Today's cashier summary">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="Today's Sales"
          value={
            <CurrencyAmountStack
              items={sortedCurrencies.map((row) => ({
                currency: row.currency,
                amount: row.totalAmount,
              }))}
              emptyLabel="No sales yet"
              large
            />
          }
          loading={loading}
          hint={dateHint}
          icon={ShoppingBag}
          tone="emerald"
          emphasis
        />

        <AdminStatCard
          label="Today's Transactions"
          value={formatCount(totalTransactions)}
          loading={loading}
          hint={transactionBreakdownHint}
          icon={Receipt}
          tone="blue"
          emphasis
        />

        <AdminStatCard
          label="Cash Payments"
          value={
            <CurrencyAmountStack
              items={cashByCurrency}
              emptyLabel="No cash sales"
            />
          }
          loading={loading}
          hint="In-store cash drawer today"
          icon={Banknote}
          tone="emerald"
        />

        <AdminStatCard
          label="QR Payments"
          value={
            <CurrencyAmountStack
              items={qrByCurrency}
              emptyLabel="No QR sales"
            />
          }
          loading={loading}
          hint="Verified ABA Merchant QR today"
          icon={QrCode}
          tone="blue"
        />
      </div>
    </section>
  )
}
