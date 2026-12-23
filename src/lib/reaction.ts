import { useCallback, useEffect, useRef, useState } from 'react'

export type Reaction = 'right' | 'wrong'

export type ReactionControls = {
  /** Что комната отыгрывает прямо сейчас, или null, если ничего. */
  reaction: Reaction | null
  fire: (next: Reaction) => void
}

/**
 * Короткая реакция комнаты на ответ: вспышка при попадании, встряска при
 * промахе. Сама себя гасит, чтобы анимация не висела на элементе вечно и
 * могла запуститься заново на следующий ответ.
 */
export function useReaction(duration: number): ReactionControls {
  const [reaction, setReaction] = useState<Reaction | null>(null)
  const timer = useRef<number | null>(null)

  const clear = useCallback(() => {
    if (timer.current === null) return
    clearTimeout(timer.current)
    timer.current = null
  }, [])

  useEffect(() => clear, [clear])

  const fire = useCallback(
    (next: Reaction) => {
      clear()
      // Сначала гасим: без этого повторная одинаковая реакция не
      // перезапустит CSS-анимацию — для браузера ничего не изменилось.
      setReaction(null)
      timer.current = window.setTimeout(() => {
        setReaction(next)
        timer.current = window.setTimeout(() => setReaction(null), duration)
      }, 0)
    },
    [clear, duration],
  )

  return { reaction, fire }
}
