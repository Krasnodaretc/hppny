import type { CSSProperties } from 'react'
import { photoSrc } from '../lib/photos'

export type PhotoProps = {
  name: string
  /** Что увидит скринридер. Пусто — фото считается украшением. */
  alt?: string
  caption?: string
  className?: string
  style?: CSSProperties
}

/**
 * Фотография в рамке полароида. Рамка задана в CSS и не зависит от того,
 * портретный кадр или альбомный: иначе вёрстка прыгала бы на каждом ответе.
 */
export function Photo({ name, alt = '', caption, className, style }: PhotoProps) {
  return (
    <figure className={className === undefined ? 'photo' : `photo ${className}`} style={style}>
      <span className="photo__frame">
        <img
          className="photo__img"
          src={photoSrc(name)}
          alt={alt}
          loading="lazy"
          decoding="async"
        />
      </span>
      {caption !== undefined && <figcaption className="photo__caption">{caption}</figcaption>}
    </figure>
  )
}
