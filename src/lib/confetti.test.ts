import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import confetti from 'canvas-confetti'
import { burst } from './confetti'

vi.mock('canvas-confetti', () => ({ default: vi.fn() }))

const fired = vi.mocked(confetti)

function stubReducedMotion(matches: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

beforeEach(() => {
  fired.mockClear()
  stubReducedMotion(false)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('burst', () => {
  it('короткий всплеск — один залп', () => {
    burst('small')
    expect(fired).toHaveBeenCalledTimes(1)
  })

  it('главный залп — больше одного', () => {
    burst('grand')
    expect(fired.mock.calls.length).toBeGreaterThan(1)
  })

  it('при просьбе меньше движения даже главный залп остаётся одним', () => {
    stubReducedMotion(true)
    burst('grand')
    expect(fired).toHaveBeenCalledTimes(1)
  })

  it('при просьбе меньше движения салют не пропадает совсем', () => {
    stubReducedMotion(true)
    burst('small')
    expect(fired).toHaveBeenCalledTimes(1)
  })
})
