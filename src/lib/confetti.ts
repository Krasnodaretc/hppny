import confetti from 'canvas-confetti'
import { prefersReducedMotion } from './reduced-motion'

export type BurstKind = 'small' | 'grand'

const GOLD = ['#ffd77a', '#ffb02e', '#fff3d1', '#e8503a', '#2ec4a6']

/** Короткий всплеск — награда за верный ответ. */
function small() {
  confetti({
    particleCount: 70,
    spread: 70,
    startVelocity: 35,
    origin: { y: 0.7 },
    colors: GOLD,
  })
}

/** Главный залп — из обоих нижних углов навстречу друг другу. */
function grand() {
  confetti({
    particleCount: 120,
    angle: 60,
    spread: 70,
    origin: { x: 0, y: 0.9 },
    colors: GOLD,
  })
  confetti({
    particleCount: 120,
    angle: 120,
    spread: 70,
    origin: { x: 1, y: 0.9 },
    colors: GOLD,
  })
  confetti({
    particleCount: 90,
    spread: 120,
    startVelocity: 45,
    origin: { y: 0.6 },
    colors: GOLD,
  })
}

export function burst(kind: BurstKind): void {
  if (prefersReducedMotion()) {
    // Не тишина: один сдержанный всплеск вместо серии.
    confetti({
      particleCount: 30,
      spread: 50,
      startVelocity: 20,
      ticks: 60,
      origin: { y: 0.7 },
      colors: GOLD,
    })
    return
  }

  if (kind === 'small') {
    small()
    return
  }
  grand()
}
