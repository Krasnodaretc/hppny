/** Игрушки на ёлке: доля высоты, доля полуширины яруса, цвет. */
const BAUBLES = [
  { tier: 0, at: -0.45, color: '#ff6b6b' },
  { tier: 0, at: 0.4, color: '#7fe3c4' },
  { tier: 1, at: -0.62, color: '#ffd77a' },
  { tier: 1, at: 0.15, color: '#ff6b6b' },
  { tier: 1, at: 0.68, color: '#8fb6ff' },
  { tier: 2, at: -0.72, color: '#7fe3c4' },
  { tier: 2, at: -0.2, color: '#ffd77a' },
  { tier: 2, at: 0.46, color: '#ff6b6b' },
  { tier: 2, at: 0.8, color: '#8fb6ff' },
  { tier: 3, at: -0.6, color: '#ffd77a' },
  { tier: 3, at: 0.05, color: '#7fe3c4' },
  { tier: 3, at: 0.66, color: '#ff6b6b' },
]

/** Ярусы ёлки: y вершины, y основания, полуширина основания. */
const TIERS = [
  { top: 52, bottom: 132, half: 46 },
  { top: 104, bottom: 196, half: 66 },
  { top: 164, bottom: 262, half: 86 },
  { top: 226, bottom: 330, half: 108 },
]

/**
 * Комната за карточкой: ёлка слева, камин справа, тёплый свет на полу.
 * Это декорация, а не содержание — целиком скрыта от скринридеров.
 */
export function Scene() {
  return (
    <div className="scene" data-testid="scene" aria-hidden="true">
      <div className="scene__floor" />

      <svg
        className="scene__tree"
        data-testid="scene-tree"
        viewBox="0 0 220 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Ствол */}
        <rect x="100" y="300" width="20" height="46" rx="4" fill="#3a2418" />
        <path
          d="M74 346h72c0 6-16 10-36 10s-36-4-36-10z"
          fill="#2a1a12"
        />

        {TIERS.map((tier, index) => (
          <g key={tier.top}>
            <path
              d={`M110 ${tier.top} L${110 + tier.half} ${tier.bottom} L${110 - tier.half} ${tier.bottom} Z`}
              fill={index % 2 === 0 ? '#14503c' : '#0f4332'}
            />
            {/* Снег на кромке яруса */}
            <path
              d={`M${110 - tier.half} ${tier.bottom} L${110 + tier.half} ${tier.bottom} L${110 + tier.half - 14} ${tier.bottom - 7} L${110 - tier.half + 14} ${tier.bottom - 7} Z`}
              fill="#ffffff"
              opacity="0.14"
            />
          </g>
        ))}

        {BAUBLES.map((bauble, index) => {
          const tier = TIERS[bauble.tier]
          if (tier === undefined) return null
          const y = tier.bottom - 16
          const x = 110 + bauble.at * (tier.half - 14)
          return (
            <circle
              key={`${bauble.tier}-${bauble.at}`}
              className="tree__bauble"
              cx={x}
              cy={y}
              r="6"
              fill={bauble.color}
              style={{ animationDelay: `${(index % 5) * 0.6}s` }}
            />
          )
        })}

        {/* Звезда */}
        <path
          className="tree__star"
          d="M110 8l8 20 22 3-16 15 4 22-18-11-18 11 4-22-16-15 22-3z"
          fill="#ffd77a"
        />
      </svg>

      <svg
        className="scene__fireplace"
        data-testid="scene-fireplace"
        viewBox="0 0 260 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Кладка */}
        <rect x="18" y="56" width="224" height="244" rx="8" fill="#2b1b24" />
        <rect x="18" y="56" width="224" height="244" rx="8" fill="url(#brick)" />

        {/* Полка */}
        <rect x="2" y="34" width="256" height="26" rx="7" fill="#3b2630" />
        <rect x="2" y="34" width="256" height="7" rx="3.5" fill="#4d3340" />

        {/* Топка */}
        <path
          d="M66 300v-96a64 64 0 0 1 128 0v96z"
          fill="#120a14"
        />

        {/* Поленья */}
        <rect x="86" y="258" width="88" height="15" rx="7.5" fill="#44291b" />
        <rect x="96" y="242" width="68" height="14" rx="7" fill="#58361f" />

        {/* Огонь */}
        <g className="fire">
          <path
            className="fire__flame fire__flame--back"
            d="M130 150c26 26 34 44 34 62a34 34 0 0 1-68 0c0-18 8-36 34-62z"
            fill="#ff6a2a"
          />
          <path
            className="fire__flame fire__flame--mid"
            d="M130 184c16 17 22 28 22 40a22 22 0 0 1-44 0c0-12 6-23 22-40z"
            fill="#ffa32e"
          />
          <path
            className="fire__flame fire__flame--core"
            d="M130 210c9 10 12 16 12 23a12 12 0 0 1-24 0c0-7 3-13 12-23z"
            fill="#ffe3a8"
          />
        </g>

        {/* Носки на полке */}
        <g>
          <path
            className="scene__stocking"
            d="M62 60h22v34c0 12 16 10 16 22s-14 16-24 16-22-8-22-20z"
            fill="#c23b4a"
          />
          <rect x="60" y="56" width="26" height="11" rx="5" fill="#f3f1ea" />
        </g>
        <g>
          <path
            className="scene__stocking scene__stocking--second"
            d="M178 60h22v34c0 12 16 10 16 22s-14 16-24 16-22-8-22-20z"
            fill="#2e7d63"
          />
          <rect x="176" y="56" width="26" height="11" rx="5" fill="#f3f1ea" />
        </g>

        <defs>
          <pattern
            id="brick"
            width="52"
            height="26"
            patternUnits="userSpaceOnUse"
          >
            <rect width="52" height="26" fill="none" />
            <path
              d="M0 25.5h52M26 0v13M0 13h52M13 13v12.5"
              stroke="#3d2733"
              strokeWidth="1.5"
            />
          </pattern>
        </defs>
      </svg>

      {/* Тёплое пятно света от камина на полу */}
      <div className="scene__firelight" />
    </div>
  )
}
