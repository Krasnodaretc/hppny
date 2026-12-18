/** Всё, что не буква, не цифра и не пробел. */
const PUNCTUATION = /[^\p{L}\p{N}\s]/gu
const WHITESPACE = /\s+/gu

/**
 * Приводит ответ к виду, в котором его можно сравнивать: нижний регистр,
 * «ё» как «е», без пунктуации, без лишних пробелов. Правило спеки —
 * любая неоднозначность трактуется в пользу отвечающего.
 */
export function normalize(value: string): string {
  return value
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(PUNCTUATION, '')
    .replace(WHITESPACE, ' ')
    .trim()
}

/**
 * Не дан ли ответ вовсе. Строго одни пробелы: «...» или «❤️» — это
 * осознанный ответ, на который надо как-то отреагировать, а не повод
 * молча ничего не сделать.
 */
export function isBlank(value: string): boolean {
  return value.trim() === ''
}

/** То же, что normalize, но и без пробелов внутри. */
function squash(value: string): string {
  return normalize(value).replaceAll(' ', '')
}

/**
 * Сравнение кодового слова: в придачу ко всему игнорирует пробелы внутри.
 * Слитное «НОВЫЙГОД» принимается и как «новый год» — человек печатает так,
 * как говорит, а первый экран не то место, где стоит придираться.
 */
export function matchesCodeWord(
  value: string,
  accept: readonly string[],
): boolean {
  if (isBlank(value)) return false
  const squashed = squash(value)
  return accept.some((candidate) => squash(candidate) === squashed)
}

/** Совпадает ли введённый ответ с одним из принимаемых. */
export function matchesInput(
  value: string,
  accept: readonly string[] | undefined,
): boolean {
  if (isBlank(value)) return false
  const normalized = normalize(value)
  return (accept ?? []).some((candidate) => normalize(candidate) === normalized)
}

/** Входит ли выбранный вариант в список правильных. */
export function isChoiceCorrect(
  optionId: string,
  correct: readonly string[] | undefined,
): boolean {
  return (correct ?? []).includes(optionId)
}
