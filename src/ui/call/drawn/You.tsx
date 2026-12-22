// You, as your own camera sees you: the bathrobe, the shirt and the tie, your hair as it was when you woke up, and
// behind you the bed and the other laptop, both of them on. The same person as world/Avatar.tsx, from the front.
import { memo, useId } from 'react'
import { YOU } from '../../world/Avatar'
import type { YouDo } from './acting'
import { shift } from './Face'

const INK = '#1e1622'
/** Where you look, in the drawing's units, and how far your eyebrows are up. Her slides are on your left. */
const FACE: Record<YouDo, { look: readonly [number, number]; brow: number }> = {
  listening: { look: [0, 0], brow: 0 },
  caught: { look: [6, 0], brow: -9 },
  typing: { look: [0, 5], brow: 0 },
  watching: { look: [-8, -1], brow: -8 },
  relieved: { look: [0, 0], brow: -6 },
  sunk: { look: [-2, 7], brow: 2 },
}

export const YouVideo = memo(function YouVideo({ doing }: { doing: YouDo }) {
  const id = useId().replace(/:/g, '')
  const caught = doing === 'caught'
  return (
    <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id={`glow${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#c08bff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#c08bff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="400" fill="#3d2c4c" />
      <path d="M0 26 Q160 70 320 34 T640 30" stroke="#1d1729" strokeWidth="3" fill="none" />
      {[40, 120, 206, 300, 392, 480, 570].map((x, i) => (
        <circle key={x} cx={x} cy={[40, 55, 56, 42, 28, 24, 30][i]} r="5.5" fill="#ffd58a" />
      ))}
      {/* the poster you should have taken down */}
      <g transform="translate(66 86) rotate(-3)">
        <rect width="104" height="128" fill="#1e2c55" />
        <g fill="#6ab04c">
          <path d="M52 20 l15 9 v17 l-15 9 l-15 -9 v-17 Z" />
          <path d="M35 49 l15 9 v17 l-15 9 l-15 -9 v-17 Z" fill="#c99a4b" />
          <path d="M69 49 l15 9 v17 l-15 9 l-15 -9 v-17 Z" fill="#3b78c9" />
        </g>
        <rect x="14" y="98" width="76" height="11" rx="2" fill="#ffd166" />
      </g>
      {/* the bed */}
      <rect x="404" y="176" width="26" height="150" rx="9" fill="#6a4632" />
      <path d="M424 262 C460 226 540 240 660 232 V400 H424 Z" fill="#4c6aa6" />
      <path d="M424 262 C470 252 540 270 660 258 V276 C560 290 480 270 424 284 Z" fill="#6f8cc4" />
      <path d="M424 244 C436 214 494 214 512 238 C500 256 446 262 424 258 Z" fill="#e6e0f0" />
      {/* the other laptop, on it */}
      <ellipse cx="558" cy="180" rx="150" ry="120" fill={`url(#glow${id})`} className="oc-glow" />
      <path d="M498 132 H616 L622 214 H504 Z" fill="#17132b" />
      <path d="M506 140 H609 L614 206 H511 Z" fill="#2a2152" />
      <g strokeWidth="5" strokeLinecap="round">
        <path d="M516 152 H550 M516 163 H540 M517 174 H554" stroke="#7cf5c8" />
        <path d="M566 152 H598 M566 163 H588" stroke="#ff5d8f" />
        <path d="M518 190 H538 M548 190 H598" stroke="#b49bff" />
      </g>
      <path d="M496 214 H630 L640 226 H490 Z" fill="#0f0c1c" />

      <g className="oc-ease-slow" style={shift(caught ? 74 : 0, 0)}>
        <g transform="translate(300 176)">
          <g className={doing === 'typing' ? 'oc-you-typing' : 'oc-breathe'}>
            <Figure doing={doing} />
          </g>
        </g>
      </g>
    </svg>
  )
})

function Figure({ doing }: { doing: YouDo }) {
  const { look, brow } = FACE[doing]
  return (
    <g>
      {/* the robe, the shirt and the tie */}
      <path d="M-34 66 H34 V122 H-34 Z" fill={YOU.skinDark} />
      <path d="M-40 108 C-96 116 -142 132 -154 176 L-168 240 H168 L154 176 C142 132 96 116 40 108 C20 124 -20 124 -40 108 Z" fill={YOU.robe} />
      <path d="M-44 106 L0 150 L44 106 L58 124 L34 240 H-34 L-58 124 Z" fill={YOU.shirt} />
      <path d="M-46 102 L-2 140 L-30 160 L-60 122 Z M46 102 L2 140 L30 160 L60 122 Z" fill="#fff" stroke="#cfd6e2" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M-13 134 H13 L9 156 H-9 Z" fill="#8f1c16" />
      <path d="M-9 156 H9 L22 240 H-16 Z" fill={YOU.tie} />
      <path d="M-10 176 L12 168 M-13 200 L17 189 M-15 224 L20 212" stroke="#ffd166" strokeWidth="5" />
      <path d="M-50 100 C-86 108 -98 122 -92 146 C-84 178 -64 214 -56 240 H-26 C-34 208 -52 170 -60 144 C-62 128 -56 116 -44 108 Z" fill={YOU.robeLight} />
      <path d="M50 100 C86 108 98 122 92 146 C84 178 64 214 56 240 H26 C34 208 52 170 60 144 C62 128 56 116 44 108 Z" fill={YOU.robeLight} />
      <path d="M-66 112 C-70 160 -44 200 -38 240 M66 112 C70 160 44 200 38 240" stroke={YOU.strap} strokeWidth="6" fill="none" />
      <g fill={YOU.robeDark} opacity="0.5">
        {TERRY.map(([x, y]) => (
          <circle key={`${x},${y}`} cx={x} cy={y} r="3" />
        ))}
      </g>
      {/* the head */}
      <path d="M-34 66 C-20 92 20 92 34 66 V60 H-34 Z" fill={YOU.skinDark} />
      <ellipse cx="-73" cy="6" rx="12" ry="17" fill={YOU.skinDark} />
      <ellipse cx="73" cy="6" rx="12" ry="17" fill={YOU.skinDark} />
      <path d="M-70 -26 C-70 -84 70 -84 70 -26 C72 14 64 48 44 66 C24 84 -24 84 -44 66 C-64 48 -72 14 -70 -26 Z" fill={YOU.skin} />
      {/* he has not shaved */}
      <path d="M-62 26 C-52 40 -36 28 -22 32 C-8 26 8 26 22 32 C36 28 52 40 62 26 C58 48 52 60 44 66 C24 84 -24 84 -44 66 C-52 60 -58 48 -62 26 Z" fill="#8d6449" opacity="0.42" />
      <path d="M-76 -8 L-90 -40 L-74 -44 L-88 -78 L-58 -72 L-52 -112 L-26 -84 L-4 -122 L14 -86 L46 -110 L48 -76 L82 -84 L72 -48 L90 -34 L74 -8 C70 -32 56 -46 38 -52 C14 -40 -26 -38 -46 -50 C-60 -42 -70 -30 -76 -8 Z" fill={YOU.hair} />
      <path d="M-44 -78 L-40 -92 M4 -92 L0 -104 M40 -84 L42 -96" stroke="#6b4e39" strokeWidth="5" strokeLinecap="round" />
      <path d="M-42 18 q12 8 25 1 M42 18 q-12 8 -25 1" stroke={YOU.skinDark} strokeWidth="4" fill="none" strokeLinecap="round" />
      <g className="oc-ease" style={shift(look[0], look[1])}>
        <g className="oc-blink oc-blink-late">
          <circle cx="-28" cy="2" r="7.4" fill={INK} />
          <circle cx="28" cy="2" r="7.4" fill={INK} />
        </g>
      </g>
      <g className="oc-ease" style={shift(0, brow)}>
        <path d="M-43 -20 C-36 -28 -22 -27 -14 -21" stroke={INK} strokeWidth="6.4" fill="none" strokeLinecap="round" />
        <path d="M43 -20 C36 -28 22 -27 14 -21" stroke={INK} strokeWidth="6.4" fill="none" strokeLinecap="round" />
      </g>
      <path d="M2 8 C-7 24 -6 32 5 33" stroke={YOU.skinDark} strokeWidth="5" fill="none" strokeLinecap="round" />
      <YourMouth doing={doing} />
    </g>
  )
}

function YourMouth({ doing }: { doing: YouDo }) {
  const line = { stroke: INK, strokeWidth: 5, fill: 'none', strokeLinecap: 'round' } as const
  switch (doing) {
    case 'caught':
      return <path d="M-18 52 H18 M-8 46 V58 M8 46 V58" {...line} strokeWidth={4.6} />
    case 'watching':
      return <ellipse cx="-2" cy="53" rx="7.5" ry="6" fill={INK} />
    case 'relieved':
      return <path d="M-20 47 C-12 62 12 62 20 47 Z" {...line} fill="#fff" />
    case 'sunk':
      return <path d="M-14 58 C-6 48 8 48 15 58" {...line} />
    default:
      return <path d="M-15 52 C-6 49 8 50 15 54" {...line} />
  }
}
const TERRY: readonly (readonly [number, number])[] = [
  [-120, 150], [-138, 178], [-110, 186], [-128, 208], [-146, 226], [-92, 204], [-100, 228], [120, 150], [138, 178], [110, 186], [128, 208], [146, 226], [92, 204], [100, 228],
]
