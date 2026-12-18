import { prefersReducedMotion } from './reduced-motion'

const FRAMES: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-10px)' },
  { transform: 'translateX(9px)' },
  { transform: 'translateX(-6px)' },
  { transform: 'translateX(4px)' },
  { transform: 'translateX(0)' },
]

/**
 * Коротко дёргает карточку на неверный ответ. Web Animations API, а не CSS:
 * анимацию нужно перезапускать на каждую попытку, а CSS-класс для этого
 * пришлось бы снимать и вешать обратно.
 */
export function shake(element: HTMLElement | null): void {
  if (element === null) return
  if (prefersReducedMotion()) return
  if (typeof element.animate !== 'function') return
  element.animate(FRAMES, { duration: 420, easing: 'ease-in-out' })
}
