import { useState } from 'react'
import { formatMoney } from '@/lib/format'
import type { PosPaymentMethod } from '@/features/pos/types'
import { CardTerminalForm } from './CardTerminalForm'
import { CashPaymentForm } from './CashPaymentForm'

interface PaymentDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (method: PosPaymentMethod, cashReceived?: number) => void
  totalAmount: number
  currency: string
  isSubmitting: boolean
}

export function PaymentDialog({ isOpen, ...props }: PaymentDialogProps) {
  if (!isOpen) return null
  // Mounting the body only while the dialog is open gives it fresh cash/method
  // state for every sale, instead of resetting it from an effect.
  return <PaymentDialogContent {...props} />
}

function PaymentDialogContent({
  onClose,
  onConfirm,
  totalAmount,
  currency,
  isSubmitting,
}: Omit<PaymentDialogProps, 'isOpen'>) {
  const [method, setMethod] = useState<PosPaymentMethod>('CASH')
  const [cashReceived, setCashReceived] = useState(() => String(totalAmount))

  const cashInputValid =
    method === 'CASH' && Number(cashReceived) >= totalAmount && Number(cashReceived) > 0

  const submit = () => {
    if (method === 'CASH' && !cashInputValid) return
    onConfirm(method, method === 'CASH' ? Number(cashReceived) : undefined)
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
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="px-5 py-5">
          <div className="mb-5 flex flex-col items-center justify-center rounded-xl bg-gray-50 py-4 ring-1 ring-gray-200">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Due
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight text-gray-900">
              {formatMoney(String(totalAmount.toFixed(2)), currency)}
            </p>
          </div>

          <p className="mb-2 text-sm font-medium text-gray-700">Payment Method</p>
          <div className="mb-5 grid grid-cols-2 gap-3">
            {(
              [
                {
                  id: 'CASH',
                  label: 'Cash',
                  Icon: () => (
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14" />
                      <path d="M12 5v14" />
                      <path d="M19 12H5a2 2 0 0 1 0-4h14a2 2 0 0 1 0 4" />
                    </svg>
                  ),
                },
                {
                  id: 'CARD_TERMINAL',
                  label: 'Card',
                  Icon: () => (
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect width="20" height="14" x="2" y="5" rx="2" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                    </svg>
                  ),
                },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setMethod(id)}
                className={`flex h-12 items-center justify-center gap-2 rounded-lg border-2 text-sm font-semibold transition-all ${
                  method === id
                    ? 'border-gray-900 bg-gray-900 text-white shadow-sm'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <Icon />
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
            />
          )}

          {method === 'CARD_TERMINAL' && <CardTerminalForm />}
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
            disabled={isSubmitting || (method === 'CASH' && !cashInputValid)}
            className="h-11 flex-[1.5] rounded-lg bg-gray-900 text-sm font-semibold text-white shadow-sm hover:bg-gray-800 disabled:opacity-50"
          >
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-spin"
                >
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
                Processing...
              </span>
            ) : (
              'Confirm'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
