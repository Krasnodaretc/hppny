/**
 * Берёт случайную реплику из пула, стараясь не повторить предыдущую.
 * Одна и та же отбивка дважды подряд выглядит как сломанный сайт,
 * а не как шутка.
 */
export function pickDifferent(
  pool: readonly string[],
  previous: string | null,
): string | null {
  if (pool.length === 0) return null
  const choices = pool.filter((item) => item !== previous)
  const from = choices.length > 0 ? choices : pool
  return from[Math.floor(Math.random() * from.length)] ?? null
}
