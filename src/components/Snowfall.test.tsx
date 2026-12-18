import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prefersReducedMotion } from '../lib/reduced-motion'
import { Snowfall } from './Snowfall'

vi.mock('../lib/reduced-motion', () => ({ prefersReducedMotion: vi.fn() }))

const reduced = vi.mocked(prefersReducedMotion)

/**
 * jsdom не умеет рисовать: getContext('2d') отдаёт null. Подставляем
 * заглушку, чтобы проверять поведение цикла, а не возможности jsdom.
 */
function stubCanvasContext() {
  const context = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    fillStyle: '',
    globalAlpha: 1,
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  )
  return context
}

beforeEach(() => {
  reduced.mockReturnValue(false)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Snowfall', () => {
  it('рисует canvas, скрытый от скринридеров', () => {
    stubCanvasContext()
    render(<Snowfall />)
    const canvas = screen.getByTestId('snowfall')
    expect(canvas.tagName).toBe('CANVAS')
    expect(canvas).toHaveAttribute('aria-hidden', 'true')
  })

  it('запускает цикл анимации', () => {
    stubCanvasContext()
    const raf = vi.spyOn(window, 'requestAnimationFrame')
    render(<Snowfall />)
    expect(raf).toHaveBeenCalled()
  })

  it('при просьбе меньше движения цикл не запускает', () => {
    stubCanvasContext()
    reduced.mockReturnValue(true)
    const raf = vi.spyOn(window, 'requestAnimationFrame')
    render(<Snowfall />)
    expect(raf).not.toHaveBeenCalled()
  })

  it('при размонтировании останавливает цикл и снимает слушатели', () => {
    stubCanvasContext()
    const cancel = vi.spyOn(window, 'cancelAnimationFrame')
    const offWindow = vi.spyOn(window, 'removeEventListener')
    const offDocument = vi.spyOn(document, 'removeEventListener')

    const { unmount } = render(<Snowfall />)
    unmount()

    expect(cancel).toHaveBeenCalled()
    expect(offWindow).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(offDocument).toHaveBeenCalledWith(
      'visibilitychange',
      expect.any(Function),
    )
  })

  it('переживает отсутствие canvas-контекста', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(() => render(<Snowfall />)).not.toThrow()
  })

  it('без контекста цикл не запускается', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const raf = vi.spyOn(window, 'requestAnimationFrame')
    render(<Snowfall />)
    expect(raf).not.toHaveBeenCalled()
  })
})
