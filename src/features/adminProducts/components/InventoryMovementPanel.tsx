import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowDownCircle, ArrowUpCircle, History } from 'lucide-react'
import { Action } from '@/components/ui/Action'
import { TextField, SelectField, TextAreaField } from '@/components/account/Field'
import { AdminBadge } from '@/components/admin/AdminBadge'
import { AdminTable, AdminTableCell, AdminTableHead, AdminTableHeaderCell, AdminTableRow } from '@/components/admin/AdminTable'
import { EmptyState, ErrorState, InlineNotice } from '@/components/account/States'
import { Skeleton } from '@/components/account/Skeleton'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { useMutation } from '@/hooks/useMutation'
import { useFeedback } from '@/context/feedbackContext'
import { toUserMessage } from '@/lib/api/errors'
import { createAdminInventoryMovement, fetchAdminInventoryMovements } from '@/features/adminProducts/subresourcesApi'
import { stockStatus } from '@/features/adminProducts/inventoryStatus'
import type { Inventory, InventoryMovement, InventoryMovementListResponse, InventoryMovementReason, InventoryMovementType, UUID } from '@/types/api'
import { INVENTORY_MOVEMENT_REASON_LABELS, INVENTORY_MOVEMENT_REASONS } from '@/types/api'

const PAGE_SIZE = 10

function formatDateTime(value: string): string {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

type FormState = { quantity: string; reason: InventoryMovementReason; note: string }
type FormErrors = { quantity?: string; reason?: string; note?: string }

function defaultForm(type: InventoryMovementType): FormState {
  return { quantity: '', reason: INVENTORY_MOVEMENT_REASONS[type][0], note: '' }
}

function validateForm(form: FormState, type: InventoryMovementType): FormErrors {
  const errors: FormErrors = {}
  const qty = Number(form.quantity)
  if (!form.quantity.trim()) errors.quantity = 'Quantity is required.'
  else if (!Number.isInteger(qty) || qty <= 0) errors.quantity = 'Enter a positive whole number.'
  else if (qty > 2_147_483_647) errors.quantity = 'Quantity is too large.'
  if (!form.reason) errors.reason = 'Reason is required.'
  else if (!INVENTORY_MOVEMENT_REASONS[type].includes(form.reason)) errors.reason = 'Select a valid reason.'
  if (form.note.length > 500) errors.note = 'Note must be 500 characters or fewer.'
  return errors
}

export function InventoryMovementPanel({
  productId,
  variantId,
  inventory,
  onChanged,
}: {
  productId: UUID
  variantId: UUID
  inventory: Inventory | null
  onChanged: () => void
}) {
  const { showFeedback, confirmFeedback } = useFeedback()
  const [activeType, setActiveType] = useState<InventoryMovementType | null>(null)
  const [form, setForm] = useState<FormState>(defaultForm('IN'))
  const [errors, setErrors] = useState<FormErrors>({})
  const [page, setPage] = useState(1)

  const history = useAsyncResource<InventoryMovementListResponse>(
    (signal) => fetchAdminInventoryMovements(productId, variantId, { page, limit: PAGE_SIZE }, signal),
    [productId, variantId, page],
  )

  const movementMutation = useMutation(
    (payload: { movementType: InventoryMovementType; quantity: number; reason: InventoryMovementReason; note?: string }) =>
      createAdminInventoryMovement(productId, variantId, payload),
    {
      onSuccess: (result) => {
        showFeedback({
          type: 'success',
          title: activeType === 'IN' ? 'Stock in recorded' : 'Stock out recorded',
          message: `Movement saved. New physical quantity: ${result.inventory.quantity}.`,
        })
        setActiveType(null)
        setForm(defaultForm('IN'))
        setErrors({})
        if (page === 1) {
          history.refetch()
        } else {
          setPage(1)
        }
        onChanged()
      },
    },
  )

  const openForm = (type: InventoryMovementType) => {
    movementMutation.reset()
    setErrors({})
    setForm(defaultForm(type))
    setActiveType(type)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!activeType || movementMutation.isPending || !inventory) return
    const nextErrors = validateForm(form, activeType)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const qty = Number(form.quantity)
    if (activeType === 'OUT' && inventory.quantity - qty < inventory.reservedQuantity) {
      setErrors({ quantity: `Stock out would reduce physical quantity below reserved (${inventory.reservedQuantity}).` })
      return
    }

    const confirmed = await confirmFeedback({
      type: 'warning',
      title: activeType === 'IN' ? 'Confirm stock in' : 'Confirm stock out',
      message: `${activeType === 'IN' ? 'Add' : 'Remove'} ${qty} unit(s) (${INVENTORY_MOVEMENT_REASON_LABELS[form.reason]})? Physical stock will change from ${inventory.quantity} to ${activeType === 'IN' ? inventory.quantity + qty : inventory.quantity - qty}. Reserved stock stays ${inventory.reservedQuantity}.`,
      confirmLabel: activeType === 'IN' ? 'Confirm stock in' : 'Confirm stock out',
      cancelLabel: 'Cancel',
    })
    if (!confirmed) return

    await movementMutation.run({
      movementType: activeType,
      quantity: qty,
      reason: form.reason,
      ...(form.note.trim() ? { note: form.note.trim() } : {}),
    })
  }

  const items = history.data?.items ?? []
  const pagination = history.data
  const available = inventory?.available ?? 0
  const status = stockStatus(available)

  return (
    <div className="mt-6 space-y-5 border-t border-line-soft pt-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-[13px] font-semibold text-ink">Stock movements</h4>
          <p className="mt-1 text-[12px] leading-relaxed text-graphite">Record auditable stock in/out movements. Reserved stock is not changed by manual movements.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Action size="sm" variant="outline" disabled={!inventory || movementMutation.isPending} onClick={() => openForm('IN')}>
            <ArrowUpCircle size={14} aria-hidden /> Stock in
          </Action>
          <Action size="sm" variant="outline" disabled={!inventory || movementMutation.isPending} onClick={() => openForm('OUT')}>
            <ArrowDownCircle size={14} aria-hidden /> Stock out
          </Action>
        </div>
      </div>

      {inventory && (
        <div className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
          <div className="bg-paper-pure px-3 py-3"><p className="text-[11px] text-graphite">Physical stock</p><p className="mt-1 font-mono text-[15px] tabular-nums text-ink">{inventory.quantity}</p></div>
          <div className="bg-paper-pure px-3 py-3"><p className="text-[11px] text-graphite">Reserved stock</p><p className="mt-1 font-mono text-[15px] tabular-nums text-ink">{inventory.reservedQuantity}</p></div>
          <div className="bg-paper-pure px-3 py-3"><p className="text-[11px] text-graphite">Available stock</p><p className="mt-1 font-mono text-[15px] tabular-nums text-ink">{inventory.available}</p></div>
          <div className="bg-paper-pure px-3 py-3"><p className="text-[11px] text-graphite">Status</p><div className="mt-1"><AdminBadge variant={status.variant}>{status.label}</AdminBadge></div></div>
        </div>
      )}

      {!inventory && (
        <InlineNotice tone="info" message="Create a stock row first before recording stock movements." />
      )}

      {activeType && inventory && (
        <form onSubmit={(e) => void submit(e)} className="space-y-4 border border-line bg-paper-pure p-4" aria-label={activeType === 'IN' ? 'Stock in form' : 'Stock out form'}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold text-ink">{activeType === 'IN' ? 'Stock in' : 'Stock out'}</p>
              <p className="mt-0.5 text-[12px] text-graphite">{activeType === 'IN' ? 'Increase physical stock. Reserved stock stays unchanged.' : 'Decrease physical stock. Cannot go below reserved stock.'}</p>
            </div>
            <AdminBadge variant={activeType === 'IN' ? 'success' : 'warning'}>{activeType}</AdminBadge>
          </div>

          {movementMutation.error !== undefined && <InlineNotice message={toUserMessage(movementMutation.error)} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name={`movement-qty-${activeType}`}
              label="Quantity"
              inputMode="numeric"
              value={form.quantity}
              onChange={(e) => { setForm((f) => ({ ...f, quantity: e.target.value })); setErrors((er) => ({ ...er, quantity: undefined })); }}
              hint="Positive whole number."
              error={errors.quantity}
              required
            />
            <SelectField
              name={`movement-reason-${activeType}`}
              label="Reason"
              value={form.reason}
              onChange={(e) => { setForm((f) => ({ ...f, reason: e.target.value as InventoryMovementReason })); setErrors((er) => ({ ...er, reason: undefined })); }}
              error={errors.reason}
            >
              {INVENTORY_MOVEMENT_REASONS[activeType].map((reason) => (
                <option key={reason} value={reason}>{INVENTORY_MOVEMENT_REASON_LABELS[reason]}</option>
              ))}
            </SelectField>
          </div>

          <TextAreaField
            name={`movement-note-${activeType}`}
            label="Note (optional)"
            value={form.note}
            onChange={(e) => { setForm((f) => ({ ...f, note: e.target.value })); setErrors((er) => ({ ...er, note: undefined })); }}
            hint={`${form.note.length}/500`}
            error={errors.note}
            rows={2}
            maxLength={500}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3">
            <p className="text-[12px] text-graphite">
              Current: <span className="font-mono text-ink tabular-nums">{inventory.quantity}</span> physical / <span className="font-mono text-ink tabular-nums">{inventory.reservedQuantity}</span> reserved
            </p>
            <div className="flex gap-2">
              <Action type="button" size="sm" variant="outline" onClick={() => { setActiveType(null); movementMutation.reset(); }} disabled={movementMutation.isPending}>Cancel</Action>
              <Action type="submit" size="sm" disabled={movementMutation.isPending}>{movementMutation.isPending ? 'Saving...' : 'Review & submit'}</Action>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <History size={14} className="text-graphite" aria-hidden />
          <p className="text-[13px] font-semibold text-ink">Movement history</p>
        </div>

        {history.isLoading && (
          <div className="space-y-2" role="status" aria-busy="true"><span className="sr-only">Loading movement history</span><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
        )}

        {!history.isLoading && history.error !== undefined && (
          <ErrorState message={toUserMessage(history.error)} onRetry={history.refetch} />
        )}

        {!history.isLoading && history.error === undefined && items.length === 0 && (
          <EmptyState align="left" eyebrow="No movements" title="No stock movements yet" description="Stock in/out movements recorded for this variant will appear here." className="border-line-soft bg-paper-pure py-8" />
        )}

        {!history.isLoading && history.error === undefined && items.length > 0 && (
          <>
            <AdminTable className="bg-paper-pure">
              <AdminTableHead>
                <tr>
                  <AdminTableHeaderCell>Date/time</AdminTableHeaderCell>
                  <AdminTableHeaderCell>Type</AdminTableHeaderCell>
                  <AdminTableHeaderCell align="right">Qty</AdminTableHeaderCell>
                  <AdminTableHeaderCell align="right">Before</AdminTableHeaderCell>
                  <AdminTableHeaderCell align="right">After</AdminTableHeaderCell>
                  <AdminTableHeaderCell align="right">Reserved</AdminTableHeaderCell>
                  <AdminTableHeaderCell>Reason</AdminTableHeaderCell>
                  <AdminTableHeaderCell>Note</AdminTableHeaderCell>
                  <AdminTableHeaderCell>Admin</AdminTableHeaderCell>
                </tr>
              </AdminTableHead>
              <tbody>
                {items.map((m: InventoryMovement) => (
                  <AdminTableRow key={m.id}>
                    <AdminTableCell className="whitespace-nowrap text-[12px] text-graphite">{formatDateTime(m.createdAt)}</AdminTableCell>
                    <AdminTableCell><AdminBadge variant={m.movementType === 'IN' ? 'success' : 'warning'}>{m.movementType}</AdminBadge></AdminTableCell>
                    <AdminTableCell align="right" className="font-mono tabular-nums">{m.movementType === 'IN' ? '+' : '-'}{m.quantity}</AdminTableCell>
                    <AdminTableCell align="right" className="font-mono tabular-nums text-graphite">{m.previousPhysicalQuantity}</AdminTableCell>
                    <AdminTableCell align="right" className="font-mono tabular-nums">{m.newPhysicalQuantity}</AdminTableCell>
                    <AdminTableCell align="right" className="font-mono tabular-nums text-graphite">{m.previousReservedQuantity}</AdminTableCell>
                    <AdminTableCell className="text-[12px]">{INVENTORY_MOVEMENT_REASON_LABELS[m.reason] ?? m.reason}</AdminTableCell>
                    <AdminTableCell className="max-w-[180px] truncate text-[12px] text-graphite" title={m.note ?? undefined}>{m.note ?? '—'}</AdminTableCell>
                    <AdminTableCell className="text-[12px]"><div className="max-w-[180px]"><p className="truncate text-ink">{m.createdByAdmin.name || '—'}</p><p className="truncate text-[11px] text-graphite">{m.createdByAdmin.email}</p></div></AdminTableCell>
                  </AdminTableRow>
                ))}
              </tbody>
            </AdminTable>

            {pagination && pagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
                <p className="text-graphite">Page {pagination.page} of {pagination.totalPages} · {pagination.total} movement{pagination.total === 1 ? '' : 's'}</p>
                <div className="flex gap-2">
                  <Action size="sm" variant="outline" disabled={pagination.page <= 1 || history.isLoading} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Action>
                  <Action size="sm" variant="outline" disabled={pagination.page >= pagination.totalPages || history.isLoading} onClick={() => setPage((p) => p + 1)}>Next</Action>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
