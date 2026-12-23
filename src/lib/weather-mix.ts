export type ParticleKind = 'dot' | 'crystal' | 'berry'

/**
 * Каждая одиннадцатая частица — клубника, каждая третья из оставшихся —
 * крупная снежинка, прочие — мелкая пыль дальнего плана. Доли заданы
 * порядковым номером, а не случайностью: клубника должна быть редким
 * сюрпризом, и её количество не должно скакать от запуска к запуску.
 */
const BERRY_EVERY = 11
const CRYSTAL_EVERY = 3

export function kindFor(index: number): ParticleKind {
  if (index % BERRY_EVERY === 0) return 'berry'
  if (index % CRYSTAL_EVERY === 0) return 'crystal'
  return 'dot'
}
