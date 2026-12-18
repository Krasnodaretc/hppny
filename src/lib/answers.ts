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

/** Ответ, в котором нет ни одной буквы или цифры, считается не данным. */
export function isBlank(value: string): boolean {
  return normalize(value) === ''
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
