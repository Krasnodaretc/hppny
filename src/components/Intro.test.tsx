import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prefersReducedMotion } from '../lib/reduced-motion'
import { INTRO_MS, Intro } from './Intro'

vi.mock('../lib/reduced-motion', () => ({ prefersReducedMotion: vi.fn() }))

const reduced = vi.mocked(prefersReducedMotion)

beforeEach(() => {
  vi.useFakeTimers()
  reduced.mockReturnValue(false)
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Intro', () => {
  it('закрывает экран на старте', () => {
    render(<Intro />)
    expect(screen.getByTestId('intro')).toBeInTheDocument()
  })

  it('скрыто от скринридеров', () => {
    render(<Intro />)
    expect(screen.getByTestId('intro')).toHaveAttribute('aria-hidden', 'true')
  })

  it('уходит само и больше не мешает', () => {
    render(<Intro />)
    act(() => {
      vi.advanceTimersByTime(INTRO_MS + 50)
    })
    expect(screen.queryByTestId('intro')).not.toBeInTheDocument()
  })

  it('при просьбе меньше движения не показывается вовсе', () => {
    reduced.mockReturnValue(true)
    render(<Intro />)
    expect(screen.queryByTestId('intro')).not.toBeInTheDocument()
  })

  it('снимает таймер при размонтировании', () => {
    const clear = vi.spyOn(globalThis, 'clearTimeout')
    const { unmount } = render(<Intro />)
    unmount()
    expect(clear).toHaveBeenCalled()
  })
})
