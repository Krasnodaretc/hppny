import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../lib/reduced-motion'

/** Что сыплется сверху помимо снега. */
export const STRAWBERRY = '🍓'

type Kind = 'dot' | 'crystal' | 'berry'

type Particle = {
  kind: Kind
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

/**
 * Каждая одиннадцатая частица — клубника, каждая третья из оставшихся —
 * крупная снежинка-кристалл, прочие — мелкие точки дальнего плана. Доли
 * заданы порядковым номером, а не случайностью: клубника должна быть редким
 * сюрпризом, и её количество не должно скакать от запуска к запуску.
 */
const BERRY_EVERY = 11
const CRYSTAL_EVERY = 3

/** Сколько разных рисунков снежинки заготовить. */
const SPRITE_VARIANTS = 4
const SPRITE_SIZE = 72

function particleCount(width: number, height: number): number {
  const wanted = Math.round((width * height) / AREA_PER_PARTICLE)
  return Math.min(Math.max(wanted, MIN_PARTICLES), MAX_PARTICLES)
}

function kindFor(index: number): Kind {
  if (index % BERRY_EVERY === 0) return 'berry'
  if (index % CRYSTAL_EVERY === 0) return 'crystal'
  return 'dot'
}

/**
 * Рисует снежинку один раз в отдельный canvas, чтобы потом штамповать её
 * через drawImage. Шесть лучей с веточками на каждый кадр каждой снежинки
 * обошлись бы слишком дорого.
 */
function makeSprite(variant: number): HTMLCanvasElement {
  const sprite = document.createElement('canvas')
  sprite.width = SPRITE_SIZE
  sprite.height = SPRITE_SIZE

  const pen = sprite.getContext('2d')
  if (pen === null) return sprite

  const centre = SPRITE_SIZE / 2
  const arm = SPRITE_SIZE * 0.42
  // Веточки у разных снежинок сидят на разной высоте и длине.
  const branches = [0.38 + variant * 0.04, 0.66 + variant * 0.03]
  const branchLength = 0.2 + variant * 0.035

  pen.translate(centre, centre)
  pen.strokeStyle = '#ffffff'
  pen.lineWidth = SPRITE_SIZE * 0.045
  pen.lineCap = 'round'
  pen.lineJoin = 'round'

  for (let ray = 0; ray < 6; ray += 1) {
    pen.save()
    pen.rotate((Math.PI / 3) * ray)
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.lineTo(0, -arm)
    for (const at of branches) {
      const y = -arm * at
      const reach = arm * branchLength
      pen.moveTo(0, y)
      pen.lineTo(reach, y - reach)
      pen.moveTo(0, y)
      pen.lineTo(-reach, y - reach)
    }
    pen.stroke()
    pen.restore()
  }

  return sprite
}

function makeParticle(index: number, width: number, height: number): Particle {
  const kind = kindFor(index)
  const size =
    kind === 'berry'
      ? 19 + Math.random() * 15
      : kind === 'crystal'
        ? 11 + Math.random() * 13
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
        ? 0.85 + Math.random() * 0.15
        : kind === 'crystal'
          ? 0.55 + Math.random() * 0.4
          : 0.3 + Math.random() * 0.4,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * (kind === 'crystal' ? 0.7 : 1.6),
    sprite: index % SPRITE_VARIANTS,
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

    const sprites = Array.from({ length: SPRITE_VARIANTS }, (_, variant) =>
      makeSprite(variant),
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

    /** save/restore, чтобы поворот и прозрачность не протекли на соседей. */
    function drawSpun(particle: Particle, x: number, paint: () => void) {
      if (context === null) return
      context.save()
      context.globalAlpha = particle.alpha
      context.translate(x, particle.y)
      context.rotate(particle.angle)
      paint()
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

        if (particle.kind === 'dot') {
          drawDot(particle, x)
          continue
        }

        drawSpun(particle, x, () => {
          if (particle.kind === 'berry') {
            context.font = `${Math.round(particle.size)}px serif`
            context.textAlign = 'center'
            context.textBaseline = 'middle'
            context.fillText(STRAWBERRY, 0, 0)
            return
          }
          const sprite = sprites[particle.sprite]
          if (sprite === undefined) return
          const side = particle.size
          context.drawImage(sprite, -side / 2, -side / 2, side, side)
        })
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
