import { useCallback, useState } from 'react'

export const PROGRESS_KEY = 'hppny:progress'

export type Progress = {
  unlocked: boolean
  /** Сколько вопросов пройдено. Равен числу вопросов — значит финал. */
  questionIndex: number
}

export type ProgressControls = {
  progress: Progress
  unlock: () => void
  advance: () => void
  reset: () => void
}

const INITIAL: Progress = { unlocked: false, questionIndex: 0 }

function clamp(index: number, questionCount: number): number {
  if (!Number.isFinite(index)) return 0
  return Math.min(Math.max(Math.trunc(index), 0), questionCount)
}

/**
 * Читает прогресс, вытаскивая его в допустимые границы. Любая поломка —
 * недоступное хранилище, мусор, чужие типы полей — даёт начало квеста,
 * а не исключение: Вика не должна увидеть белый экран.
 */
export function readProgress(questionCount: number): Progress {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(PROGRESS_KEY)
  } catch {
    return INITIAL
  }
  if (raw === null) return INITIAL

  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return INITIAL
    const { unlocked, questionIndex } = parsed as Record<string, unknown>
    if (typeof unlocked !== 'boolean' || typeof questionIndex !== 'number') {
      return INITIAL
    }
    return { unlocked, questionIndex: clamp(questionIndex, questionCount) }
  } catch {
    return INITIAL
  }
}

export function writeProgress(progress: Progress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress))
  } catch {
    // Приватный режим Safari запрещает запись. Без сохранения квест
    // всё равно проходится, просто рефреш вернёт на начало.
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(PROGRESS_KEY)
  } catch {
    // См. writeProgress.
  }
}

export function useProgress(questionCount: number): ProgressControls {
  const [progress, setProgress] = useState<Progress>(() =>
    readProgress(questionCount),
  )

  const unlock = useCallback(() => {
    const next: Progress = { ...progress, unlocked: true }
    setProgress(next)
    writeProgress(next)
  }, [progress])

  const advance = useCallback(() => {
    const next: Progress = {
      ...progress,
      questionIndex: Math.min(progress.questionIndex + 1, questionCount),
    }
    setProgress(next)
    writeProgress(next)
  }, [progress, questionCount])

  const reset = useCallback(() => {
    setProgress(INITIAL)
    clearProgress()
  }, [])

  return { progress, unlock, advance, reset }
}
