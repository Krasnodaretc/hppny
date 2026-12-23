/** Ярусы ёлки: вершина, основание, полуширина основания. */
const TIERS = [
  { top: 44, bottom: 128, half: 44 },
  { top: 98, bottom: 194, half: 64 },
  { top: 158, bottom: 260, half: 85 },
  { top: 220, bottom: 330, half: 108 },
]

const CENTRE = 110

/** Игрушки: ярус, положение по ширине от -1 до 1, цвет. */
const BAUBLES = [
  { tier: 0, at: -0.45, color: '#ff6b6b' },
  { tier: 0, at: 0.42, color: '#7fe3c4' },
  { tier: 1, at: -0.64, color: '#ffd77a' },
  { tier: 1, at: 0.12, color: '#ff6b6b' },
  { tier: 1, at: 0.7, color: '#8fb6ff' },
  { tier: 2, at: -0.74, color: '#7fe3c4' },
  { tier: 2, at: -0.18, color: '#ffd77a' },
  { tier: 2, at: 0.44, color: '#ff6b6b' },
  { tier: 2, at: 0.82, color: '#8fb6ff' },
  { tier: 3, at: -0.66, color: '#ffd77a' },
  { tier: 3, at: -0.08, color: '#7fe3c4' },
  { tier: 3, at: 0.58, color: '#ff6b6b' },
]

/**
 * Ярус ёлки с неровной нижней кромкой — будто вырезан ножницами, а не
 * построен по линейке. Волна зависит от номера яруса, поэтому ярусы
 * не повторяют друг друга, но и не прыгают при каждом рендере.
 */
function tierPath(tier: (typeof TIERS)[number], index: number): string {
  const { top, bottom, half } = tier
  const steps = 5
  const points: string[] = []

  for (let step = 0; step <= steps; step += 1) {
    const ratio = step / steps
    const x = CENTRE - half + half * 2 * ratio
    // Чередуем подъём и провис кромки, с небольшим сдвигом по ярусам.
    const wave = Math.sin(ratio * Math.PI * 2.5 + index * 1.3) * 6
    const droop = Math.sin(ratio * Math.PI) * 4
    points.push(`L${x.toFixed(1)} ${(bottom + wave - droop).toFixed(1)}`)
  }

  return [
    `M${CENTRE} ${top}`,
    `L${CENTRE - half} ${bottom}`,
    ...points,
    `L${CENTRE + half} ${bottom}`,
    'Z',
  ].join(' ')
}

/** Снежные шапки на кромке яруса — несколько пятен, а не ровная полоса. */
function snowCaps(tier: (typeof TIERS)[number], index: number) {
  const spots = [-0.62, -0.12, 0.38, 0.78]
  return spots.map((at, spot) => {
    const x = CENTRE + at * tier.half
    const wave = Math.sin(((at + 1) / 2) * Math.PI * 2.5 + index * 1.3) * 6
    return (
      <ellipse
        key={`${index}-${spot}`}
        cx={x}
        cy={tier.bottom + wave - 4}
        rx={9 + ((spot + index) % 3) * 3}
        ry="4.5"
        fill="#ffffff"
        opacity="0.22"
      />
    )
  })
}

/** Кирпичи камина: два тона, ряды со смещением. */
function bricks() {
  const rows = 9
  const out = []
  for (let row = 0; row < rows; row += 1) {
    const y = 64 + row * 26
    const offset = row % 2 === 0 ? 0 : -26
    for (let column = 0; column < 6; column += 1) {
      const x = 20 + offset + column * 52
      if (x > 236) continue
      out.push(
        <rect
          key={`${row}-${column}`}
          x={x}
          y={y}
          width="48"
          height="22"
          rx="3"
          fill={(row + column) % 3 === 0 ? '#352230' : '#2b1b26'}
        />,
      )
    }
  }
  return out
}

/**
 * Комната за карточкой: ёлка слева, камин справа, тёплый свет на полу.
 * Декорация, а не содержание — целиком скрыта от скринридеров.
 */
export function Scene() {
  return (
    <div className="scene" data-testid="scene" aria-hidden="true">
      <div className="scene__floor" />

      <svg
        className="scene__tree"
        data-testid="scene-tree"
        viewBox="0 0 220 368"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="101" y="298" width="18" height="48" rx="4" fill="#3a2418" />
        <path d="M72 346h76c0 7-17 11-38 11s-38-4-38-11z" fill="#241610" />

        {TIERS.map((tier, index) => (
          <g key={tier.top}>
            {/* Тень слоя: тот же ярус, сдвинутый вниз */}
            <path
              d={tierPath(tier, index)}
              fill="#040a08"
              opacity="0.55"
              transform="translate(0 7)"
            />
            <path
              d={tierPath(tier, index)}
              fill={index % 2 === 0 ? '#1a5c45' : '#134a38'}
            />
            {/* Свет сверху по левому краю — бумага ловит отблеск */}
            <path
              d={`M${CENTRE} ${tier.top} L${CENTRE - tier.half} ${tier.bottom} L${CENTRE - tier.half + 22} ${tier.bottom} L${CENTRE + 4} ${tier.top + 10} Z`}
              fill="#ffffff"
              opacity="0.07"
            />
            {snowCaps(tier, index)}
          </g>
        ))}

        {BAUBLES.map((bauble, index) => {
          const tier = TIERS[bauble.tier]
          if (tier === undefined) return null
          const x = CENTRE + bauble.at * (tier.half - 14)
          const y = tier.bottom - 18
          return (
            <g
              key={`${bauble.tier}-${bauble.at}`}
              className="tree__bauble"
              style={{ animationDelay: `${(index % 5) * 0.6}s` }}
            >
              <circle cx={x} cy={y + 2} r="6.5" fill="#040a08" opacity="0.5" />
              <circle cx={x} cy={y} r="6.5" fill={bauble.color} />
              <circle cx={x - 2} cy={y - 2.4} r="1.9" fill="#ffffff" opacity="0.65" />
            </g>
          )
        })}

        <g className="tree__star">
          <path
            d="M110 4l8.5 21 22.5 3-16.5 15.5 4.5 22.5-19-11.5-19 11.5 4.5-22.5L79 28l22.5-3z"
            fill="#040a08"
            opacity="0.5"
            transform="translate(0 5)"
          />
          <path
            d="M110 4l8.5 21 22.5 3-16.5 15.5 4.5 22.5-19-11.5-19 11.5 4.5-22.5L79 28l22.5-3z"
            fill="#ffd77a"
          />
          <path d="M110 4l8.5 21-8.5 3z" fill="#fff3d1" opacity="0.8" />
        </g>
      </svg>

      <svg
        className="scene__fireplace"
        data-testid="scene-fireplace"
        viewBox="0 0 260 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="16" y="58" width="228" height="242" rx="6" fill="#241620" />
        {bricks()}

        {/* Полка: два слоя бумаги со своей тенью */}
        <rect x="0" y="44" width="260" height="8" rx="4" fill="#120a12" opacity="0.6" />
        <rect x="0" y="30" width="260" height="22" rx="6" fill="#432b38" />
        <rect x="0" y="30" width="260" height="6" rx="3" fill="#573a49" />

        {/* Топка */}
        <path d="M62 300v-98a68 68 0 0 1 136 0v98z" fill="#0b050d" />
        <path
          d="M62 300v-98a68 68 0 0 1 136 0v98z"
          fill="url(#hearth)"
          opacity="0.9"
        />

        <rect x="82" y="262" width="96" height="16" rx="8" fill="#43291b" />
        <rect x="94" y="245" width="72" height="15" rx="7.5" fill="#5a3720" />
        <rect x="100" y="248" width="30" height="4" rx="2" fill="#7a4e2d" opacity="0.7" />

        <g className="fire">
          <path
            className="fire__flame fire__flame--back"
            d="M130 142c28 30 36 50 36 68a36 36 0 0 1-72 0c0-18 8-38 36-68z"
            fill="#ff5f24"
          />
          <path
            className="fire__flame fire__flame--mid"
            d="M130 180c17 19 23 31 23 43a23 23 0 0 1-46 0c0-12 6-24 23-43z"
            fill="#ffa32e"
          />
          <path
            className="fire__flame fire__flame--core"
            d="M130 208c9 11 13 18 13 25a13 13 0 0 1-26 0c0-7 4-14 13-25z"
            fill="#fff3d1"
          />
        </g>

        <g>
          <path
            className="scene__stocking"
            d="M58 52h24v36c0 13 17 11 17 24s-15 17-26 17-24-9-24-21z"
            fill="#c23b4a"
          />
          <path d="M58 52h24v8H58z" fill="#000000" opacity="0.18" />
          <rect x="55" y="46" width="30" height="12" rx="6" fill="#f3f1ea" />
        </g>
        <g>
          <path
            className="scene__stocking scene__stocking--second"
            d="M178 52h24v36c0 13 17 11 17 24s-15 17-26 17-24-9-24-21z"
            fill="#2e7d63"
          />
          <path d="M178 52h24v8h-24z" fill="#000000" opacity="0.18" />
          <rect x="175" y="46" width="30" height="12" rx="6" fill="#f3f1ea" />
        </g>

        <defs>
          <radialGradient id="hearth" cx="0.5" cy="0.85" r="0.75">
            <stop offset="0%" stopColor="#ff8a3c" stopOpacity="0.5" />
            <stop offset="55%" stopColor="#8a3a1c" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0b050d" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>

      <div className="scene__firelight" />
    </div>
  )
}
