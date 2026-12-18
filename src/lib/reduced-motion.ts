/**
 * Просит ли система убавить движение. Анимации от этого смягчаются,
 * но не исчезают: экраны обязаны сменяться в любом случае.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
