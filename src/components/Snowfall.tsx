import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../lib/reduced-motion'

type Flake = {
  x: number
  y: number
  radius: number
  speed: number
  drift: number
  phase: number
  alpha: number
}

/** Снежинок — по площади экрана, но в разумных пределах. */
const MIN_FLAKES = 40
const MAX_FLAKES = 180
const AREA_PER_FLAKE = 12_000

function flakeCount(width: number, height: number): number {
  const wanted = Math.round((width * height) / AREA_PER_FLAKE)
  return Math.min(Math.max(wanted, MIN_FLAKES), MAX_FLAKES)
}

function makeFlake(width: number, height: number): Flake {
  const radius = 0.8 + Math.random() * 2.2
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    radius,
    // Крупные падают быстрее — так появляется ощущение глубины.
    speed: 8 + radius * 14,
    drift: 6 + Math.random() * 18,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.35 + Math.random() * 0.5,
  }
}

export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    // Система просит меньше движения — снег просто не идёт.
    if (prefersReducedMotion()) return

    const canvas = canvasRef.current
    if (canvas === null) return
    const context = canvas.getContext('2d')
    if (context === null) return

    let width = 0
    let height = 0
    let flakes: Flake[] = []
    let frame: number | null = null
    let previous = performance.now()

    function resize() {
      if (canvas === null || context === null) return
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)

      const wanted = flakeCount(width, height)
      if (flakes.length > wanted) {
        flakes = flakes.slice(0, wanted)
        return
      }
      while (flakes.length < wanted) flakes.push(makeFlake(width, height))
    }

    function draw(now: number) {
      if (context === null) return
      // Время между кадрами, но не больше 50 мс: после возврата во вкладку
      // снег не должен прыгать через полэкрана.
      const delta = Math.min((now - previous) / 1000, 0.05)
      previous = now

      context.clearRect(0, 0, width, height)
      for (const flake of flakes) {
        flake.y += flake.speed * delta
        flake.phase += delta
        const x = flake.x + Math.sin(flake.phase) * flake.drift

        if (flake.y - flake.radius > height) {
          flake.y = -flake.radius
          flake.x = Math.random() * width
        }

        context.globalAlpha = flake.alpha
        context.fillStyle = '#ffffff'
        context.beginPath()
        context.arc(x, flake.y, flake.radius, 0, Math.PI * 2)
        context.fill()
      }
      context.globalAlpha = 1

      frame = window.requestAnimationFrame(draw)
    }

    function start() {
      if (frame !== null) return
      previous = performance.now()
      frame = window.requestAnimationFrame(draw)
    }

    function stop() {
      if (frame === null) return
      window.cancelAnimationFrame(frame)
      frame = null
    }

    function handleVisibility() {
      // Невидимая вкладка не должна крутить цикл и греть батарею.
      if (document.hidden) stop()
      else start()
    }

    resize()
    start()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      stop()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="snowfall"
      data-testid="snowfall"
      aria-hidden="true"
    />
  )
}
