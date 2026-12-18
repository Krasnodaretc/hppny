/** Огоньки вдоль верхней кромки. Чистое украшение. */
const BULBS = 16

export function Garland() {
  return (
    <div className="garland" data-testid="garland" aria-hidden="true">
      {Array.from({ length: BULBS }, (_, bulb) => (
        <span
          key={bulb}
          className="garland__bulb"
          style={{
            // Разные задержки — чтобы огоньки мигали вразнобой, а не хором.
            animationDelay: `${(bulb % 5) * 0.37}s`,
          }}
          data-color={bulb % 4}
        />
      ))}
    </div>
  )
}
