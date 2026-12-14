import { formatMoney } from '@/lib/format'
import type { PosSaleReceipt } from '@/features/pos/types'
import { posPaymentMethodLabel } from '@/features/pos/utils'

interface SaleSuccessDialogProps {
  isOpen: boolean
  onClose: () => void
  receipt: PosSaleReceipt | null
  onPrint: () => void
  onNewSale: () => void
}

export function SaleSuccessDialog({
  isOpen,
  onClose,
  receipt,
  onPrint,
  onNewSale,
}: SaleSuccessDialogProps) {
  if (!isOpen || !receipt) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-black/5 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-base font-semibold text-gray-900">Sale Complete</h2>
        </div>

        <div className="px-5 py-6">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="grid size-12 place-items-center rounded-full bg-green-100 text-green-600 mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <path d="M22 4 12 14.01l-3-3" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-500">Amount Paid</p>
            <p className="text-3xl font-bold tabular-nums tracking-tight text-gray-900">
              {formatMoney(receipt.totalAmount, receipt.currency)}
            </p>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-gray-50 p-4 text-sm ring-1 ring-gray-200">
            <div>
              <dt className="text-gray-500">Order</dt>
              <dd className="font-medium text-gray-900">{receipt.orderNumber}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Method</dt>
              <dd className="font-medium text-gray-900">
                {posPaymentMethodLabel(receipt.paymentMethod)}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Provider</dt>
              <dd className="font-medium text-gray-900">{receipt.payment.provider}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Status</dt>
              <dd className="font-medium text-gray-900">{receipt.paymentStatus}</dd>
            </div>
            {receipt.payment.providerReference && (
              <div className="col-span-2">
                <dt className="text-gray-500">Payment Reference</dt>
                <dd className="font-mono font-medium text-gray-900">
                  {receipt.payment.providerReference}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-gray-500">Cashier</dt>
              <dd className="font-medium text-gray-900">{receipt.cashier.name}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Items</dt>
              <dd className="font-medium text-gray-900">{receipt.itemCount} units</dd>
            </div>
          </dl>

          <ul className="mt-4 max-h-48 divide-y divide-gray-100 overflow-y-auto border-y border-gray-100">
            {receipt.items.map((item, i) => (
              <li key={i} className="flex items-center gap-3 py-3 text-sm">
                <span className="font-medium tabular-nums text-gray-400">{item.quantity}×</span>
                <span className="min-w-0 flex-1 truncate font-medium text-gray-900">
                  {item.productName}
                </span>
                <span className="tabular-nums font-semibold text-gray-900">
                  {formatMoney(item.lineTotal, receipt.currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex gap-3 border-t border-gray-100 bg-gray-50 px-5 py-4">
          <button
            onClick={() => { onPrint(); onClose() }}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9V2h12v7" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5" />
              <path d="M18 18h2a2 2 0 0 0 2-2v-5" />
              <rect width="12" height="12" x="6" y="14" rx="2" />
            </svg>
            Print Receipt
          </button>
          <button
            onClick={() => { onNewSale(); onClose() }}
            className="h-11 flex-1 rounded-lg bg-gray-900 text-sm font-semibold text-white shadow-sm hover:bg-gray-800"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            New Sale
          </button>
        </div>
      </div>
    </div>
  )
}