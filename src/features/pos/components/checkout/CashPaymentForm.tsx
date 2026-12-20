interface CashPaymentFormProps {
  totalAmount: number
  currency: 'USD' | 'KHR'
  cashReceived: string
  setCashReceived: (value: string) => void
  formatMoney: (amount: number | string) => string
}

export function CashPaymentForm({ totalAmount, currency, cashReceived, setCashReceived, formatMoney }: CashPaymentFormProps) {
  const received = Number(cashReceived)
  const change = Number.isFinite(received) ? received - totalAmount : 0
  const step = currency === 'KHR' ? '1' : '0.01'
  const placeholder = currency === 'KHR' ? String(Math.round(totalAmount)) : totalAmount.toFixed(2)

  return (
    <div className="space-y-3">
      <label className="mb-1.5 block text-sm font-medium text-gray-700">
        Cash Received
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-400">
          {currency}
        </span>
        <input
          type="number"
          step={step}
          min={totalAmount}
          value={cashReceived}
          onChange={(e) => setCashReceived(e.target.value)}
          autoFocus
          className="h-12 w-full rounded-lg border border-gray-300 bg-white pl-12 pr-3 text-lg font-semibold tabular-nums text-gray-900 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
          placeholder={placeholder}
        />
      </div>
      <div className="mt-2 flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-sm">
        <span className="font-medium text-gray-600">Change</span>
        <span
          className={`font-bold tabular-nums ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}
        >
          {formatMoney(change)}
        </span>
      </div>
    </div>
  )
}
