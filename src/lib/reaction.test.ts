import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useReaction } from './reaction'

const DURATION = 700

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
})

describe('useReaction', () => {
  it('начинается с тишины', () => {
    const { result } = renderHook(() => useReaction(DURATION))
    expect(result.current.reaction).toBeNull()
  })

  it('включает реакцию по команде', () => {
    const { result } = renderHook(() => useReaction(DURATION))
    act(() => result.current.fire('wrong'))
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current.reaction).toBe('wrong')
  })

  it('сначала гасит прошлую реакцию, чтобы такая же подряд проигралась заново', () => {
    // Без паузы в один тик браузер не увидит изменения атрибута и
    // CSS-анимация второй раз просто не запустится.
    const { result } = renderHook(() => useReaction(DURATION))
    act(() => result.current.fire('wrong'))
    act(() => {
      vi.advanceTimersByTime(1)
    })
    act(() => result.current.fire('wrong'))
    expect(result.current.reaction).toBeNull()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current.reaction).toBe('wrong')
  })

  it('сама стихает, когда время вышло', () => {
    const { result } = renderHook(() => useReaction(DURATION))
    act(() => result.current.fire('right'))
    act(() => {
      vi.advanceTimersByTime(DURATION + 10)
    })
    expect(result.current.reaction).toBeNull()
  })

  it('держится, пока время не вышло', () => {
    const { result } = renderHook(() => useReaction(DURATION))
    act(() => result.current.fire('right'))
    act(() => {
      vi.advanceTimersByTime(DURATION - 50)
    })
    expect(result.current.reaction).toBe('right')
  })

  it('повторная команда начинает отсчёт заново', () => {
    const { result } = renderHook(() => useReaction(DURATION))
    act(() => result.current.fire('wrong'))
    act(() => {
      vi.advanceTimersByTime(DURATION - 50)
    })
    act(() => result.current.fire('wrong'))
    act(() => {
      vi.advanceTimersByTime(DURATION - 50)
    })
    expect(result.current.reaction).toBe('wrong')
  })

  it('снимает таймер при размонтировании', () => {
    const clear = vi.spyOn(globalThis, 'clearTimeout')
    const { result, unmount } = renderHook(() => useReaction(DURATION))
    act(() => result.current.fire('right'))
    unmount()
    expect(clear).toHaveBeenCalled()
  })
})
