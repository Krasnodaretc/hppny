import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prefersReducedMotion } from './reduced-motion'
import { clampAxis, easeTowards, startParallax, tiltToAxis } from './parallax'

vi.mock('./reduced-motion', () => ({ prefersReducedMotion: vi.fn() }))

const reduced = vi.mocked(prefersReducedMotion)

beforeEach(() => {
  reduced.mockReturnValue(false)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('clampAxis', () => {
  it('оставляет значения внутри диапазона как есть', () => {
    expect(clampAxis(0.3)).toBeCloseTo(0.3)
  })

  it('обрезает всё, что вышло за единицу', () => {
    expect(clampAxis(4)).toBe(1)
    expect(clampAxis(-7)).toBe(-1)
  })

  it('переживает мусор вместо числа', () => {
    expect(clampAxis(Number.NaN)).toBe(0)
  })
})

describe('easeTowards', () => {
  it('двигает текущее значение в сторону цели', () => {
    const next = easeTowards(0, 1, 0.2)
    expect(next).toBeGreaterThan(0)
    expect(next).toBeLessThan(1)
  })

  it('не перелетает через цель', () => {
    expect(easeTowards(0.9, 1, 1)).toBeCloseTo(1)
  })

  it('стоит на месте, когда уже в цели', () => {
    expect(easeTowards(0.5, 0.5, 0.3)).toBeCloseTo(0.5)
  })
})

describe('tiltToAxis', () => {
  it('ровно держащийся телефон даёт ноль', () => {
    expect(tiltToAxis(0, 30)).toBeCloseTo(0)
  })

  it('наклон вправо уводит ось вправо', () => {
    expect(tiltToAxis(20, 30)).toBeGreaterThan(0)
  })

  it('сильный наклон упирается в единицу, а не растёт дальше', () => {
    expect(tiltToAxis(90, 30)).toBe(1)
  })

  it('пустое показание наклона считается нулём', () => {
    expect(tiltToAxis(null, 30)).toBe(0)
  })
})

describe('startParallax', () => {
  it('ставит переменные глубины на элемент', () => {
    const raf = vi.spyOn(window, 'requestAnimationFrame')
    const root = document.createElement('div')
    const parallax = startParallax(root)

    const frame = raf.mock.calls[0]?.[0]
    if (frame === undefined) throw new Error('цикл не запустился')
    frame(performance.now())

    expect(root.style.getPropertyValue('--px')).not.toBe('')
    expect(root.style.getPropertyValue('--py')).not.toBe('')
    parallax.stop()
  })

  it('при просьбе меньше движения цикл не запускает', () => {
    reduced.mockReturnValue(true)
    const raf = vi.spyOn(window, 'requestAnimationFrame')
    const parallax = startParallax(document.createElement('div'))
    expect(raf).not.toHaveBeenCalled()
    parallax.stop()
  })

  it('при просьбе меньше движения всё равно обнуляет переменные', () => {
    reduced.mockReturnValue(true)
    const root = document.createElement('div')
    const parallax = startParallax(root)
    expect(Number(root.style.getPropertyValue('--px'))).toBe(0)
    expect(Number(root.style.getPropertyValue('--py'))).toBe(0)
    parallax.stop()
  })

  it('stop снимает слушатели и останавливает цикл', () => {
    const cancel = vi.spyOn(window, 'cancelAnimationFrame')
    const off = vi.spyOn(window, 'removeEventListener')
    const parallax = startParallax(document.createElement('div'))
    parallax.stop()
    expect(cancel).toHaveBeenCalled()
    expect(off).toHaveBeenCalledWith('pointermove', expect.any(Function))
  })

  it('двойной stop не падает', () => {
    const parallax = startParallax(document.createElement('div'))
    parallax.stop()
    expect(() => parallax.stop()).not.toThrow()
  })
})

describe('requestTilt', () => {
  it('без поддержки наклона честно отвечает «нет»', async () => {
    vi.stubGlobal('DeviceOrientationEvent', undefined)
    const parallax = startParallax(document.createElement('div'))
    await expect(parallax.requestTilt()).resolves.toBe(false)
    parallax.stop()
  })

  it('там, где разрешение не спрашивают, сразу подписывается', async () => {
    vi.stubGlobal('DeviceOrientationEvent', function () {} as unknown)
    const on = vi.spyOn(window, 'addEventListener')
    const parallax = startParallax(document.createElement('div'))
    await expect(parallax.requestTilt()).resolves.toBe(true)
    expect(on).toHaveBeenCalledWith(
      'deviceorientation',
      expect.any(Function),
      { passive: true },
    )
    parallax.stop()
  })

  it('на отказ пользователя отвечает «нет» и не подписывается', async () => {
    const requestPermission = vi.fn().mockResolvedValue('denied')
    vi.stubGlobal('DeviceOrientationEvent', { requestPermission })
    const parallax = startParallax(document.createElement('div'))
    await expect(parallax.requestTilt()).resolves.toBe(false)
    parallax.stop()
  })

  it('переживает исключение из запроса разрешения', async () => {
    const requestPermission = vi.fn().mockRejectedValue(new Error('нельзя'))
    vi.stubGlobal('DeviceOrientationEvent', { requestPermission })
    const parallax = startParallax(document.createElement('div'))
    await expect(parallax.requestTilt()).resolves.toBe(false)
    parallax.stop()
  })
})
