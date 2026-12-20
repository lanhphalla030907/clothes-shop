import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Truck, Ruler, RotateCcw } from 'lucide-react'
import { ProductCard } from '@/components/product/ProductCard'
import { SaveToWishlist } from '@/components/product/SaveToWishlist'
import { Plate, ProductDetailSkeleton, ProductNotice } from '@/components/product/ProductStates'
import { Reveal } from '@/components/ui/Reveal'
import { Action } from '@/components/ui/Action'
import { SmartImage } from '@/components/ui/SmartImage'
import { useProductDetail, useRelatedPieces } from '@/features/catalogue/useCatalogue'
import { initialSelection, isBuyable, reachableAxes, variantFor } from '@/features/catalogue/present'
import { fetchProductAttributes } from '@/features/productAttributes/api'
import { useCartActions } from '@/features/cart/useCartActions'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { isApiError, toUserMessage } from '@/lib/api/errors'
import { formatUsdBaseMoney } from '@/lib/money'
import { useStoreCurrencyConfig } from '@/features/storeSettings/useStoreCurrency'
import type {
  CatalogueAxis,
  CatalogueDetail,
  CatalogueAxisValue,
  OptionSelection,
} from '@/types'
import type { ProductAttribute } from '@/types/api'

const EASE = [0.16, 1, 0.3, 1] as const

const MAX_QUANTITY = 10

const ASSURANCES = [
  { icon: Truck, label: 'Free express over $500' },
  { icon: RotateCcw, label: '30-day returns' },
  { icon: Ruler, label: 'True to size' },
] as const

export default function ProductDetails() {
  const { id } = useParams<{ id: string }>()
  const resource = useProductDetail(id)

  if (resource.isLoading) return <ProductDetailSkeleton />

  if (resource.error !== undefined) {
    if (isApiError(resource.error) && resource.error.kind === 'notFound') {
      return (
        <ProductNotice
          eyebrow="Not found"
          title="This piece has moved on"
          message="It is either out of the current release or has been archived. The rest of the collection is still open."
        />
      )
    }

    return (
      <ProductNotice
        eyebrow="The catalogue did not load"
        title="Nothing to show"
        message={toUserMessage(resource.error)}
        action={
          <Action size="sm" onClick={resource.refetch}>
            Try again
          </Action>
        }
      />
    )
  }

  if (!resource.data) return <ProductNotice eyebrow="Not found" title="This piece has moved on" message="It is either out of the current release or has been archived." />

  return <Piece detail={resource.data} />
}

function Piece({ detail }: { detail: CatalogueDetail }) {
  const { currency, usdToKhrRate } = useStoreCurrencyConfig()
  const { add, isPendingVariant, actionError } = useCartActions()
  const related = useRelatedPieces(detail.categoryId, detail.id)
  const attributes = useAsyncResource<ProductAttribute[]>(
    (signal) => fetchProductAttributes(detail.id, signal),
    [detail.id],
  )

  const [selection, setSelection] = useState<OptionSelection>(() =>
    initialSelection(detail.variants, detail.axes),
  )
  const [quantity, setQuantity] = useState(1)
  const [justAdded, setJustAdded] = useState(false)

  const [shownId, setShownId] = useState(detail.id)
  if (shownId !== detail.id) {
    setShownId(detail.id)
    setSelection(initialSelection(detail.variants, detail.axes))
    setQuantity(1)
    setJustAdded(false)
  }

  const axes = useMemo(
    () => reachableAxes(detail.variants.filter(isBuyable), detail.axes, selection),
    [detail, selection],
  )

  const selected = variantFor(detail.variants, selection)
  const price = selected?.price ?? detail.price
  const stock = selected?.available ?? null
  const buyable = selected !== undefined && isBuyable(selected)
  const pending = selected ? isPendingVariant(selected.id) : false

  const ceiling = Math.max(1, Math.min(MAX_QUANTITY, stock ?? MAX_QUANTITY))

  useEffect(() => {
    if (!justAdded) return
    const timer = window.setTimeout(() => setJustAdded(false), 4000)
    return () => window.clearTimeout(timer)
  }, [justAdded])

  const handleAdd = async () => {
    if (!selected) return
    if (await add(selected.id, quantity)) setJustAdded(true)
  }

  return (
    <>
      <div className="container-editorial pt-24 sm:pt-32">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-graphite uppercase"
        >
          <Link to="/shop" className="transition-colors hover:text-ink">
            Collection
          </Link>
          <span aria-hidden>/</span>
          {detail.categorySlug ? (
            <Link to={`/shop?category=${detail.categorySlug}`} className="transition-colors hover:text-ink">
              {detail.category}
            </Link>
          ) : (
            <span className="text-graphite">{detail.category}</span>
          )}
          <span aria-hidden>/</span>
          <span className="text-ink">{detail.name}</span>
        </nav>
      </div>

      <div className="container-editorial grid gap-10 pt-8 pb-20 sm:pt-12 lg:grid-cols-12 lg:gap-14 lg:pb-32">
        
        {/* GALLERY */}
        <Gallery detail={detail} />

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.05, ease: EASE }}
            >
              <div className="flex items-center justify-between gap-4">
                <span className="eyebrow text-graphite">{detail.category}</span>
                <span className="text-[12px] font-medium text-graphite">{stockLabel(stock)}</span>
              </div>

              <h1 className="type-display mt-5 text-[11vw] leading-[0.86] sm:text-[7vw] lg:text-[3.4rem]">
                {detail.name}
              </h1>

              <p className="mt-4 font-mono text-lg tracking-[0.02em] tabular-nums">
                {formatUsdBaseMoney(price, currency, usdToKhrRate)}
              </p>

              {detail.description && (
                <p className="mt-6 text-sm leading-[1.85] text-graphite sm:text-[15px]">
                  {detail.description}
                </p>
              )}
            </motion.div>

            {axes.map((axis, index) => (
              <AxisRow
                key={axis.name}
                axis={axis}
                selected={selection[axis.name]}
                onSelect={(value) => setSelection((current) => ({ ...current, [axis.name]: value }))}
                delay={0.12 + index * 0.06}
              />
            ))}

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.24, ease: EASE }}
              className="mt-8 hidden gap-3 lg:flex"
            >
              <QuantityControl quantity={quantity} ceiling={ceiling} onChange={setQuantity} />

              <button
                type="button"
                onClick={() => void handleAdd()}
                disabled={!buyable || pending}
                aria-busy={pending}
                className="group relative flex h-12 flex-1 items-center justify-center gap-3 overflow-hidden bg-ink py-0 text-[13px] font-semibold tracking-[0.04em] text-paper uppercase transition-colors duration-500 ease-editorial hover:text-ink disabled:pointer-events-none disabled:opacity-40"
              >
                <span
                  aria-hidden
                  className="absolute inset-0 origin-bottom scale-y-0 bg-paper transition-transform duration-500 ease-editorial group-hover:scale-y-100"
                />
                <span className="relative z-10 flex items-center gap-2">
                  {addLabel({ buyable, pending, justAdded })}
                  <ArrowRight
                    size={13}
                    strokeWidth={1.5}
                    className="transition-transform duration-500 ease-editorial group-hover:translate-x-1"
                  />
                </span>
              </button>
            </motion.div>

            <SaveToWishlist
              productId={detail.id}
              productName={detail.name}
              variant="inline"
            />

            {actionError !== undefined && (
              <p
                role="alert"
                className="mt-4 hidden border border-signal/30 bg-signal-soft px-4 py-3 text-sm text-ink lg:block"
              >
                {toUserMessage(actionError)}
              </p>
            )}

            {justAdded && (
              <div
                role="status"
                className="mt-4 hidden flex-wrap items-center justify-between gap-3 border border-line bg-bone px-4 py-3 lg:flex"
              >
                <span className="text-sm text-ink">Added to your bag.</span>
                <Link
                  to="/account/bag"
                  className="inline-flex items-center gap-2 text-[13px] font-medium text-ink transition-opacity hover:opacity-70"
                >
                  View bag
                  <ArrowRight size={12} strokeWidth={1.5} />
                </Link>
              </div>
            )}

            <ul className="mt-8 flex flex-col gap-px border border-line bg-line">
              {ASSURANCES.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 bg-paper px-4 py-3.5">
                  <Icon size={15} strokeWidth={1.4} className="text-graphite" />
                  <span className="text-[12.5px] font-medium text-graphite">
                    {label}
                  </span>
                </li>
              ))}
            </ul>

            {selected && (
              <p className="mt-6 font-mono text-[11px] tracking-[0.1em] text-graphite uppercase">
                {selected.sku}
              </p>
            )}
          </div>
        </div>
      </div>

      {attributes.isLoading && (
        <section
          aria-label="Product attributes"
          role="status"
          aria-busy="true"
          className="container-editorial border-t border-line py-10 sm:py-14"
        >
          <p className="eyebrow text-graphite">Details &amp; care</p>
          <p className="mt-4 text-sm text-graphite">Loading product details…</p>
        </section>
      )}

      {attributes.error !== undefined && (
        <section
          aria-label="Product attributes"
          className="container-editorial border-t border-line py-10 sm:py-14"
        >
          <p className="eyebrow text-graphite">Details &amp; care</p>
          <p role="alert" className="mt-4 text-sm text-graphite">
            Product details could not be loaded. {toUserMessage(attributes.error)}
          </p>
          <button
            type="button"
            onClick={attributes.refetch}
            className="mt-3 text-[13px] font-medium text-ink underline underline-offset-4"
          >
            Try again
          </button>
        </section>
      )}

      {attributes.data !== undefined && attributes.data.length > 0 && (
        <section
          aria-label="Product attributes"
          className="container-editorial border-t border-line py-10 sm:py-14"
        >
          <Reveal>
            <h2 className="type-display text-3xl leading-tight sm:text-4xl">Details &amp; care</h2>
          </Reveal>
          <dl className="mt-6 grid max-w-3xl gap-0 border-y border-line sm:grid-cols-2 sm:gap-x-10">
            {attributes.data.map((attribute) => (
              <div
                key={`${attribute.attributeName}:${attribute.attributeValue}`}
                className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4 border-b border-line py-3 last:border-b-0 sm:even:border-b-0"
              >
                <dt className="text-[13px] font-medium text-graphite">
                  {attribute.attributeName}
                </dt>
                <dd className="break-words text-[13px] text-ink">{attribute.attributeValue}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {related.data !== undefined && related.data.length > 0 && (
        <section className="container-editorial border-t border-line py-16 sm:py-24">
          <Reveal>
            <div className="flex items-center justify-between gap-6">
              <h2 className="type-display text-[10vw] leading-none sm:text-[5vw]">Pairs with</h2>
              <Link
                to="/shop"
                className="link-wipe text-[13px] font-medium text-graphite transition-colors hover:text-ink"
              >
                All pieces
              </Link>
            </div>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {related.data.map((piece, index) => (
              <ProductCard key={piece.id} piece={piece} index={index} />
            ))}
          </div>
        </section>
      )}

      <MobileBuyBar
        productName={detail.name}
        buyable={buyable}
        pending={pending}
        justAdded={justAdded}
        quantity={quantity}
        ceiling={ceiling}
        error={actionError}
        onQuantityChange={setQuantity}
        onAdd={() => void handleAdd()}
      />
    </>
  )
}

const QuantityControl = ({
  quantity,
  ceiling,
  onChange,
  compact = false,
}: {
  quantity: number
  ceiling: number
  onChange: (next: number) => void
  compact?: boolean
}) => (
  <div className="flex shrink-0 items-center border border-line">
    <button
      type="button"
      onClick={() => onChange(Math.max(1, quantity - 1))}
      disabled={quantity <= 1}
      aria-label="Decrease quantity"
      className={`grid place-items-center text-lg transition-colors duration-300 ease-editorial hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:text-ash ${
        compact ? 'size-11' : 'size-12'
      }`}
    >
      −
    </button>
    <span className={`text-center font-mono text-xs tabular-nums ${compact ? 'w-8' : 'w-9'}`}>
      {quantity}
    </span>
    <button
      type="button"
      onClick={() => onChange(Math.min(ceiling, quantity + 1))}
      disabled={quantity >= ceiling}
      aria-label="Increase quantity"
      className={`grid place-items-center text-lg transition-colors duration-300 ease-editorial hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:text-ash ${
        compact ? 'size-11' : 'size-12'
      }`}
    >
      +
    </button>
  </div>
)

const MobileBuyBar = ({
  productName,
  buyable,
  pending,
  justAdded,
  quantity,
  ceiling,
  error,
  onQuantityChange,
  onAdd,
}: {
  productName: string
  buyable: boolean
  pending: boolean
  justAdded: boolean
  quantity: number
  ceiling: number
  error: unknown
  onQuantityChange: (next: number) => void
  onAdd: () => void
}) => (
  <div className="sticky bottom-24 z-40 border-t border-line bg-paper/95 backdrop-blur-md lg:hidden">
    {error !== undefined && (
      <p
        role="alert"
        className="border-b border-signal/30 bg-signal-soft px-5 py-2 text-[12px] text-ink"
      >
        {toUserMessage(error)}
      </p>
    )}
    <div
      className="container-editorial flex items-center gap-3 pt-2.5"
      style={{ paddingBottom: 'calc(0.625rem + env(safe-area-inset-bottom))' }}
    >
      <QuantityControl quantity={quantity} ceiling={ceiling} onChange={onQuantityChange} compact />
      <button
        type="button"
        onClick={onAdd}
        disabled={!buyable || pending}
        aria-busy={pending}
        aria-label={stickyAddLabel({ buyable, pending, justAdded, productName })}
        className="flex h-11 flex-1 items-center justify-center gap-2 bg-ink text-[12px] font-semibold tracking-[0.06em] text-paper uppercase transition-colors duration-300 ease-editorial hover:bg-ink-soft disabled:pointer-events-none disabled:opacity-40"
      >
        {addLabel({ buyable, pending, justAdded })}
        <ArrowRight size={13} strokeWidth={1.5} aria-hidden />
      </button>
      {justAdded && (
        <span role="status" className="sr-only">
          {productName} added to your bag.
        </span>
      )}
    </div>
  </div>
)

const stickyAddLabel = ({
  buyable,
  pending,
  justAdded,
  productName,
}: {
  buyable: boolean
  pending: boolean
  justAdded: boolean
  productName: string
}): string => `${addLabel({ buyable, pending, justAdded })} — ${productName}`

/* ──────────────────────────────── GALLERY ──────────────────────────────── */

const Gallery = ({ detail }: { detail: CatalogueDetail }) => {
  const [active, setActive] = useState(0)
  const [shownId, setShownId] = useState(detail.id)
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  if (shownId !== detail.id) {
    setShownId(detail.id)
    setActive(0)
  }

  const images = detail.images
  const index = Math.min(active, Math.max(0, images.length - 1))

  const step = (direction: 1 | -1) =>
    images.length > 0 && setActive((index + direction + images.length) % images.length)

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (images.length < 2) return
    const touch = event.touches[0]
    touchStart.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current
    touchStart.current = null
    if (!start || images.length < 2) return

    const touch = event.changedTouches[0]
    const deltaX = touch.clientX - start.x
    const deltaY = touch.clientY - start.y
    if (Math.abs(deltaX) < 44 || Math.abs(deltaX) <= Math.abs(deltaY)) return

    step(deltaX < 0 ? 1 : -1)
  }

  return (
    <div className="lg:col-span-7 flex flex-col items-center justify-start gap-4">
      
      {/* 
        THE MAIN IMAGE
        No background, max-height 70vh so it fits the screen, and object-contain to show the whole image.
      */}
      <div
        className="relative w-full max-h-[70vh] flex items-center justify-center overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${detail.id}-${index}`}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="w-full h-full flex items-center justify-center"
          >
            <Plate
              src={images[index]}
              alt={`${detail.name} — view ${index + 1}`}
              fit="contain"
              priority
              className="max-h-[70vh] w-auto max-w-full object-contain"
            />
          </motion.div>
        </AnimatePresence>

        {/* Minimal Floating Arrows */}
        {images.length > 1 && (
          <div className="absolute bottom-4 right-4 z-10 flex gap-2">
            <GalleryArrow direction={-1} onClick={() => step(-1)} />
            <GalleryArrow direction={1} onClick={() => step(1)} />
          </div>
        )}
      </div>

      {/* THUMBNAILS */}
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar w-full justify-start">
          {images.map((source, position) => (
            <button
              key={`${source}-${position}`}
              type="button"
              onClick={() => setActive(position)}
              className={`relative w-[60px] h-[75px] shrink-0 overflow-hidden transition-all duration-300 ${
                position === index 
                  ? 'ring-2 ring-ink ring-offset-2 opacity-100' 
                  : 'opacity-50 hover:opacity-100'
              }`}
            >
              <SmartImage
                src={source}
                alt=""
                shimmer={false}
                fit="cover"
                className="h-full w-full object-cover object-center"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const GalleryArrow = ({ direction, onClick }: { direction: 1 | -1; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={direction === 1 ? 'Next image' : 'Previous image'}
    className="grid size-9 place-items-center rounded-full bg-white text-ink shadow-md border border-line transition-all duration-300 hover:scale-110 hover:bg-ink hover:text-white"
  >
    {direction === 1 ? (
      <ArrowRight size={16} strokeWidth={1.5} />
    ) : (
      <ArrowLeft size={16} strokeWidth={1.5} />
    )}
  </button>
)

/* ──────────────────────────────── options ──────────────────────────────── */

const AxisRow = ({
  axis,
  selected,
  onSelect,
  delay,
}: {
  axis: CatalogueAxis
  selected: string | undefined
  onSelect: (value: string) => void
  delay: number
}) => {
  const isSize = /size|fit/i.test(axis.name)

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.85, delay, ease: EASE }}
      className="mt-7 border-t border-line pt-7 first:border-t-0"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="eyebrow text-graphite">{axis.name}</span>
        {isSize ? (
          <span className="text-[12px] font-medium text-graphite">True to size</span>
        ) : (
          <span className="text-[12px] font-medium text-ink">{selected}</span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {axis.values.map((entry) =>
          entry.hex ? (
            <Swatch
              key={entry.value}
              entry={entry}
              hex={entry.hex}
              isSelected={selected === entry.value}
              onSelect={onSelect}
            />
          ) : (
            <Chip
              key={entry.value}
              entry={entry}
              isSelected={selected === entry.value}
              onSelect={onSelect}
            />
          ),
        )}
      </div>
    </motion.div>
  )
}

const Chip = ({
  entry,
  isSelected,
  onSelect,
}: {
  entry: CatalogueAxisValue
  isSelected: boolean
  onSelect: (value: string) => void
}) => (
  <button
    type="button"
    onClick={() => onSelect(entry.value)}
    disabled={!entry.isAvailable}
    aria-pressed={isSelected}
    title={entry.isAvailable ? undefined : 'Sold out'}
    className={`h-11 min-w-13 border px-4 text-[13px] font-medium tracking-[0.02em] transition-all duration-400 ease-editorial ${
      isSelected
        ? 'border-ink bg-ink text-paper'
        : 'border-line text-ink hover:border-ink disabled:pointer-events-none disabled:text-ash'
    }`}
  >
    {entry.value}
  </button>
)

const Swatch = ({
  entry,
  hex,
  isSelected,
  onSelect,
}: {
  entry: CatalogueAxisValue
  hex: string
  isSelected: boolean
  onSelect: (value: string) => void
}) => (
  <button
    type="button"
    onClick={() => onSelect(entry.value)}
    disabled={!entry.isAvailable}
    aria-label={entry.value}
    aria-pressed={isSelected}
    title={entry.isAvailable ? entry.value : `${entry.value} — sold out`}
    className={`grid size-9 place-items-center rounded-full border transition-all duration-400 ease-editorial disabled:pointer-events-none disabled:opacity-40 ${
      isSelected ? 'border-ink' : 'border-line hover:border-graphite'
    }`}
  >
    <span className="grid size-6 place-items-center rounded-full" style={{ backgroundColor: hex }}>
      {isSelected && (
        <Check size={12} strokeWidth={2} className={isLight(hex) ? 'text-ink' : 'text-paper'} />
      )}
    </span>
  </button>
)

/* ───────────────────────────────── copy ─────────────────────────────────── */

const isLight = (hex: string): boolean => {
  const value = hex.replace('#', '')
  const full =
    value.length === 3
      ? value
          .split('')
          .map((char) => char + char)
          .join('')
      : value

  const channels = [0, 2, 4].map((offset) => {
    const channel = Number.parseInt(full.slice(offset, offset + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2] > 0.45
}

const stockLabel = (stock: number | null): string => {
  if (stock === null) return 'Unavailable'
  if (stock === 0) return 'Sold out'
  if (stock <= 3) return `Only ${stock} left`
  return 'In stock'
}

const addLabel = ({
  buyable,
  pending,
  justAdded,
}: {
  buyable: boolean
  pending: boolean
  justAdded: boolean
}): string => {
  if (pending) return 'Adding to bag'
  if (justAdded) return 'Added to bag'
  return buyable ? 'Add to bag' : 'Unavailable'
}