import { describe, expect, it } from 'vitest'
import { pickDifferent } from './pick'

describe('pickDifferent', () => {
  it('на пустом пуле ничего не возвращает', () => {
    expect(pickDifferent([], null)).toBeNull()
  })

  it('возвращает единственный элемент, даже если он уже был показан', () => {
    expect(pickDifferent(['одна'], 'одна')).toBe('одна')
  })

  it('никогда не повторяет предыдущий, когда есть из чего выбрать', () => {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      expect(pickDifferent(['раз', 'два'], 'раз')).toBe('два')
    }
  })

  it('выбирает из всего пула, когда предыдущего не было', () => {
    const pool = ['раз', 'два', 'три']
    const seen = new Set<string>()
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const picked = pickDifferent(pool, null)
      expect(pool).toContain(picked)
      if (picked !== null) seen.add(picked)
    }
    expect(seen.size).toBe(pool.length)
  })
})
