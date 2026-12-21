import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'

export interface DragScrollProps {
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void
  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void
  onClickCapture: (event: ReactMouseEvent<HTMLDivElement>) => void
}

export interface DragScroll {
  ref: (node: HTMLDivElement | null) => void
  props: DragScrollProps
  /** True once the pointer has travelled far enough to count as a drag. */
  isDragging: () => boolean
  /** Nudge the rail by roughly one screenful, for the arrow controls. */
  scrollByPage: (direction: 1 | -1) => void
}

/** Scrolls to whichever child card sits closest to the current position. */
const settleOnNearestCard = (el: HTMLDivElement) => {
  const cards = Array.from(el.children) as HTMLElement[]
  if (!cards.length) return

  const target = cards.reduce((best, card) => {
    const distance = Math.abs(card.offsetLeft - el.scrollLeft)
    return distance < best.distance ? { distance, left: card.offsetLeft } : best
  }, { distance: Number.POSITIVE_INFINITY, left: el.scrollLeft })

  if (Math.abs(target.left - el.scrollLeft) < 1) return
  if (typeof el.scrollTo === 'function') {
    el.scrollTo({ left: target.left, behavior: 'smooth' })
  } else {
    el.scrollLeft = target.left
  }
}
export const useDragScroll = (): DragScroll => {
  const nodeRef = useRef<HTMLDivElement | null>(null)
  const state = useRef({ active: false, captured: false, startX: 0, startScroll: 0, moved: 0 })

  const isDragging = () => state.current.moved > 4

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = nodeRef.current
    // Desktop mouse drag only. Touch uses native horizontal scrolling (touch-pan-x).
    if (event.pointerType !== 'mouse' || event.button !== 0 || !el) {
      // Reset any stale drag flag so unrelated clicks are never swallowed.
      state.current.moved = 0
      state.current.active = false
      state.current.captured = false
      return
    }
    // Record start position only; do NOT capture/set drag styles yet so a normal
    // click (no real drag) keeps native anchor/React Router navigation intact.
    state.current = { active: true, captured: false, startX: event.clientX, startScroll: el.scrollLeft, moved: 0 }
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = nodeRef.current
    if (!el || !state.current.active) return

    const delta = event.clientX - state.current.startX
    state.current.moved = Math.max(state.current.moved, Math.abs(delta))
    if (state.current.moved > 4) {
      // Engage drag mode only after a genuine drag threshold is crossed.
      if (!state.current.captured) {
        el.setPointerCapture?.(event.pointerId)
        el.dataset.dragging = 'true'
        el.style.scrollSnapType = 'none'
        state.current.captured = true
      }
      el.scrollLeft = state.current.startScroll - delta
      event.preventDefault()
    }
  }

  const endDrag = (event?: ReactPointerEvent<HTMLDivElement>) => {
    const el = nodeRef.current
    if (!el || !state.current.active) return

    const wasDrag = state.current.moved > 4
    state.current.active = false
    if (state.current.captured) {
      delete el.dataset.dragging
      el.style.scrollSnapType = ''
      if (event) {
        try { el.releasePointerCapture?.(event.pointerId) } catch { /* noop */ }
      }
      state.current.captured = false
    }
    if (wasDrag) settleOnNearestCard(el)
    // Keep `moved` until click-capture consumes it (the click after a drag).
    if (!wasDrag) state.current.moved = 0
  }

  /** Swallow the click that ends a genuine drag so it never opens a link. */
  const onClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (state.current.moved > 4) {
      event.preventDefault()
      event.stopPropagation()
      state.current.moved = 0
    }
  }

  const scrollByPage = (direction: 1 | -1) => {
    const el = nodeRef.current
    if (!el) return
    el.scrollBy({ left: direction * Math.round(el.clientWidth * 0.8), behavior: 'smooth' })
  }

  // Desktop: convert vertical wheel/trackpad delta into horizontal scroll so the
  // carousel moves naturally with a mouse wheel, without causing page-layout overflow.
  useEffect(() => {
    const el = nodeRef.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      const maxScroll = el.scrollWidth - el.clientWidth
      if (maxScroll <= 0) return
      const atStart = el.scrollLeft <= 0
      const atEnd = el.scrollLeft >= maxScroll - 1
      if ((event.deltaY < 0 && atStart) || (event.deltaY > 0 && atEnd)) return
      event.preventDefault()
      el.scrollLeft += event.deltaY
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  })

  const ref = useCallback((node: HTMLDivElement | null) => {
    nodeRef.current = node
  }, [])

  return {
    ref,
    isDragging,
    scrollByPage,
    props: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onClickCapture,
    },
  }
}
