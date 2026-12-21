import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDragScroll } from './useDragScroll'

afterEach(cleanup)

describe('useDragScroll', () => {
  it('does not swallow a normal click (no drag)', () => {
    const onClick = vi.fn()
    function T() {
      const drag = useDragScroll()
      return (
        <div ref={drag.ref} {...drag.props} data-testid="track">
          <button type="button" data-testid="btn" onClick={onClick}>go</button>
        </div>
      )
    }
    render(<T />)
    const track = screen.getByTestId('track')
    const btn = screen.getByTestId('btn')

    fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, clientX: 100, pointerId: 1 })
    fireEvent.pointerMove(track, { pointerType: 'mouse', clientX: 101, pointerId: 1 }) // below threshold
    fireEvent.pointerUp(track, { pointerType: 'mouse', clientX: 101, pointerId: 1 })
    fireEvent.click(btn)

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('swallows click after a genuine mouse drag', () => {
    const onClick = vi.fn()
    function T() {
      const drag = useDragScroll()
      return (
        <div ref={drag.ref} {...drag.props} data-testid="track">
          <button type="button" data-testid="btn" onClick={onClick}>go</button>
        </div>
      )
    }
    render(<T />)
    const track = screen.getByTestId('track')
    const btn = screen.getByTestId('btn')

    fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, clientX: 100, pointerId: 1 })
    fireEvent.pointerMove(track, { pointerType: 'mouse', clientX: 140, pointerId: 1 }) // > 4px threshold
    fireEvent.pointerUp(track, { pointerType: 'mouse', clientX: 140, pointerId: 1 })
    fireEvent.click(btn)

    expect(onClick).not.toHaveBeenCalled()
  })

  it('ignores touch pointer down (native swipe remains in control)', () => {
    const onClick = vi.fn()
    function T() {
      const drag = useDragScroll()
      return (
        <div ref={drag.ref} {...drag.props} data-testid="track">
          <button type="button" data-testid="btn" onClick={onClick}>go</button>
        </div>
      )
    }
    render(<T />)
    const track = screen.getByTestId('track')
    const btn = screen.getByTestId('btn')

    fireEvent.pointerDown(track, { pointerType: 'touch', button: 0, clientX: 100, pointerId: 1 })
    fireEvent.pointerMove(track, { pointerType: 'touch', clientX: 150, pointerId: 1 })
    fireEvent.pointerUp(track, { pointerType: 'touch', clientX: 150, pointerId: 1 })
    fireEvent.click(btn)

    // touch is not handled as mouse drag; click should not be swallowed
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
