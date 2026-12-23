import { Fragment } from 'react'
import type { CSSProperties } from 'react'

export type RevealProps = {
  text: string
  /** Каким тегом вывести. */
  as: 'h1' | 'h2' | 'p'
  className?: string
  /** Задержка перед первым словом, в секундах. */
  delay?: number
  /** Шаг между словами, в секундах. */
  step?: number
}

const DEFAULT_STEP = 0.055

/**
 * Выводит текст по словам: каждое слово приезжает со своей задержкой.
 *
 * Скринридеру отдаётся цельная строка через aria-label, а куски помечены
 * aria-hidden — иначе он прочитает фразу рублеными словами, с паузами
 * там, где их нет.
 */
export function Reveal({
  text,
  as,
  className,
  delay = 0,
  step = DEFAULT_STEP,
}: RevealProps) {
  const words = text.trim().split(/\s+/u).filter(Boolean)
  const Tag = as

  return (
    <Tag className={className} aria-label={text.trim()}>
      {words.map((word, index) => (
        // Пробел между словами — настоящий текстовый узел, а не отступ в CSS:
        // так строка переносится естественно и копируется как текст.
        <Fragment key={`${index}-${word}`}>
          <span
            className="reveal__word"
            aria-hidden="true"
            style={
              {
                animationDelay: `${(delay + index * step).toFixed(3)}s`,
              } as CSSProperties
            }
          >
            {word}
          </span>
          {index < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  )
}
