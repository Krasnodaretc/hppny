/** Папка в public: пути относительные, иначе GitHub Pages их не найдёт. */
const PHOTO_DIR = 'photos'

/** Имя файла из quiz.json → путь, по которому его отдаёт сайт. */
export function photoSrc(name: string): string {
  return `${PHOTO_DIR}/${name}.webp`
}

/** Заранее тянет фото в кэш, чтобы оно не доезжало на глазах. */
export function preloadPhotos(names: readonly (string | undefined)[]): void {
  if (typeof Image !== 'function') return
  for (const name of names) {
    if (name === undefined) continue
    const img = new Image()
    img.src = photoSrc(name)
  }
}
