import { prefersReducedMotion } from './reduced-motion'

/** Насколько сильно телефон надо наклонить, чтобы ось дошла до упора. */
const TILT_RANGE_DEGREES = 26
/** Доля пути к цели за кадр: больше — резче, меньше — тягучее. */
const EASING = 0.075
/** Ниже этого порога считаем, что приехали, и перестаём трогать стили. */
const SETTLED = 0.0005

export type ParallaxController = {
  /**
   * Просит у iOS доступ к наклону. Спрашивать можно только по жесту
   * пользователя, поэтому зовётся с первого нажатия «Войти».
   * Отвечает, удалось ли подписаться.
   */
  requestTilt: () => Promise<boolean>
  stop: () => void
}

type PermissionApi = {
  requestPermission?: () => Promise<string>
}

export function clampAxis(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(Math.max(value, -1), 1)
}

export function easeTowards(
  current: number,
  target: number,
  factor: number,
): number {
  return current + (target - current) * Math.min(Math.max(factor, 0), 1)
}

/** Градусы наклона → ось от -1 до 1. */
export function tiltToAxis(degrees: number | null, range: number): number {
  if (degrees === null || !Number.isFinite(degrees)) return 0
  return clampAxis(degrees / range)
}

/**
 * Держит две переменные глубины, --px и --py, на корневом элементе.
 * Слои сцены двигаются от них через transform, поэтому вся параллакс-механика
 * живёт в одном requestAnimationFrame, а не в слушателе на каждый слой.
 */
export function startParallax(root: HTMLElement): ParallaxController {
  let targetX = 0
  let targetY = 0
  let currentX = 0
  let currentY = 0
  let frame: number | null = null
  let tilting = false
  let stopped = false

  function write(x: number, y: number) {
    root.style.setProperty('--px', x.toFixed(4))
    root.style.setProperty('--py', y.toFixed(4))
  }

  // Движения нет — слои стоят ровно по центру, слушатели не нужны.
  if (prefersReducedMotion()) {
    write(0, 0)
    return {
      requestTilt: () => Promise.resolve(false),
      stop: () => {},
    }
  }

  write(0, 0)

  function handlePointer(event: PointerEvent) {
    if (tilting) return
    targetX = clampAxis((event.clientX / window.innerWidth) * 2 - 1)
    targetY = clampAxis((event.clientY / window.innerHeight) * 2 - 1)
  }

  function handleTouch(event: TouchEvent) {
    const touch = event.touches[0]
    if (touch === undefined) return
    targetX = clampAxis((touch.clientX / window.innerWidth) * 2 - 1)
    targetY = clampAxis((touch.clientY / window.innerHeight) * 2 - 1)
  }

  function handleTilt(event: DeviceOrientationEvent) {
    tilting = true
    // gamma — наклон вбок, beta — вперёд-назад. Вычитаем 45°, потому что
    // телефон в руках держат наклонённым к себе, а не плашмя.
    targetX = tiltToAxis(event.gamma, TILT_RANGE_DEGREES)
    targetY = tiltToAxis(
      event.beta === null ? null : event.beta - 45,
      TILT_RANGE_DEGREES,
    )
  }

  function tick() {
    currentX = easeTowards(currentX, targetX, EASING)
    currentY = easeTowards(currentY, targetY, EASING)

    // Пока не приехали — пишем. Приехали — стили не трогаем, но цикл
    // оставляем: он ждёт следующего движения и почти ничего не стоит.
    if (
      Math.abs(currentX - targetX) > SETTLED ||
      Math.abs(currentY - targetY) > SETTLED
    ) {
      write(currentX, currentY)
    }

    frame = window.requestAnimationFrame(tick)
  }

  window.addEventListener('pointermove', handlePointer, { passive: true })
  window.addEventListener('touchmove', handleTouch, { passive: true })
  frame = window.requestAnimationFrame(tick)

  async function requestTilt(): Promise<boolean> {
    const api = (
      globalThis as unknown as { DeviceOrientationEvent?: PermissionApi }
    ).DeviceOrientationEvent
    if (api === undefined || api === null) return false

    if (typeof api.requestPermission === 'function') {
      try {
        const answer = await api.requestPermission()
        if (answer !== 'granted') return false
      } catch {
        // Старый или необычный браузер — молча остаёмся на касаниях.
        return false
      }
    }

    if (stopped) return false
    window.addEventListener('deviceorientation', handleTilt, { passive: true })
    return true
  }

  function stop() {
    if (stopped) return
    stopped = true
    if (frame !== null) {
      window.cancelAnimationFrame(frame)
      frame = null
    }
    window.removeEventListener('pointermove', handlePointer)
    window.removeEventListener('touchmove', handleTouch)
    window.removeEventListener('deviceorientation', handleTilt)
  }

  return { requestTilt, stop }
}
