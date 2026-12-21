import { Eye } from 'lucide-react'
import { AdminBadge } from '@/components/admin/AdminBadge'
import {
  AdminTable,
  AdminTableCell,
  AdminTableHead,
  AdminTableHeaderCell,
  AdminTableRow,
} from '@/components/admin/AdminTable'
import { EmptyState } from '@/components/account/States'
import { Skeleton } from '@/components/account/Skeleton'
import { formatMoney } from '@/lib/money'
import type { CashierSaleRow } from '@/types/api'
import { cashierPaymentMethodLabel, formatSaleDateTime } from '../reporting'

interface CashierTransactionsTableProps {
  rows?: readonly CashierSaleRow[]
  isLoading: boolean
  onSelectSale?: (orderId: string) => void
  emptyTitle?: string
  emptyDescription?: string
}

const statusLabel = (status: string): string =>
  status === 'DELIVERED' ? 'Completed' : status

export function CashierTransactionsTable({
  rows,
  isLoading,
  onSelectSale,
  emptyTitle = 'No POS transactions found',
  emptyDescription = 'Completed in-store POS sales will appear here once recorded.',
}: CashierTransactionsTableProps) {
  if (isLoading && rows === undefined) {
    return (
      <div className="space-y-3 p-5 sm:p-6" role="status" aria-busy="true">
        <span className="sr-only">Loading POS transactions</span>
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-11 w-full rounded-md" />
        ))}
      </div>
    )
  }

  if (!rows || rows.length === 0) {
    return (
      <div className="p-5 sm:p-6">
        <EmptyState
          align="left"
          eyebrow="POS sales"
          title={emptyTitle}
          description={emptyDescription}
        />
      </div>
    )
  }

  return (
    <>
      <div className="hidden lg:block">
        <AdminTable className="rounded-none border-0 shadow-none">
          <AdminTableHead>
            <tr>
              <AdminTableHeaderCell>Transaction ID</AdminTableHeaderCell>
              <AdminTableHeaderCell>Date and Time</AdminTableHeaderCell>
              <AdminTableHeaderCell>Items</AdminTableHeaderCell>
              <AdminTableHeaderCell>Payment Method</AdminTableHeaderCell>
              <AdminTableHeaderCell>Currency</AdminTableHeaderCell>
              <AdminTableHeaderCell className="text-right">Total</AdminTableHeaderCell>
              <AdminTableHeaderCell>Status</AdminTableHeaderCell>
              {onSelectSale && <AdminTableHeaderCell className="text-right">Details</AdminTableHeaderCell>}
            </tr>
          </AdminTableHead>
          <tbody>
            {rows.map((row) => (
              <AdminTableRow
                key={row.orderId}
                className={onSelectSale ? 'cursor-pointer' : ''}
                onClick={onSelectSale ? () => onSelectSale(row.orderId) : undefined}
              >
                <AdminTableCell>
                  <span className="block font-mono text-[12.5px] font-semibold text-ink">
                    {row.transactionId}
                  </span>
                  <span className="block font-mono text-[11px] text-graphite">
                    {row.orderNumber}
                  </span>
                </AdminTableCell>
                <AdminTableCell className="whitespace-nowrap text-[12.5px] text-graphite">
                  {formatSaleDateTime(row.dateTime)}
                </AdminTableCell>
                <AdminTableCell className="font-mono text-[12.5px] tabular-nums">
                  {row.itemCount} {row.itemCount === 1 ? 'item' : 'items'}
                </AdminTableCell>
                <AdminTableCell className="whitespace-nowrap text-[12.5px] text-ink">
                  {cashierPaymentMethodLabel(row.paymentMethod)}
                </AdminTableCell>
                <AdminTableCell>
                  <span className="rounded border border-line bg-bone px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">
                    {row.currency}
                  </span>
                </AdminTableCell>
                <AdminTableCell className="whitespace-nowrap text-right font-mono text-[13px] font-semibold tabular-nums">
                  {formatMoney(row.totalAmount, row.currency)}
                </AdminTableCell>
                <AdminTableCell>
                  <AdminBadge variant="success" size="sm">
                    {statusLabel(row.status)}
                  </AdminBadge>
                </AdminTableCell>
                {onSelectSale && (
                  <AdminTableCell className="text-right">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        onSelectSale(row.orderId)
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-paper-pure px-2.5 text-[12px] font-medium text-ink transition-colors hover:border-ink hover:bg-bone"
                    >
                      <Eye size={13} aria-hidden />
                      <span>View</span>
                    </button>
                  </AdminTableCell>
                )}
              </AdminTableRow>
            ))}
          </tbody>
        </AdminTable>
      </div>

      {/* Tablet / Mobile responsive list */}
      <ul className="divide-y divide-line-soft lg:hidden">
        {rows.map((row) => (
          <li key={row.orderId} className="space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[13px] font-semibold text-ink">
                  {row.transactionId}
                </p>
                <p className="font-mono text-[11px] text-graphite">
                  {row.orderNumber} · {formatSaleDateTime(row.dateTime)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[14px] font-bold text-ink tabular-nums">
                  {formatMoney(row.totalAmount, row.currency)}
                </p>
                <span className="inline-block font-mono text-[10.5px] font-semibold text-graphite">
                  {row.currency}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-graphite">
                <span>{cashierPaymentMethodLabel(row.paymentMethod)}</span>
                <span aria-hidden>·</span>
                <span className="font-mono tabular-nums">
                  {row.itemCount} {row.itemCount === 1 ? 'item' : 'items'}
                </span>
                <AdminBadge variant="success" size="sm">
                  {statusLabel(row.status)}
                </AdminBadge>
              </div>

              {onSelectSale && (
                <button
                  type="button"
                  onClick={() => onSelectSale(row.orderId)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-paper-pure px-2.5 text-[12px] font-medium text-ink transition-colors hover:border-ink"
                >
                  <Eye size={13} aria-hidden />
                  <span>Details</span>
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
