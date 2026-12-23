import type { CSSProperties } from 'react'

/** Огоньки вдоль верхней кромки. Чистое украшение. */
const BULBS = 16

export function Garland() {
  return (
    <div className="garland" data-testid="garland" aria-hidden="true">
      {Array.from({ length: BULBS }, (_, bulb) => (
        <span
          key={bulb}
          className="garland__bulb"
          style={
            {
              // Одна переменная на обе анимации: зажигание идёт волной
              // слева направо, мигание потом расходится вразнобой.
              '--bulb-delay': `${bulb * 0.04 + (bulb % 5) * 0.21}s`,
            } as CSSProperties
          }
          data-color={bulb % 4}
        />
      ))}
    </div>
  )
}
