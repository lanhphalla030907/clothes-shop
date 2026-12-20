import { useState } from 'react'
import type {
  PosPaymentConfirmation,
  PosPaymentMethod,
  PosPaymentProvider,
} from '@/features/pos/types'
import { CardTerminalForm } from './CardTerminalForm'
import { CashPaymentForm } from './CashPaymentForm'
import { QrCodePaymentForm } from './QrCodePaymentForm'
import { convertUsdBaseAmount } from '@/lib/currency'

interface PaymentDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (method: PosPaymentMethod, confirmation?: PosPaymentConfirmation) => void
  /** USD-base total (source of truth). */
  usdSubtotal: number
  currency: 'USD' | 'KHR'
  isSubmitting: boolean
  formatMoney: (usdBaseAmount: number | string) => string
  rateMissing: boolean
  usdToKhrRate: number
}

export function PaymentDialog({ isOpen, ...props }: PaymentDialogProps) {
  if (!isOpen) return null
  return <PaymentDialogContent {...props} />
}

function formatDisplayAmount(amount: number, currency: 'USD' | 'KHR'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'KHR' ? 0 : 2,
    maximumFractionDigits: currency === 'KHR' ? 0 : 2,
  }).format(amount)
}

function PaymentDialogContent({
  onClose,
  onConfirm,
  usdSubtotal,
  currency,
  isSubmitting,
  formatMoney,
  rateMissing,
  usdToKhrRate,
}: Omit<PaymentDialogProps, 'isOpen'>) {
  const converted = convertUsdBaseAmount(usdSubtotal, currency, usdToKhrRate)
  const totalAmount = converted ?? (currency === 'KHR' ? 0 : usdSubtotal)
  const [method, setMethod] = useState<PosPaymentMethod>('CASH')
  const [cashReceived, setCashReceived] = useState(() => (currency === 'KHR' ? String(Math.round(totalAmount)) : totalAmount.toFixed(2)))
  const [qrProvider, setQrProvider] = useState<PosPaymentProvider | ''>('ABA')
  const [qrReference, setQrReference] = useState('')
  const [qrConfirmed, setQrConfirmed] = useState(false)

  const cashNumber = Number(cashReceived)
  const cashInputValid =
    method === 'CASH' && Number.isFinite(cashNumber) && cashNumber >= totalAmount && cashNumber > 0
  const qrReady = method === 'QR_CODE' && qrProvider === 'ABA' && qrConfirmed
  const canSubmit =
    !isSubmitting &&
    !rateMissing &&
    (method === 'CASH'
      ? cashInputValid
      : method === 'QR_CODE'
        ? qrReady
        : true)

  const confirmedAmountString = currency === 'KHR'
    ? String(Math.round(totalAmount))
    : totalAmount.toFixed(2)

  const submit = () => {
    if (!canSubmit) return
    if (method === 'CASH') {
      onConfirm(method, { cashReceived: Number(cashReceived) })
      return
    }
    if (method === 'QR_CODE' && qrProvider === 'ABA') {
      const reference = qrReference.trim()
      onConfirm(method, {
        paymentProvider: qrProvider,
        paymentConfirmed: qrConfirmed,
        ...(reference === '' ? {} : { paymentReference: reference }),
        confirmedAmount: confirmedAmountString,
        confirmedCurrency: currency,
      })
      return
    }
    onConfirm(method)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-black/5 animate-in zoom-in-95 duration-200"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-base font-semibold text-gray-900">Complete Sale</h2>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="-mr-1.5 grid size-8 place-items-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-900 transition-colors"
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-5 py-5">
          <div className="mb-5 flex flex-col items-center justify-center rounded-xl bg-gray-50 py-4 ring-1 ring-gray-200">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Total Due</p>
            <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight text-gray-900">
              {formatMoney(usdSubtotal)}
            </p>
            <p className="mt-1 text-[11px] text-gray-500">Charged in {currency}</p>
          </div>

          {rateMissing ? (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Exchange rate is missing or invalid. Switch to USD or configure a valid USD→KHR rate in Store Settings.
            </div>
          ) : null}

          <p className="mb-2 text-sm font-medium text-gray-700">Payment Method</p>
          <div className="mb-5 grid grid-cols-3 gap-2">
            {([
              { id: 'CASH', label: 'Cash' },
              { id: 'CARD_TERMINAL', label: 'Card' },
              { id: 'QR_CODE', label: 'QR Code' },
            ] as const).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={method === id}
                onClick={() => setMethod(id)}
                className={`flex h-12 items-center justify-center gap-1.5 rounded-lg border-2 text-[13px] font-semibold transition-all ${
                  method === id
                    ? 'border-gray-900 bg-gray-900 text-white shadow-sm'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {method === 'CASH' && (
            <CashPaymentForm
              totalAmount={totalAmount}
              currency={currency}
              cashReceived={cashReceived}
              setCashReceived={setCashReceived}
              formatMoney={(amount) => formatDisplayAmount(typeof amount === 'number' ? amount : Number(amount), currency)}
            />
          )}

          {method === 'CARD_TERMINAL' && <CardTerminalForm />}

          {method === 'QR_CODE' && (
            <QrCodePaymentForm
              totalAmount={totalAmount}
              currency={currency}
              provider={qrProvider}
              setProvider={setQrProvider}
              reference={qrReference}
              setReference={setQrReference}
              confirmed={qrConfirmed}
              setConfirmed={setQrConfirmed}
            />
          )}
        </div>

        <div className="flex gap-3 border-t border-gray-100 bg-gray-50 px-5 py-4">
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="h-11 flex-1 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!canSubmit}
            className="h-11 flex-[1.5] rounded-lg bg-gray-900 text-sm font-semibold text-white shadow-sm hover:bg-gray-800 disabled:opacity-50"
          >
            {isSubmitting ? 'Processing...' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  )
}
