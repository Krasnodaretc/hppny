import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prefersReducedMotion } from '../lib/reduced-motion'
import { STRAWBERRY, Weather } from './Weather'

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
    fillText: vi.fn(),
    drawImage: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: '',
    globalAlpha: 1,
    font: '',
    textAlign: '',
    textBaseline: '',
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  )
  return context
}

/** Прокручивает ровно один кадр, забрав обработчик у requestAnimationFrame. */
function runOneFrame() {
  const raf = vi.spyOn(window, 'requestAnimationFrame')
  const { unmount } = render(<Weather />)
  const frame = raf.mock.calls[0]?.[0]
  if (frame === undefined) throw new Error('цикл анимации не запустился')
  frame(performance.now() + 16)
  return { unmount }
}

beforeEach(() => {
  reduced.mockReturnValue(false)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Weather', () => {
  it('рисует canvas, скрытый от скринридеров', () => {
    stubCanvasContext()
    render(<Weather />)
    const canvas = screen.getByTestId('weather')
    expect(canvas.tagName).toBe('CANVAS')
    expect(canvas).toHaveAttribute('aria-hidden', 'true')
  })

  it('запускает цикл анимации', () => {
    stubCanvasContext()
    const raf = vi.spyOn(window, 'requestAnimationFrame')
    render(<Weather />)
    expect(raf).toHaveBeenCalled()
  })

  it('при просьбе меньше движения цикл не запускает', () => {
    stubCanvasContext()
    reduced.mockReturnValue(true)
    const raf = vi.spyOn(window, 'requestAnimationFrame')
    render(<Weather />)
    expect(raf).not.toHaveBeenCalled()
  })

  it('при размонтировании останавливает цикл и снимает слушатели', () => {
    stubCanvasContext()
    const cancel = vi.spyOn(window, 'cancelAnimationFrame')
    const offWindow = vi.spyOn(window, 'removeEventListener')
    const offDocument = vi.spyOn(document, 'removeEventListener')

    const { unmount } = render(<Weather />)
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
    expect(() => render(<Weather />)).not.toThrow()
  })

  it('без контекста цикл не запускается', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const raf = vi.spyOn(window, 'requestAnimationFrame')
    render(<Weather />)
    expect(raf).not.toHaveBeenCalled()
  })

  it('сыплет мелкий снег точками', () => {
    const context = stubCanvasContext()
    runOneFrame()
    expect(context.arc).toHaveBeenCalled()
  })

  it('сыплет и крупные снежинки-кристаллы', () => {
    // Кристаллы рисуются заранее подготовленной картинкой, а не точкой:
    // шесть лучей с веточками на каждый кадр каждой снежинки — слишком дорого.
    const context = stubCanvasContext()
    runOneFrame()
    expect(context.drawImage).toHaveBeenCalled()
  })

  it('сыплет и клубнику тоже', () => {
    const context = stubCanvasContext()
    runOneFrame()
    const drawn = context.fillText.mock.calls.map((call) => call[0])
    expect(drawn).toContain(STRAWBERRY)
  })

  it('клубники заметно меньше, чем снега', () => {
    // Клубника — сюрприз, а не град. Если её станет столько же, сколько
    // снежинок, шутка превратится в мусор на экране.
    const context = stubCanvasContext()
    runOneFrame()
    const berries = context.fillText.mock.calls.length
    const snow = context.arc.mock.calls.length + context.drawImage.mock.calls.length
    expect(berries).toBeGreaterThan(0)
    expect(berries * 3).toBeLessThan(snow)
  })

  it('поворачивает клубнику, не трогая общие настройки контекста', () => {
    const context = stubCanvasContext()
    runOneFrame()
    expect(context.save.mock.calls.length).toBe(context.restore.mock.calls.length)
    expect(context.rotate).toHaveBeenCalled()
  })
})
