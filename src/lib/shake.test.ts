import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prefersReducedMotion } from './reduced-motion'
import { shake } from './shake'

vi.mock('./reduced-motion', () => ({ prefersReducedMotion: vi.fn() }))

const reduced = vi.mocked(prefersReducedMotion)

function elementWithAnimate() {
  const element = document.createElement('div')
  const animate = vi.fn()
  Object.defineProperty(element, 'animate', { value: animate, writable: true })
  return { element, animate }
}

beforeEach(() => {
  reduced.mockReturnValue(false)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('shake', () => {
  it('дёргает элемент', () => {
    const { element, animate } = elementWithAnimate()
    shake(element)
    expect(animate).toHaveBeenCalledTimes(1)
  })

  it('дёргает заново на каждый вызов', () => {
    const { element, animate } = elementWithAnimate()
    shake(element)
    shake(element)
    expect(animate).toHaveBeenCalledTimes(2)
  })

  it('при просьбе меньше движения не дёргает', () => {
    reduced.mockReturnValue(true)
    const { element, animate } = elementWithAnimate()
    shake(element)
    expect(animate).not.toHaveBeenCalled()
  })

  it('переживает отсутствие элемента', () => {
    expect(() => shake(null)).not.toThrow()
  })

  it('переживает браузер без Element.animate', () => {
    const element = document.createElement('div')
    Object.defineProperty(element, 'animate', { value: undefined, writable: true })
    expect(() => shake(element)).not.toThrow()
  })
})
