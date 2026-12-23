import type { CSSProperties } from 'react'

export type GiftBoxProps = {
  /** Открыта ли коробка: крышка слетает, изнутри бьёт свет. */
  open: boolean
}

/** Порядок сборки: что прилетает раньше, то и ниже в стопке. */
const ASSEMBLY = {
  shadow: 0,
  body: 0.08,
  bodyRibbon: 0.26,
  lid: 0.42,
  lidRibbon: 0.56,
  bowLeft: 0.68,
  bowRight: 0.76,
  knot: 0.86,
}

function part(delay: number): CSSProperties {
  return { '--part-delay': `${delay}s` } as CSSProperties
}

/**
 * Коробка с подарком: собирается из частей на появлении, раскрывается по
 * команде. Вектор, а не картинка — чтобы масштабировалась без потерь и
 * ничего не грузила.
 */
export function GiftBox({ open }: GiftBoxProps) {
  return (
    <svg
      className="gift"
      data-testid="gift"
      data-open={open ? 'true' : 'false'}
      aria-hidden="true"
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse
        className="gift__part gift__shadow"
        style={part(ASSEMBLY.shadow)}
        cx="100"
        cy="182"
        rx="62"
        ry="10"
        fill="#04020b"
        opacity="0.55"
      />

      <rect
        className="gift__part gift__body"
        style={part(ASSEMBLY.body)}
        x="34"
        y="96"
        width="132"
        height="82"
        rx="7"
        fill="#b8303f"
      />
      <rect
        className="gift__part"
        style={part(ASSEMBLY.body)}
        x="34"
        y="96"
        width="132"
        height="82"
        rx="7"
        fill="url(#boxShade)"
      />

      <rect
        className="gift__part gift__ribbon"
        style={part(ASSEMBLY.bodyRibbon)}
        x="90"
        y="96"
        width="20"
        height="82"
        fill="#ffc65a"
      />

      {/*
        Свет изнутри. Порядок важен: над корпусом, но под крышкой — иначе
        он либо спрячется за коробкой, либо накроет её целиком.
      */}
      <ellipse
        className="gift__burst"
        cx="100"
        cy="98"
        rx="84"
        ry="54"
        fill="url(#burst)"
      />

      <g className="gift__lid">
        <rect
          className="gift__part"
          style={part(ASSEMBLY.lid)}
          x="24"
          y="70"
          width="152"
          height="32"
          rx="8"
          fill="#d43b4b"
        />
        <rect
          className="gift__part"
          style={part(ASSEMBLY.lidRibbon)}
          x="90"
          y="70"
          width="20"
          height="32"
          fill="#ffd77a"
        />
        <path
          className="gift__part"
          style={part(ASSEMBLY.bowLeft)}
          d="M100 72C86 72 62 64 62 50c0-10 10-15 18-11 11 6 18 20 20 33z"
          fill="#ffd77a"
        />
        <path
          className="gift__part"
          style={part(ASSEMBLY.bowRight)}
          d="M100 72c14 0 38-8 38-22 0-10-10-15-18-11-11 6-18 20-20 33z"
          fill="#ffc65a"
        />
        <circle
          className="gift__part"
          style={part(ASSEMBLY.knot)}
          cx="100"
          cy="70"
          r="9"
          fill="#fff3d1"
        />
      </g>

      <defs>
        <linearGradient id="boxShade" x1="34" y1="96" x2="166" y2="178">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
        <radialGradient id="burst" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#fff6dc" stopOpacity="1" />
          <stop offset="45%" stopColor="#ffd77a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffb02e" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  )
}
