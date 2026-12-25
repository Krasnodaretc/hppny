import { photoSrc } from '../lib/photos'

export type PhotoWallProps = {
  /** Имена файлов из public/photos. Позиции раздаёт CSS по порядку. */
  photos: string[]
}

/**
 * Фотографии, развешенные по комнате: приглушённые, по углам, со своей
 * глубиной параллакса. Декорация — поэтому целиком скрыта от скринридера,
 * а те же кадры в вопросах и финале идут уже как содержимое.
 */
export function PhotoWall({ photos }: PhotoWallProps) {
  if (photos.length === 0) return null

  return (
    <div className="photo-wall" aria-hidden="true" data-testid="photo-wall">
      {photos.map((name, index) => (
        <span className="photo-wall__pin" key={`${index}-${name}`} data-slot={index % 4}>
          <img src={photoSrc(name)} alt="" loading="lazy" decoding="async" />
        </span>
      ))}
    </div>
  )
}
