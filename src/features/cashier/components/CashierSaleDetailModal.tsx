import { useEffect } from 'react'
import { Lock, X } from 'lucide-react'
import { AdminBadge } from '@/components/admin/AdminBadge'
import { ErrorState } from '@/components/account/States'
import { Skeleton } from '@/components/account/Skeleton'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { toUserMessage } from '@/lib/api/errors'
import { formatMoney } from '@/lib/money'
import { fetchCashierSaleDetail } from '../api'
import { cashierPaymentMethodLabel, formatSaleDateTime } from '../reporting'

interface CashierSaleDetailModalProps {
  orderId: string | null
  onClose: () => void
}

export function CashierSaleDetailModal({
  orderId,
  onClose,
}: CashierSaleDetailModalProps) {
  const detail = useAsyncResource(
    (signal) =>
      orderId ? fetchCashierSaleDetail(orderId, signal) : Promise.resolve(undefined),
    [orderId],
  )

  useEffect(() => {
    if (!orderId) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [orderId, onClose])

  if (!orderId) return null

  const sale = detail.data

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cashier-sale-detail-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-line bg-paper-pure shadow-raised"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-graphite">
              Completed POS Transaction
            </p>
            <h2
              id="cashier-sale-detail-title"
              className="mt-1 font-mono text-lg font-bold text-ink"
            >
              {sale?.transactionId ?? 'Loading transaction…'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction details"
            className="grid size-9 place-items-center rounded-lg text-graphite transition-colors hover:bg-bone hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {detail.isLoading ? (
            <div className="space-y-4" role="status" aria-busy="true">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-40 w-full rounded-lg" />
            </div>
          ) : detail.error !== undefined ? (
            <ErrorState message={toUserMessage(detail.error)} onRetry={detail.refetch} />
          ) : sale ? (
            <div className="space-y-6">
              <div className="grid gap-3 rounded-xl border border-line bg-paper p-4 sm:grid-cols-2">
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    Order Number
                  </span>
                  <span className="mt-0.5 block font-mono text-[13px] font-semibold text-ink">
                    {sale.orderNumber}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    Date & Time
                  </span>
                  <span className="mt-0.5 block text-[13px] text-ink">
                    {formatSaleDateTime(sale.dateTime)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    Payment Method
                  </span>
                  <span className="mt-0.5 block text-[13px] font-medium text-ink">
                    {cashierPaymentMethodLabel(sale.paymentMethod)} · {sale.provider}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-graphite">
                    Status & Currency
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    <AdminBadge variant="success" size="sm">
                      {sale.status === 'DELIVERED' ? 'Completed' : sale.status}
                    </AdminBadge>
                    <span className="rounded border border-line bg-bone px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">
                      {sale.currency}
                    </span>
                  </div>
                </div>
                {sale.providerReference && (
                  <div className="sm:col-span-2">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-graphite">
                      Provider Reference
                    </span>
                    <span className="mt-0.5 block font-mono text-[13px] text-ink">
                      {sale.providerReference}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-3 text-[13px] font-semibold uppercase tracking-[0.06em] text-graphite">
                  Line Items ({sale.itemCount})
                </h3>
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead className="border-b border-line bg-canvas/50">
                      <tr>
                        <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-graphite">
                          Item
                        </th>
                        <th className="px-3 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-graphite">
                          Qty
                        </th>
                        <th className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-graphite">
                          Unit
                        </th>
                        <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-graphite">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-soft">
                      {sale.items.map((item, idx) => (
                        <tr key={`${item.sku}-${idx}`}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-ink">{item.productName}</p>
                            <p className="mt-0.5 font-mono text-[11px] text-graphite">
                              {item.sku}
                              {item.options.length > 0
                                ? ` · ${item.options.map((o) => `${o.optionName}: ${o.optionValue}`).join(', ')}`
                                : ''}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-center font-mono tabular-nums">
                            {item.quantity}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-graphite">
                            {formatMoney(item.unitPrice, sale.currency)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-ink">
                            {formatMoney(item.lineTotal, sale.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-line bg-paper p-4 text-[13px]">
                <div className="flex justify-between text-graphite">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(sale.subtotal, sale.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-graphite">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(sale.discountAmount, sale.currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-line pt-2 text-[15px] font-bold text-ink">
                  <span>Total Paid ({sale.currency})</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(sale.totalAmount, sale.currency)}
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/40 px-5 py-3 sm:px-6">
          <p className="inline-flex items-center gap-1.5 text-[11.5px] text-graphite">
            <Lock size={12} aria-hidden />
            <span>Completed POS records are read-only and cannot be modified or deleted.</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-line bg-paper-pure px-4 text-[13px] font-semibold text-ink transition-colors hover:border-ink"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
