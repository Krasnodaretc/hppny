import { useEffect, useState } from 'react'
import { prefersReducedMotion } from '../lib/reduced-motion'

/** Сколько длится вступление целиком, включая уход затемнения. */
export const INTRO_MS = 1400

/**
 * Вступление: темнота, вспышка тёплого света, и занавес уходит.
 * Сами слои комнаты приезжают своими анимациями из index.css — здесь только
 * занавес, который их прикрывает первые мгновения.
 *
 * Снимает себя из разметки, когда отыграл: держать на экране мёртвый слой
 * поверх всего, пусть и прозрачный, незачем.
 */
export function Intro() {
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => setPlaying(false), INTRO_MS)
    return () => clearTimeout(timer)
  }, [playing])

  if (!playing) return null

  return (
    <div className="intro" data-testid="intro" aria-hidden="true">
      <div className="intro__curtain" />
      <div className="intro__bloom" />
    </div>
  )
}
