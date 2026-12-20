import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { Action } from '@/components/ui/Action'
import { Plate } from '@/components/product/ProductStates'
import { PageHeader, Panel, PanelHeader } from '@/components/account/PageHeader'
import { DefinitionRow } from '@/components/account/Bits'
import { EmptyState, ErrorState, InlineNotice } from '@/components/account/States'
import { SkeletonCard } from '@/components/account/Skeleton'
import { useCartActions } from '@/features/cart/useCartActions'
import { toUserMessage } from '@/lib/api/errors'
import { formatUsdBaseMoney } from '@/lib/money'
import { useStoreCurrencyConfig } from '@/features/storeSettings/useStoreCurrency'
import type { CartLine } from '@/types/api'

export default function Bag() {
  const cart = useCartActions()
  const { currency, usdToKhrRate } = useStoreCurrencyConfig()
  const [confirmingClear, setConfirmingClear] = useState(false)

  if (cart.isLoading) {
    return (
      <div className="space-y-8">
        <PageHeader eyebrow="Account" title="Your bag" />
        <SkeletonCard rows={3} />
      </div>
    )
  }

  if (cart.error) {
    return (
      <div className="space-y-8">
        <PageHeader eyebrow="Account" title="Your bag" />
        <ErrorState message={toUserMessage(cart.error)} onRetry={cart.refetch} />
      </div>
    )
  }

  if (cart.lines.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader eyebrow="Account" title="Your bag" />
        <EmptyState
          eyebrow="Nothing here"
          title="Your bag is empty"
          description="Anything you add from the collection or your wishlist is kept here against your account, on any device."
          action={
            <Action to="/shop" withArrow className="w-full justify-center sm:w-auto">
              Shop the collection
            </Action>
          }
        />
      </div>
    )
  }

  const blocking = cart.lines.filter(cannotBeOrdered)

  return (
    <div className="min-w-0 space-y-8">
      <PageHeader
        eyebrow="Account"
        title="Your bag"
        description="Held on the studio server against your account. Quantities and prices are the server's, checked again at checkout."
        action={
          confirmingClear ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <span className="text-[13px] text-graphite">Empty the whole bag?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={cart.isClearing}
                  onClick={() => void cart.clear()}
                  className="inline-flex min-h-10 flex-1 items-center justify-center border border-signal px-3 text-[13px] font-medium text-signal transition-colors hover:bg-signal hover:text-paper disabled:opacity-40 sm:flex-none"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="inline-flex min-h-10 flex-1 items-center justify-center px-2 text-[13px] font-medium text-graphite transition-colors hover:text-ink sm:flex-none"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingClear(true)}
              className="inline-flex min-h-10 w-full items-center justify-center border border-line px-3 text-[13px] font-medium text-graphite transition-colors hover:border-ink hover:text-ink sm:w-auto"
            >
              Empty bag
            </button>
          )
        }
      />

      {cart.actionError !== undefined && (
        <InlineNotice
          message={toUserMessage(cart.actionError)}
          onDismiss={cart.dismissActionError}
        />
      )}

      {blocking.length > 0 && (
        <InlineNotice
          tone="info"
          message={
            blocking.length === 1
              ? 'One line cannot be fulfilled as it stands. Reduce its quantity or remove it to continue.'
              : `${blocking.length} lines cannot be fulfilled as they stand. Reduce their quantities or remove them to continue.`
          }
        />
      )}

      <div className="grid min-w-0 gap-5 lg:grid-cols-3">
        <Panel className="min-w-0 lg:col-span-2">
          <PanelHeader
            title={`${cart.itemCount} ${cart.itemCount === 1 ? 'piece' : 'pieces'} across ${cart.lines.length} ${cart.lines.length === 1 ? 'line' : 'lines'}`}
            hint={cart.isRefreshing ? 'Checking current prices and stock…' : undefined}
          />

          <ul className="divide-y divide-line-soft">
            {cart.lines.map((line) => (
              <li key={line.id} className="px-3.5 py-4 sm:px-6 sm:py-6">
                <CartRow
                  line={line}
                  currency={currency}
                  usdToKhrRate={usdToKhrRate}
                  isPending={cart.isPendingLine(line.id)}
                  onQuantity={(quantity) => void cart.setQuantity(line.id, quantity)}
                  onRemove={() => void cart.removeLine(line.id)}
                />
              </li>
            ))}
          </ul>
        </Panel>

        <div className="min-w-0 space-y-5">
          <Panel>
            <PanelHeader title="Summary" />
            <dl className="px-3.5 py-4 sm:px-6 sm:py-5">
              <DefinitionRow label="Subtotal">
                <span className="text-[14px] tabular-nums text-ink">
                  {formatUsdBaseMoney(cart.cart?.subtotal ?? '0.00', currency, usdToKhrRate)}
                </span>
              </DefinitionRow>
              <DefinitionRow label="Shipping">
                <span className="text-xs text-graphite">Priced at checkout</span>
              </DefinitionRow>
            </dl>

            <div className="border-t border-line px-3.5 py-4 sm:px-6 sm:py-5">
              <Action
                to="/account/checkout"
                className="w-full justify-center"
                disabled={blocking.length > 0}
              >
                Checkout
              </Action>
              {blocking.length > 0 && (
                <p className="mt-3 text-xs leading-relaxed text-signal">
                  Reduce the highlighted quantities to continue.
                </p>
              )}
            </div>
          </Panel>

          <Panel className="p-4 sm:p-6">
            <p className="eyebrow text-ink">Stock availability</p>
            <p className="mt-3 text-sm leading-relaxed text-graphite">
             Adding an item to your bag does not reserve it. Stock availability is checked again at checkout. If an item becomes unavailable before you place your order, checkout will ask you to update your bag before proceeding.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  )
}

type CartRowProps = {
  line: CartLine
  currency: string
  usdToKhrRate: number
  isPending: boolean
  onQuantity: (quantity: number) => void
  onRemove: () => void
}

const CartRow = ({
  line,
  currency,
  usdToKhrRate,
  isPending,
  onQuantity,
  onRemove,
}: CartRowProps) => {
  const { product, variant } = line
  const label = `${product.name}, ${variant.sku}`
  const withdrawn = !variant.isActive || !product.isActive
  const max = line.available ?? 0
  const atMax = line.quantity >= max

  return (
    <div
      aria-busy={isPending}
      className={`flex min-w-0 items-start gap-3 ${isPending ? 'opacity-50' : ''}`}
    >
      {/* Thumbnail */}
      <div className="size-16 shrink-0 overflow-hidden rounded-md border border-line bg-bone sm:size-24">
        <Plate
          src={product.image?.imageUrl}
          alt={product.image?.altText ?? product.name}
          fit="cover"
          position="object-top"
        />
      </div>

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {/* Title + SKU + Line total */}
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={`/product/${product.id}`}
              className="line-clamp-2 text-[13px] font-medium text-ink underline-offset-4 hover:underline"
            >
              {product.name}
            </Link>
            <p className="mt-0.5 font-mono text-[11px] text-graphite">{variant.sku}</p>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-[10.5px] font-medium uppercase tracking-wider text-graphite">
              Total
            </p>
            <span className="mt-0.5 block font-mono text-[13px] font-semibold tabular-nums text-ink">
              {formatUsdBaseMoney(line.lineTotal, currency, usdToKhrRate)}
            </span>
          </div>
        </div>

        {/* Option chips */}
        {variant.options.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {variant.options.map((option) => (
              <li
                key={`${option.optionName}-${option.optionValue}`}
                className="border border-line bg-bone px-1.5 py-0.5 text-[11px] text-graphite"
              >
                {option.optionName}: {option.optionValue}
              </li>
            ))}
          </ul>
        )}

        {/* Stock status */}
        <p className="text-[11.5px] text-graphite">
          {stockLabel(line)}
          {line.exceedsAvailable && (
            <span className="ml-2 text-signal">— not fulfillable</span>
          )}
          {withdrawn && !line.exceedsAvailable && (
            <span className="ml-2 text-signal">— withdrawn from sale</span>
          )}
        </p>

        {/* Controls row: compact inline stepper + unit price + remove */}
        <div className="mt-1 flex min-w-0 items-center gap-2">
          {/* Compact inline stepper */}
          <div className="inline-flex h-8 shrink-0 items-center rounded-md border border-line bg-paper">
            <button
              type="button"
              onClick={() => onQuantity(line.quantity - 1)}
              disabled={isPending || line.quantity <= 1}
              aria-label={`Decrease quantity of ${label}`}
              className="grid size-8 place-items-center text-graphite transition-colors hover:text-ink disabled:opacity-35"
            >
              <Minus size={13} strokeWidth={2.2} />
            </button>

            <span className="min-w-[2rem] px-1 text-center font-mono text-[12.5px] font-semibold tabular-nums text-ink">
              {line.quantity}
            </span>

            <button
              type="button"
              onClick={() => onQuantity(line.quantity + 1)}
              disabled={isPending || atMax}
              aria-label={`Increase quantity of ${label}`}
              className="grid size-8 place-items-center text-graphite transition-colors hover:text-ink disabled:opacity-35"
            >
              <Plus size={13} strokeWidth={2.2} />
            </button>
          </div>

          <span className="min-w-0 truncate font-mono text-[11.5px] text-graphite tabular-nums">
            × {formatUsdBaseMoney(line.unitPrice, currency, usdToKhrRate)}
          </span>

          <button
            type="button"
            onClick={onRemove}
            disabled={isPending}
            aria-label={`Remove ${label} from your bag`}
            className="ml-auto grid size-8 shrink-0 place-items-center rounded-md border border-line text-graphite transition-colors duration-200 hover:border-signal hover:text-signal disabled:opacity-40"
          >
            <Trash2 size={13} strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </div>
  )
}

const stockLabel = (line: CartLine): string => {
  if (line.available === null) return 'No stock recorded for this variant'
  if (line.available === 0) return 'Sold out'
  return `${line.available} in stock`
}

const cannotBeOrdered = (line: CartLine): boolean =>
  line.exceedsAvailable || !line.variant.isActive || !line.product.isActive