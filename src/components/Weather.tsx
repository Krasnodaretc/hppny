import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../lib/reduced-motion'
import type { ParticleKind } from '../lib/weather-mix'
import { kindFor } from '../lib/weather-mix'

type Particle = {
  kind: ParticleKind
  /** Для точки — радиус, для кристалла и клубники — сторона в пикселях. */
  size: number
  x: number
  y: number
  speed: number
  drift: number
  phase: number
  alpha: number
  angle: number
  spin: number
  sprite: number
}

/** Частиц — по площади экрана, но в разумных пределах. */
const MIN_PARTICLES = 70
const MAX_PARTICLES = 240
const AREA_PER_PARTICLE = 6_000

const FLAKE_VARIANTS = 6
const BERRY_VARIANTS = 3
const SPRITE_SIZE = 96

function blankSprite(): HTMLCanvasElement {
  const sprite = document.createElement('canvas')
  sprite.width = SPRITE_SIZE
  sprite.height = SPRITE_SIZE
  return sprite
}

/**
 * Снежинка рисуется один раз в отдельный canvas, чтобы потом штамповать её
 * через drawImage. Шесть лучей с веточками на каждый кадр каждой снежинки
 * обошлись бы слишком дорого.
 */
function makeFlakeSprite(variant: number): HTMLCanvasElement {
  const sprite = blankSprite()
  const pen = sprite.getContext('2d')
  if (pen === null) return sprite

  const centre = SPRITE_SIZE / 2
  const arm = SPRITE_SIZE * 0.4
  const plated = variant % 2 === 0

  pen.translate(centre, centre)
  pen.strokeStyle = '#ffffff'
  pen.fillStyle = '#ffffff'
  pen.lineWidth = SPRITE_SIZE * (0.03 + (variant % 3) * 0.008)
  pen.lineCap = 'round'
  pen.lineJoin = 'round'

  // Веточки у разных снежинок сидят на разной высоте и длине.
  const branches = [0.34 + variant * 0.03, 0.62 + variant * 0.025]
  const reach = 0.18 + (variant % 4) * 0.035

  for (let ray = 0; ray < 6; ray += 1) {
    pen.save()
    pen.rotate((Math.PI / 3) * ray)
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.lineTo(0, -arm)
    for (const at of branches) {
      const y = -arm * at
      const length = arm * reach
      pen.moveTo(0, y)
      pen.lineTo(length, y - length)
      pen.moveTo(0, y)
      pen.lineTo(-length, y - length)
    }
    pen.stroke()

    // У половины снежинок на конце луча — вырезанная бумажная пластинка.
    if (plated) {
      pen.beginPath()
      const tip = -arm
      const half = arm * 0.1
      pen.moveTo(0, tip - half)
      pen.lineTo(half, tip - half * 0.3)
      pen.lineTo(half, tip + half * 0.4)
      pen.lineTo(0, tip + half)
      pen.lineTo(-half, tip + half * 0.4)
      pen.lineTo(-half, tip - half * 0.3)
      pen.closePath()
      pen.fill()
    }
    pen.restore()
  }

  // Сердцевина
  pen.beginPath()
  pen.arc(0, 0, SPRITE_SIZE * 0.045, 0, Math.PI * 2)
  pen.fill()

  return sprite
}

/**
 * Своя клубника вместо системной эмодзи: та на каждом устройстве выглядит
 * по-своему и выбивается из палитры сцены сильнее всего остального.
 */
function makeBerrySprite(variant: number): HTMLCanvasElement {
  const sprite = blankSprite()
  const pen = sprite.getContext('2d')
  if (pen === null) return sprite

  const unit = SPRITE_SIZE / 100
  const lean = (variant - 1) * 0.06

  pen.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2)
  pen.rotate(lean)
  pen.translate(-SPRITE_SIZE / 2, -SPRITE_SIZE / 2)
  pen.scale(unit, unit)

  // Мягкая тень — слой «бумаги» над сценой.
  pen.shadowColor = 'rgba(0, 0, 0, 0.45)'
  pen.shadowBlur = 7
  pen.shadowOffsetY = 3

  // Ягода
  pen.fillStyle = '#e03a4a'
  pen.beginPath()
  pen.moveTo(50, 28)
  pen.bezierCurveTo(24, 26, 14, 46, 19, 60)
  pen.bezierCurveTo(26, 78, 41, 90, 50, 92)
  pen.bezierCurveTo(59, 90, 74, 78, 81, 60)
  pen.bezierCurveTo(86, 46, 76, 26, 50, 28)
  pen.closePath()
  pen.fill()

  pen.shadowColor = 'transparent'
  pen.shadowBlur = 0
  pen.shadowOffsetY = 0

  // Тёплый бок, чтобы ягода не читалась плоским пятном
  pen.fillStyle = 'rgba(255, 138, 110, 0.55)'
  pen.beginPath()
  pen.ellipse(38, 50, 13, 18, -0.35, 0, Math.PI * 2)
  pen.fill()

  // Семечки
  pen.fillStyle = '#ffe3a8'
  const seeds = [
    [38, 44],
    [56, 42],
    [47, 55],
    [64, 55],
    [32, 60],
    [52, 70],
    [40, 76],
    [67, 68],
  ]
  for (const [x, y] of seeds) {
    if (x === undefined || y === undefined) continue
    pen.beginPath()
    pen.ellipse(x, y, 2.3, 3.4, 0.5, 0, Math.PI * 2)
    pen.fill()
  }

  // Хвостик
  pen.fillStyle = '#2f7d55'
  pen.beginPath()
  pen.moveTo(50, 30)
  pen.lineTo(30, 20)
  pen.lineTo(44, 25)
  pen.lineTo(38, 10)
  pen.lineTo(50, 22)
  pen.lineTo(62, 10)
  pen.lineTo(56, 25)
  pen.lineTo(70, 20)
  pen.closePath()
  pen.fill()

  pen.fillStyle = '#3f9a68'
  pen.fillRect(48, 8, 4, 12)

  return sprite
}

function particleCount(width: number, height: number): number {
  const wanted = Math.round((width * height) / AREA_PER_PARTICLE)
  return Math.min(Math.max(wanted, MIN_PARTICLES), MAX_PARTICLES)
}

function makeParticle(index: number, width: number, height: number): Particle {
  const kind = kindFor(index)
  const size =
    kind === 'berry'
      ? 20 + Math.random() * 16
      : kind === 'crystal'
        ? 11 + Math.random() * 14
        : 1 + Math.random() * 1.6

  // Крупное падает быстрее — так появляется ощущение глубины.
  const speed =
    kind === 'berry'
      ? 34 + Math.random() * 30
      : kind === 'crystal'
        ? 20 + size * 1.5
        : 10 + size * 10

  return {
    kind,
    size,
    x: Math.random() * width,
    y: Math.random() * height,
    speed,
    drift: kind === 'berry' ? 10 + Math.random() * 26 : 6 + Math.random() * 20,
    phase: Math.random() * Math.PI * 2,
    alpha:
      kind === 'berry'
        ? 0.9 + Math.random() * 0.1
        : kind === 'crystal'
          ? 0.5 + Math.random() * 0.45
          : 0.28 + Math.random() * 0.4,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * (kind === 'crystal' ? 0.6 : 1.1),
    sprite: index,
  }
}

export function Weather() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    // Система просит меньше движения — ничего не сыплется.
    if (prefersReducedMotion()) return

    const canvas = canvasRef.current
    if (canvas === null) return
    const context = canvas.getContext('2d')
    if (context === null) return

    const flakes = Array.from({ length: FLAKE_VARIANTS }, (_, v) =>
      makeFlakeSprite(v),
    )
    const berries = Array.from({ length: BERRY_VARIANTS }, (_, v) =>
      makeBerrySprite(v),
    )

    let width = 0
    let height = 0
    let particles: Particle[] = []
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

      const wanted = particleCount(width, height)
      if (particles.length > wanted) {
        particles = particles.slice(0, wanted)
        return
      }
      while (particles.length < wanted) {
        particles.push(makeParticle(particles.length, width, height))
      }
    }

    function drawDot(particle: Particle, x: number) {
      if (context === null) return
      context.globalAlpha = particle.alpha
      context.fillStyle = '#ffffff'
      context.beginPath()
      context.arc(x, particle.y, particle.size, 0, Math.PI * 2)
      context.fill()
      context.globalAlpha = 1
    }

    function drawSprite(particle: Particle, x: number) {
      if (context === null) return
      const bank = particle.kind === 'berry' ? berries : flakes
      const sprite = bank[particle.sprite % bank.length]
      if (sprite === undefined) return

      // save/restore, чтобы поворот и прозрачность не протекли на соседей.
      context.save()
      context.globalAlpha = particle.alpha
      context.translate(x, particle.y)
      context.rotate(particle.angle)
      const side = particle.size
      context.drawImage(sprite, -side / 2, -side / 2, side, side)
      context.restore()
    }

    function draw(now: number) {
      if (context === null) return
      // Время между кадрами, но не больше 50 мс: после возврата во вкладку
      // ничего не должно прыгать через полэкрана.
      const delta = Math.min((now - previous) / 1000, 0.05)
      previous = now

      context.clearRect(0, 0, width, height)
      for (const particle of particles) {
        particle.y += particle.speed * delta
        particle.phase += delta
        particle.angle += particle.spin * delta
        const x = particle.x + Math.sin(particle.phase) * particle.drift

        if (particle.y - particle.size > height) {
          particle.y = -particle.size
          particle.x = Math.random() * width
        }

        if (particle.kind === 'dot') drawDot(particle, x)
        else drawSprite(particle, x)
      }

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
      className="weather"
      data-testid="weather"
      aria-hidden="true"
    />
  )
}
