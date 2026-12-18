import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  PROGRESS_KEY,
  clearProgress,
  readProgress,
  useProgress,
  writeProgress,
} from './progress'

const QUESTION_COUNT = 6

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('readProgress', () => {
  it('на пустом хранилище даёт начальное состояние', () => {
    expect(readProgress(QUESTION_COUNT)).toEqual({
      unlocked: false,
      questionIndex: 0,
    })
  })

  it('читает ранее записанное значение', () => {
    writeProgress({ unlocked: true, questionIndex: 3 })
    expect(readProgress(QUESTION_COUNT)).toEqual({
      unlocked: true,
      questionIndex: 3,
    })
  })

  it('чинит индекс больше числа вопросов, возвращая финал', () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ unlocked: true, questionIndex: 99 }),
    )
    expect(readProgress(QUESTION_COUNT)).toEqual({
      unlocked: true,
      questionIndex: QUESTION_COUNT,
    })
  })

  it('чинит отрицательный индекс, возвращая начало', () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ unlocked: true, questionIndex: -3 }),
    )
    expect(readProgress(QUESTION_COUNT).questionIndex).toBe(0)
  })

  it('переживает мусор в хранилище', () => {
    localStorage.setItem(PROGRESS_KEY, 'не json')
    expect(readProgress(QUESTION_COUNT)).toEqual({
      unlocked: false,
      questionIndex: 0,
    })
  })

  it('переживает запись с чужими типами полей', () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ unlocked: 'да', questionIndex: 'три' }),
    )
    expect(readProgress(QUESTION_COUNT)).toEqual({
      unlocked: false,
      questionIndex: 0,
    })
  })

  it('переживает недоступный localStorage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('доступ запрещён')
    })
    expect(readProgress(QUESTION_COUNT)).toEqual({
      unlocked: false,
      questionIndex: 0,
    })
  })
})

describe('writeProgress и clearProgress', () => {
  it('не падают при недоступном localStorage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('доступ запрещён')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('доступ запрещён')
    })
    expect(() => writeProgress({ unlocked: true, questionIndex: 1 })).not.toThrow()
    expect(() => clearProgress()).not.toThrow()
  })
})

describe('useProgress', () => {
  it('начинается с начального состояния', () => {
    const { result } = renderHook(() => useProgress(QUESTION_COUNT))
    expect(result.current.progress).toEqual({ unlocked: false, questionIndex: 0 })
  })

  it('unlock открывает квест и сохраняет это', () => {
    const { result } = renderHook(() => useProgress(QUESTION_COUNT))
    act(() => result.current.unlock())
    expect(result.current.progress.unlocked).toBe(true)
    expect(readProgress(QUESTION_COUNT).unlocked).toBe(true)
  })

  it('advance двигает индекс и сохраняет это', () => {
    const { result } = renderHook(() => useProgress(QUESTION_COUNT))
    act(() => result.current.unlock())
    act(() => result.current.advance())
    expect(result.current.progress.questionIndex).toBe(1)
    expect(readProgress(QUESTION_COUNT).questionIndex).toBe(1)
  })

  it('advance не уходит дальше финала', () => {
    writeProgress({ unlocked: true, questionIndex: QUESTION_COUNT })
    const { result } = renderHook(() => useProgress(QUESTION_COUNT))
    act(() => result.current.advance())
    expect(result.current.progress.questionIndex).toBe(QUESTION_COUNT)
  })

  it('reset чистит хранилище и возвращает в начало', () => {
    writeProgress({ unlocked: true, questionIndex: 4 })
    const { result } = renderHook(() => useProgress(QUESTION_COUNT))
    act(() => result.current.reset())
    expect(result.current.progress).toEqual({ unlocked: false, questionIndex: 0 })
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull()
  })

  it('поднимает сохранённый прогресс при монтировании', () => {
    writeProgress({ unlocked: true, questionIndex: 2 })
    const { result } = renderHook(() => useProgress(QUESTION_COUNT))
    expect(result.current.progress).toEqual({ unlocked: true, questionIndex: 2 })
  })
})
