// The laundry room in the basement of The Halcyon at Fogbottom, 0 to 120 paces: the foot of the stairwell, a
// folding table under the lost-sock board, a vending machine (an energy drink and a protein bar, and two slots of
// things long gone), washers and dryers with one mid-cycle, the boiler, pipes, and one strip light that flickers a
// little. Two windows at street level let in the hour.
//
// (user, 2026-11-28) "a lot of it is just him being in his apartment complex."
//
// Drawn in world px (x = paces * PX_PER_PACE), one screen wide, so the camera never moves. `children` go between
// the room and the strip light's glow; put the avatar at x = paces * PX_PER_PACE with its feet on GROUND_Y.
import { memo, useMemo } from 'react'
import { mixColor } from '../shell/model'
import {
  BRASS,
  BuildingPatterns,
  FitText,
  GROUND_Y,
  PERSON_H,
  PX_PER_PACE,
  RoomFrame,
  Shade,
  Stairs,
  TextBlock,
  VIEW,
  WALL_BASE,
  cameraPx,
  lightAt,
  useIds,
} from './building'
import type { RoomProps } from './building'

export { GROUND_Y, PERSON_H, PX_PER_PACE, VIEW, WALL_BASE }

/** The laundry room's walkable length, paces (world.md). */
export const LAUNDRY_LEN = 120
/** Where each spot is, paces from the left end (world.md). */
export const LAUNDRY_SPOTS = { stairs: 20, vending: 60, washers: 95 } as const
export type LaundrySpot = keyof typeof LAUNDRY_SPOTS
const WORLD_L = -120
const WORLD_R = LAUNDRY_LEN * PX_PER_PACE + 120
/** The laundry room's drawing, px: its left edge in world x, and its size (one view wide). */
export const LAUNDRY_SIZE = { x: WORLD_L, w: WORLD_R - WORLD_L, h: VIEW.h } as const
/** The machines, px: where the row of washers and dryers runs, and the middle of the one mid-cycle. For an errand spot. */
export const LAUNDRY_MACHINES = { x0: 712, x1: 1152, busy: 822 } as const

/** The camera for a player at `x` paces. The room is one view wide, so it is always the room's middle. In paces. */
export function laundryCamera(x: number): number {
  return cameraPx(x, WORLD_L, WORLD_R) / PX_PER_PACE
}

/** One slot of the vending machine, in the writers' shape. What the slot shows is drawn from its label. */
export interface VendSlot {
  label: string
  soldOut?: boolean
  /** Drawn at the label's end when given. */
  price?: string
}

/** What a slot holds, read from its label, so the drawing follows the content and not the row. */
export type VendItem = 'can' | 'bar' | 'bag'

export function vendItem(label: string): VendItem {
  if (/\b(bar|chocolate|candy|granola|cookie)s?\b/i.test(label)) return 'bar'
  if (/\b(drink|soda|cola|pop|energy|matcha|tea|coffee|water|juice|can|canned|seltzer)\b/i.test(label)) return 'can'
  return 'bag'
}

/** The laundry room's writing, so the building's writers can replace it. At most eight words a line. */
export interface LaundrySigns {
  laundryRules: [string, string, string, string]
  lostSockBoard: [string, string, string]
  /** Four slots: the energy drink and the protein bar among them. */
  vendingLabels: [VendSlot, VendSlot, VendSlot, VendSlot]
  /** The note on the machine that is running. */
  busyNote: string
}

/** The writers' words (the writers' draft street.final.json, `scenery`) and one of the room's own. */
export const LAUNDRY_SIGNS: LaundrySigns = {
  laundryRules: [
    'Remove laundry promptly. Promptly means minutes, 5C.',
    'No pets in the dryers. Even willing ones.',
    'Do not wash anything that hums.',
    'Lost socks go on the board. Grief, elsewhere.',
  ],
  lostSockBoard: [
    'LOST: one argyle. Its partner is inconsolable.',
    'FOUND: tiny sock, slightly chewed. Moose?',
    'LEFT SOCK seeks right sock. Midnight. Come alone.',
  ],
  vendingLabels: [
    { label: 'ENERGY DRINK · Flavor: Blue', soldOut: false },
    { label: 'MATCHA, CANNED', soldOut: true },
    { label: 'PROTEIN BAR · Compliance Training flavor', soldOut: false },
    { label: 'EXACT CHANGE', soldOut: true },
  ],
  busyNote: 'IN USE. Do not touch. I will know.',
}

export interface LaundrySceneProps extends RoomProps {
  signs?: Partial<LaundrySigns>
}

export function LaundryScene({ minute, cameraX, signs, children }: LaundrySceneProps) {
  const light = lightAt(minute)
  const text = useMemo(() => ({ ...LAUNDRY_SIGNS, ...signs }), [signs])
  return (
    <RoomFrame
      className="bw-laundry"
      label="The laundry room in the basement: the stairs up, a folding table under a board of lost socks, a vending machine, washers and dryers with one running, the boiler"
      worldL={WORLD_L}
      worldR={WORLD_R}
      cameraX={cameraX}
      room={<LaundryRoom minute={light.minute} text={text} />}
      front={<StripGlow minute={light.minute} />}
    >
      {children}
    </RoomFrame>
  )
}

const LaundryRoom = memo(function LaundryRoom({ minute, text }: { minute: number; text: LaundrySigns }) {
  const id = useIds()
  const l = lightAt(minute)
  // Down the window wells: pale sun in the morning, the low orange sun at dusk, the street lamp at night.
  const sun = mixColor('#ffe6b0', '#ff8a4a', l.dusk)
  const sunA = Math.min(1, l.daylight + 0.7 * l.dusk)
  return (
    <g>
      <defs>
        <BuildingPatterns id={id} />
        <pattern id={id('block')} width="48" height="24" patternUnits="userSpaceOnUse">
          <rect width="48" height="24" fill="#c2ab80" />
          <rect x="3" y="3" width="20" height="6" fill="#cbb68c" opacity="0.7" />
          <path d="M0 0.5 H48 M0 12.5 H48 M0.5 0 V12 M24.5 12 V24" stroke="#a48c62" strokeWidth="1.6" />
        </pattern>
        <pattern id={id('block-low')} width="48" height="24" patternUnits="userSpaceOnUse">
          <rect width="48" height="24" fill="#6e2a35" />
          <path d="M0 0.5 H48 M0 12.5 H48 M0.5 0 V12 M24.5 12 V24" stroke="#58202a" strokeWidth="1.6" />
        </pattern>
        <pattern id={id('concrete')} width="120" height="60" patternUnits="userSpaceOnUse">
          <rect width="120" height="60" fill="#6f625a" />
          <ellipse cx="30" cy="18" rx="22" ry="6" fill="#77695f" />
          <ellipse cx="90" cy="44" rx="18" ry="5" fill="#665950" />
          <circle cx="70" cy="12" r="1.4" fill="#574b44" />
          <circle cx="12" cy="46" r="1.2" fill="#574b44" />
          <path d="M0 59.5 H120" stroke="#5c5049" strokeWidth="1.2" />
        </pattern>
        <linearGradient id={id('tube')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4fbff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f4fbff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('window')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={l.sky.top} />
          <stop offset="1" stopColor={l.sky.low} />
        </linearGradient>
        <linearGradient id={id('shaft')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sun} stopOpacity="0.45" />
          <stop offset="1" stopColor={sun} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('lamp')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb547" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ffb547" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id('dusk')}>
          <stop offset="0" stopColor="#ff9a5a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff9a5a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('vend')}>
          <stop offset="0" stopColor="#dff1ff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#dff1ff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* the walls: painted block, burgundy below the line like the hallway's carpet */}
      <rect x={WORLD_L} y="0" width={WORLD_R - WORLD_L} height="470" fill={`url(#${id('block')})`} />
      <rect x={WORLD_L} y="470" width={WORLD_R - WORLD_L} height={WALL_BASE - 470} fill={`url(#${id('block-low')})`} />
      <rect x={WORLD_L} y="462" width={WORLD_R - WORLD_L} height="9" fill="#b48d55" />
      <rect x={WORLD_L} y="590" width={WORLD_R - WORLD_L} height="10" fill="#3e1820" />
      <rect x={WORLD_L} y={WALL_BASE} width={WORLD_R - WORLD_L} height={VIEW.h - WALL_BASE} fill={`url(#${id('concrete')})`} />
      <rect x={WORLD_L} y={WALL_BASE} width={WORLD_R - WORLD_L} height="14" fill="#1a0f14" opacity="0.35" />
      <rect x={WORLD_L} y={WALL_BASE} width={WORLD_R - WORLD_L} height={VIEW.h - WALL_BASE} fill={`url(#${id('shade-down')})`} />
      {/* the building's stencil, from when the basement was a shelter for something */}
      <text x="1112" y="310" className="bw-t-stencil" textAnchor="middle" fill="#a48c62" opacity="0.6" style={{ fontSize: 48 }}>
        B
      </text>

      <Ceiling />
      <StreetWindow x={880} id={id} night={l.night} daylight={l.daylight} dusk={l.dusk} />
      <StreetWindow x={380} id={id} night={l.night} daylight={l.daylight} dusk={l.dusk} small />

      <Sink />
      <FuseBox />
      <Stairs x={LAUNDRY_SPOTS.stairs * PX_PER_PACE} here="laundry" id={id} />
      <SockBoard notes={text.lostSockBoard} />
      <FoldingTable />
      <Vending slots={text.vendingLabels} id={id} />
      <Rules lines={text.laundryRules} />
      <Machines note={text.busyNote} drumId={id('drum')} />
      <Boiler />
      <FloorThings />

      {/* the hour: daylight down the window wells by day; at night only the strip light and the machine */}
      {sunA > 0 && (
        <g className="bw-screen" opacity={sunA}>
          <path d={`M884 214 h116 L${860 - 120 * l.dusk} 600 H${700 - 140 * l.dusk} Z`} fill={`url(#${id('shaft')})`} />
          <path d={`M384 210 h76 L${360 - 90 * l.dusk} 600 H${270 - 100 * l.dusk} Z`} fill={`url(#${id('shaft')})`} opacity="0.7" />
          <ellipse cx="760" cy="260" rx="620" ry="320" fill={`url(#${id('dusk')})`} opacity={l.dusk} />
        </g>
      )}
      {/* the whole room takes the hour's colour from the windows: cool by day, orange at dusk */}
      <rect x={WORLD_L} y="0" width={WORLD_R - WORLD_L} height={VIEW.h} fill="#e6f0ff" opacity={0.08 * l.daylight * (1 - l.dusk)} className="bw-screen" />
      <rect x={WORLD_L} y="0" width={WORLD_R - WORLD_L} height={VIEW.h} fill="#ffb98a" opacity={0.5 * l.dusk} className="bw-multiply" />
      {l.night > 0.05 && (
        <g className="bw-screen" opacity={l.night}>
          <path d="M960 214 h40 L920 600 H800 Z" fill={`url(#${id('lamp')})`} />
        </g>
      )}
      <Shade
        id={id}
        x0={WORLD_L}
        x1={WORLD_R}
        pools={[[640, 300, 520, 460], [600, 460, 220, 260], [1240, 560, 140, 120]]}
        color="#1a1030"
        opacity={0.22 + 0.22 * l.night}
      />
    </g>
  )
})

/** The strip light's cold glow over the room and anyone in it, flickering a little. */
const StripGlow = memo(function StripGlow({ minute }: { minute: number }) {
  const id = useIds()
  const l = lightAt(minute)
  return (
    <g className="bw-screen">
      <defs>
        <radialGradient id={id('strip')}>
          <stop offset="0" stopColor="#e8f6ff" stopOpacity="0.4" />
          <stop offset="1" stopColor="#e8f6ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="bw-flicker">
        <ellipse cx="640" cy="300" rx="560" ry="360" fill={`url(#${id('strip')})`} opacity={0.6 + 0.3 * l.night} />
      </g>
    </g>
  )
})

// ---------- the room's parts ----------

function Ceiling() {
  return (
    <g>
      <rect x={WORLD_L} y="0" width={WORLD_R - WORLD_L} height="66" fill="#3a3036" />
      {Array.from({ length: 13 }, (_, i) => (
        <g key={i}>
          <rect x={WORLD_L + 20 + i * 120} y="0" width="26" height="92" fill="#2e262b" />
          <rect x={WORLD_L + 20 + i * 120} y="86" width="26" height="6" fill="#241d21" />
        </g>
      ))}
      <rect x={WORLD_L} y="62" width={WORLD_R - WORLD_L} height="6" fill="#241d21" />
      {/* the duct and the pipes */}
      <rect x={WORLD_L} y="96" width="740" height="36" fill="#9aa0a8" />
      <rect x={WORLD_L} y="96" width="740" height="7" fill="#b9bec5" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={WORLD_L + 60 + i * 100} y="96" width="4" height="36" fill="#7c828a" />
      ))}
      <path d={`M620 132 v18 h-30 v-18`} fill="#9aa0a8" />
      <rect x={WORLD_L} y="140" width={WORLD_R - WORLD_L} height="12" fill="#b0674a" />
      <rect x={WORLD_L} y="140" width={WORLD_R - WORLD_L} height="3" fill="#d08a68" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={WORLD_L + 40 + i * 124} y="136" width="10" height="20" rx="2" fill="#8a4e36" />
      ))}
      <rect x="760" y="104" width={WORLD_R - 760} height="22" fill="#e8e0d0" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={780 + i * 64} y="104" width="8" height="22" fill="#c9bfa9" />
      ))}
      <path d="M740 114 h20" stroke="#7c828a" strokeWidth="12" />
      {/* a valve with a tag that says nothing useful */}
      <g>
        <rect x="470" y="152" width="6" height="16" fill="#8a4e36" />
        <circle cx="473" cy="176" r="11" fill="none" stroke="#c0442f" strokeWidth="4" />
        <path d="M462 176 h22 M473 165 v22" stroke="#c0442f" strokeWidth="2.4" />
        <path d="M484 180 l14 12" stroke="#8a7a5a" strokeWidth="1" />
        <rect x="492" y="190" width="18" height="12" fill="#ffe066" transform="rotate(14 501 196)" />
      </g>
      {/* the strip light */}
      <g>
        <path d="M520 152 v34 M760 152 v34" stroke="#4a4a54" strokeWidth="2" strokeDasharray="3 2" />
        <rect x="506" y="186" width="268" height="14" rx="3" fill="#6b6f78" />
        <rect x="514" y="198" width="252" height="8" rx="4" fill="#f4fbff" className="bw-flicker" />
        <rect x="690" y="198" width="40" height="8" rx="4" fill="#cfd8e0" />
      </g>
    </g>
  )
}

function StreetWindow({ x, id, night, daylight, dusk, small = false }: { x: number; id: (name: string) => string; night: number; daylight: number; dusk: number; small?: boolean }) {
  const w = small ? 80 : 124
  const top = 156
  const h = 58
  const walk = mixColor(mixColor('#b9b2a6', '#c99a80', dusk), '#2e2a36', night)
  return (
    <g>
      <rect x={x - 8} y={top - 8} width={w + 16} height={h + 16} fill="#3a3036" />
      <rect x={x} y={top} width={w} height={h} fill={`url(#${id('window')})`} />
      {/* the street at eye level: the kerb, a weed, a lamp's foot */}
      <rect x={x} y={top + h - 18} width={w} height="18" fill={walk} />
      <rect x={x} y={top + h - 18} width={w} height="3" fill={mixColor('#d8d2c4', '#4a4654', night)} />
      {!small && (
        <g>
          <path d={`M${x + 22} ${top + h - 18} q-4 -14 4 -22 M${x + 24} ${top + h - 18} q8 -10 4 -20`} stroke="#4f8a4e" strokeWidth="2.4" fill="none" />
          <rect x={x + 92} y={top} width="8" height={h - 18} fill="#26222c" />
          <rect x={x + 86} y={top + h - 22} width="20" height="6" fill="#26222c" />
          {night > 0.3 && <ellipse cx={x + 96} cy={top + 4} rx="40" ry="30" fill={`url(#${id('amber')})`} opacity={night} />}
        </g>
      )}
      <rect x={x} y={top} width={w} height={h} fill="#fff" opacity={0.08 + 0.12 * daylight} />
      {/* bars, and the wire in the glass */}
      {Array.from({ length: small ? 3 : 5 }, (_, i) => (
        <rect key={i} x={x + ((i + 1) * w) / (small ? 4 : 6) - 2} y={top} width="4" height={h} fill="#26222c" />
      ))}
      <rect x={x - 8} y={top + h + 6} width={w + 16} height="6" fill="#8a7a62" />
    </g>
  )
}

function Sink() {
  return (
    <g>
      <rect x="-104" y="470" width="94" height="58" rx="4" fill="#d6d2c8" />
      <rect x="-104" y="470" width="94" height="8" rx="3" fill="#ebe7de" />
      <path d="M-98 528 l-4 72 M-16 528 l4 72" stroke="#9aa0a8" strokeWidth="6" />
      <path d="M-60 470 v-40 h22 v10" stroke="#9aa0a8" strokeWidth="6" fill="none" />
      <circle cx="-50" cy="430" r="6" fill="#c0442f" />
      {/* a mop that lives here */}
      <path d="M8 330 L-16 590" stroke="#c9a46a" strokeWidth="5" />
      <path d="M-30 586 q8 -30 20 0 l8 14 h-38z" fill="#efe3c4" />
      <path d="M-46 600 v-30 h52 v30z" fill="#ffd23f" />
      <rect x="-50" y="566" width="60" height="6" rx="2" fill="#e0a92a" />
    </g>
  )
}

function FuseBox() {
  return (
    <g>
      <rect x="30" y="268" width="62" height="86" rx="3" fill="#8a8f98" />
      <rect x="34" y="272" width="54" height="78" rx="2" fill="none" stroke="#6b7078" strokeWidth="2" />
      <rect x="80" y="300" width="5" height="18" rx="2" fill="#4a4a54" />
      <path d="M61 290 l-8 16 h7 l-4 14 l12 -20 h-7 l5 -10z" fill="#ffd23f" stroke="#26222c" strokeWidth="1.2" />
      <path d="M92 300 h12 v-160" stroke="#6b7078" strokeWidth="5" fill="none" />
      <g transform="rotate(-3 61 344)">
        <rect x="28" y="331" width="66" height="24" fill="#fbfaf6" />
        <text x="62" y="342" className="bw-t-notice" textAnchor="middle" fill="#b3261e" style={{ fontSize: 7.4 }}>
          4E ONLY
        </text>
        <text x="62" y="350" className="bw-t-note" textAnchor="middle" fill="#333" style={{ fontSize: 6.4 }}>
          (by order of 4E)
        </text>
      </g>
    </g>
  )
}

function SockBoard({ notes }: { notes: LaundrySigns['lostSockBoard'] }) {
  const socks: [number, number, string, string, number][] = [
    [312, 286, '#e05a5a', '#fff2dc', -8],
    [346, 280, '#5e9fc4', '#efe3c4', 6],
    [380, 290, '#efe3c4', '#c0442f', -4],
    [414, 282, '#86c86e', '#2f6a3a', 10],
    [448, 288, '#b49bff', '#ffd166', -6],
  ]
  return (
    <g>
      <rect x="294" y="236" width="196" height="214" rx="4" fill="#a3743f" />
      <rect x="301" y="243" width="182" height="200" fill="#c99a62" />
      <rect x="342" y="226" width="100" height="22" rx="3" fill={BRASS} />
      <text x="392" y="242" className="bw-t-plaque" textAnchor="middle" style={{ fontSize: 10.5 }}>
        LOST SOCKS
      </text>
      {socks.map(([x, y, c, stripe, r], i) => (
        <g key={i} transform={`rotate(${r} ${x + 12} ${y})`}>
          <path d={`M${x} ${y} h20 v40 q0 12 12 14 q8 2 8 10 q0 8 -14 6 q-26 -2 -26 -26z`} fill={c} />
          <rect x={x} y={y} width="20" height="7" fill={stripe} />
          {i === 2 && <path d={`M${x + 2} ${y + 14} l8 8 l8 -8 M${x + 2} ${y + 30} l8 8 l8 -8`} stroke="#c0442f" strokeWidth="2" fill="none" />}
          {i === 4 && <path d={`M${x} ${y + 18} h20 M${x} ${y + 28} h20`} stroke={stripe} strokeWidth="3" />}
          <circle cx={x + 10} cy={y + 3} r="2.4" fill="#c0442f" />
        </g>
      ))}
      {notes.map((n, i) => {
        const x = 306 + i * 60
        return (
          <g key={i} transform={`rotate(${[-3, 2, -1][i]} ${x + 28} 400)`}>
            <rect x={x} y="368" width="56" height="66" fill={['#fbfaf6', '#ffe066', '#dfe9ff'][i]} />
            <TextBlock x={x + 28} y={381} w={50} text={n} size={8} maxLines={5} lead={1.16} className={i === 1 ? 'bw-t-hand' : 'bw-t-note'} fill="#2b2433" />
            <circle cx={x + 28} cy="371" r="2.4" fill={['#3a8fd6', '#c0442f', '#3e8f5e'][i]} />
          </g>
        )
      })}
    </g>
  )
}

function FoldingTable() {
  return (
    <g>
      <ellipse cx="392" cy="610" rx="110" ry="6" fill="#1a0f14" opacity="0.3" />
      <path d="M302 516 L346 604 M346 516 L302 604 M440 516 L484 604 M484 516 L440 604" stroke="#6b7078" strokeWidth="4" />
      <rect x="290" y="506" width="206" height="12" rx="3" fill="#d8d2c4" />
      <rect x="290" y="516" width="206" height="4" fill="#a8a294" />
      {/* folded stacks, a basket, the soap */}
      {[
        ['#5e9fc4', 488],
        ['#efe3c4', 478],
        ['#c0442f', 468],
      ].map(([c, y], i) => (
        <rect key={i} x={304 + i * 2} y={y as number} width="54" height="10" rx="3" fill={c as string} />
      ))}
      <rect x="306" y="458" width="50" height="10" rx="3" fill="#86c86e" />
      <path d="M372 506 l6 -46 h70 l6 46z" fill="#e8e0d0" />
      <path d="M378 460 h70" stroke="#c9bfa9" strokeWidth="4" />
      {[470, 482, 494].map((y) => (
        <path key={y} d={`M378 ${y} h70`} stroke="#c9bfa9" strokeWidth="1.5" />
      ))}
      <path d="M380 462 q10 -18 26 -10 q14 -14 30 -2 q12 -6 10 12z" fill="#b49bff" />
      <path d="M392 456 q8 -6 16 0" stroke="#fff2dc" strokeWidth="3" fill="none" />
      <g>
        <path d="M458 506 v-40 q0 -6 6 -6 h18 q6 0 6 6 v40z" fill="#ff8a3d" />
        <rect x="468" y="450" width="12" height="10" rx="2" fill="#2f6fcf" />
        <rect x="462" y="476" width="22" height="16" rx="2" fill="#fff2dc" />
        <text x="473" y="487" className="bw-t-label" textAnchor="middle" fill="#c0442f" style={{ fontSize: 6.4 }}>
          SUDS
        </text>
      </g>
      {/* one sock, on the floor, alone */}
      <path d="M318 614 h14 v-4 q6 -2 10 4 q4 6 -4 8 h-20z" fill="#f2b45a" />
    </g>
  )
}

// The vending machine, centred on the vending spot: wide enough for a two-line label of eight words per slot.
const VEND = { x0: 508, x1: 692, top: 300, row: 54 } as const

const CAN_PAINT: [RegExp, string, string][] = [
  [/blue|energy/i, '#2f6fcf', '#7cf5c8'],
  [/matcha|green|tea/i, '#5e9a4e', '#efe3c4'],
]

/** What is behind the glass in one slot, drawn from what the label says it is. */
function SlotItems({ slot, x, y }: { slot: VendSlot; x: number; y: number }) {
  if (slot.soldOut) {
    return (
      <g data-item="none">
        <path d={`M${x + 4} ${y + 22} q6 -10 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0`} stroke="#9aa0a8" strokeWidth="2" fill="none" />
        <g transform={`rotate(-4 ${x + 62} ${y + 17})`}>
          <rect x={x + 28} y={y + 9} width="68" height="17" rx="2" fill="#b3261e" />
          <text x={x + 62} y={y + 21.4} className="bw-t-notice" textAnchor="middle" fill="#fff" style={{ fontSize: 10 }}>
            SOLD OUT
          </text>
        </g>
      </g>
    )
  }
  const kind = vendItem(slot.label)
  if (kind === 'can') {
    const [, body, mark] = CAN_PAINT.find(([re]) => re.test(slot.label)) ?? [null, '#c0442f', '#fff2dc']
    return (
      <g data-item="can">
        {[0, 1, 2, 3, 4].map((k) => (
          <g key={k}>
            <rect x={x + 4 + k * 24} y={y + 2} width="17" height="26" rx="3" fill={body} />
            <rect x={x + 4 + k * 24} y={y + 2} width="17" height="4" rx="2" fill="#c9d1e0" />
            <rect x={x + 6 + k * 24} y={y + 8} width="3" height="18" rx="1.5" fill="#fff" opacity="0.25" />
            <path d={`M${x + 10 + k * 24} ${y + 23} l5 -9 l-1 6 h4 l-5 9 l1 -6z`} fill={mark} />
          </g>
        ))}
      </g>
    )
  }
  if (kind === 'bar') {
    return (
      <g data-item="bar">
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <rect x={x + 4 + k * 30} y={y + 14} width="26" height="14" rx="2" fill="#c9a14f" />
            <rect x={x + 11 + k * 30} y={y + 14} width="12" height="14" fill="#1b2f55" />
          </g>
        ))}
        {/* one, stuck, hanging off the end of its coil */}
        <g transform={`rotate(-28 ${x + 106} ${y + 22})`}>
          <rect x={x + 94} y={y + 14} width="26" height="14" rx="2" fill="#c9a14f" />
          <rect x={x + 101} y={y + 14} width="12" height="14" fill="#1b2f55" />
        </g>
      </g>
    )
  }
  return (
    <g data-item="bag">
      {[0, 1, 2, 3].map((k) => (
        <path key={k} d={`M${x + 4 + k * 30} ${y + 28} q-2 -12 1 -24 h24 q3 12 1 24z`} fill={['#ff8a3d', '#ffd23f', '#86c86e', '#ff8a3d'][k]} />
      ))}
    </g>
  )
}

function Vending({ slots, id }: { slots: LaundrySigns['vendingLabels']; id: (name: string) => string }) {
  const { x0, x1, top, row } = VEND
  const cx = (x0 + x1) / 2
  const glassL = x0 + 8
  const glassW = 128
  return (
    <g>
      <ellipse cx={cx} cy="560" rx="220" ry="210" fill={`url(#${id('vend')})`} className="bw-screen" />
      <ellipse cx={cx} cy="610" rx="104" ry="7" fill="#1a0f14" opacity="0.4" />
      <rect x={x0} y={top} width={x1 - x0} height={WALL_BASE + 6 - top} rx="6" fill="#2a3a5c" />
      <rect x={x0} y={top} width="10" height={WALL_BASE + 6 - top} rx="4" fill="#3a4e78" />
      <rect x={x0 + 6} y={top + 6} width={x1 - x0 - 12} height="42" rx="3" fill="#ff5d8f" />
      <FitText x={cx} y={top + 32} w={150} size={21} className="bw-t-big" fill="#fff2dc" em={0.66}>
        NIBBLETRON
      </FitText>
      <text x={cx} y={top + 44} className="bw-t-label" textAnchor="middle" fill="#3a1020" style={{ fontSize: 6.8, letterSpacing: '0.18em' }}>
        BY BUILDING POLICY
      </text>
      {/* the glass, lit from inside */}
      <rect x={glassL} y={top + 56} width={glassW} height={4 * row} fill="#dff1ff" />
      <rect x={glassL} y={top + 56} width={glassW} height={4 * row} fill="#9fc3e0" opacity="0.35" />
      {slots.map((slot, r) => {
        const y = top + 56 + r * row
        return (
          <g key={r}>
            <SlotItems slot={slot} x={glassL} y={y} />
            {/* the coil, the label on the shelf's lip, the shelf */}
            <rect x={glassL} y={y + 30} width={glassW} height="4" fill="#6b7078" />
            <rect x={glassL + 2} y={y + 34} width={glassW - 4} height="18" fill={slot.soldOut ? '#26222c' : '#fbfaf6'} />
            <rect x={glassL} y={y + 52} width={glassW} height="3" fill="#4a5060" />
            <TextBlock
              x={glassL + 5}
              y={y + 41.4}
              w={slot.price ? glassW - 34 : glassW - 10}
              text={slot.label}
              size={7.2}
              maxLines={2}
              lead={1.1}
              anchor="start"
              className="bw-t-label"
              fill={slot.soldOut ? '#ff8a93' : '#26222c'}
              em={0.64}
            />
            {slot.price && (
              <text x={glassL + glassW - 5} y={y + 47} className="bw-t-label" textAnchor="end" fill={slot.soldOut ? '#9aa0a8' : '#b3261e'} style={{ fontSize: 8.4 }}>
                {slot.price}
              </text>
            )}
          </g>
        )
      })}
      <path d={`M${glassL + 4} ${top + 62} l30 0 l-34 130z`} fill="#fff" opacity="0.28" />
      {/* the buttons, the coins, the slot it all falls into */}
      <rect x={x0 + 142} y={top + 56} width="30" height="22" fill="#0d1b2e" />
      <text x={x0 + 157} y={top + 71} className="bw-t-label" textAnchor="middle" fill="#7cf5c8" style={{ fontSize: 8.4 }}>
        $0
      </text>
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <rect x={x0 + 144} y={top + 86 + k * 14} width="11" height="10" rx="2" fill="#c9cdd3" />
          <rect x={x0 + 159} y={top + 86 + k * 14} width="11" height="10" rx="2" fill="#c9cdd3" />
        </g>
      ))}
      <rect x={x0 + 150} y={top + 148} width="14" height="20" rx="2" fill="#6b7078" />
      <rect x={x0 + 155} y={top + 151} width="4" height="12" rx="1" fill="#26222c" />
      <rect x={x0 + 146} y={top + 176} width="22" height="10" rx="2" fill="#26222c" />
      <g transform={`rotate(-4 ${x0 + 158} ${top + 222})`}>
        <rect x={x0 + 134} y={top + 198} width="48" height="46" fill="#ffe066" />
        <text x={x0 + 158} y={top + 212} className="bw-t-notice" textAnchor="middle" fill="#3a2419" style={{ fontSize: 8 }}>
          DO NOT
        </text>
        <text x={x0 + 158} y={top + 223} className="bw-t-notice" textAnchor="middle" fill="#3a2419" style={{ fontSize: 8 }}>
          SHAKE
        </text>
        <text x={x0 + 158} y={top + 236} className="bw-t-hand" textAnchor="middle" fill="#b3261e" style={{ fontSize: 7 }}>
          it knows
        </text>
      </g>
      <rect x={glassL + 4} y={top + 4 * row + 62} width={glassW - 8} height="24" rx="3" fill="#1a2440" />
      <rect x={glassL + 8} y={top + 4 * row + 66} width={glassW - 16} height="6" rx="2" fill="#3a4e78" />
      <text x={glassL + glassW / 2} y={top + 4 * row + 82} className="bw-t-label" textAnchor="middle" fill="#9fb8d8" style={{ fontSize: 6.8 }}>
        PUSH
      </text>
      <rect x={x0 + 2} y={WALL_BASE + 2} width={x1 - x0 - 4} height="6" fill="#1a1420" />
    </g>
  )
}

function Rules({ lines }: { lines: LaundrySigns['laundryRules'] }) {
  return (
    <g>
      <rect x="700" y="212" width="168" height="130" rx="2" fill="#fbfaf6" />
      <rect x="700" y="212" width="168" height="20" fill="#1b2f55" />
      <text x="784" y="226" className="bw-t-notice" textAnchor="middle" fill="#fff" style={{ fontSize: 10 }}>
        LAUNDRY RULES
      </text>
      {lines.map((line, i) => (
        <g key={i}>
          <text x="707" y={247 + i * 25} className="bw-t-notice" fill="#b3261e" style={{ fontSize: 8.6 }}>
            {i + 1}.
          </text>
          <TextBlock x={718} y={247 + i * 25} w={144} text={line} size={8.2} maxLines={2} lead={1.1} anchor="start" className="bw-t-note" fill="#2b2433" em={0.56} />
        </g>
      ))}
      {[706, 862].map((x) => (
        <circle key={x} cx={x} cy="218" r="2" fill="#6b7078" />
      ))}
    </g>
  )
}

function Washer({ x, top, kind, busy, broken, drumId }: { x: number; top: number; kind: 'washer' | 'dryer'; busy?: boolean; broken?: boolean; drumId?: string }) {
  const w = 104
  const h = 124
  const cx = x + w / 2
  const cy = top + 70
  const body = kind === 'washer' ? '#e8e4dc' : '#ddd8ce'
  return (
    <g className={busy ? 'bw-shudder' : undefined}>
      <rect x={x} y={top} width={w} height={h} rx="5" fill={body} />
      <rect x={x} y={top} width="8" height={h} rx="4" fill="#cfc9bd" />
      <rect x={x + 4} y={top + 4} width={w - 8} height="22" rx="3" fill="#c9c2b4" />
      <rect x={x + 10} y={top + 10} width="22" height="10" rx="2" fill="#26222c" />
      {busy ? (
        <text x={x + 21} y={top + 18} className="bw-t-label" textAnchor="middle" fill="#7cf5c8" style={{ fontSize: 6.4 }}>
          SPIN
        </text>
      ) : (
        <text x={x + 21} y={top + 18} className="bw-t-label" textAnchor="middle" fill="#55505c" style={{ fontSize: 6.4 }}>
          {kind === 'washer' ? 'WASH' : 'DRY'}
        </text>
      )}
      <circle cx={x + 76} cy={top + 15} r="6" fill="#9aa0a8" />
      <rect x={x + 88} y={top + 9} width="8" height="12" rx="1.5" fill="#6b7078" />
      {/* the door */}
      <circle cx={cx} cy={cy} r="38" fill="#b9bec5" />
      <circle cx={cx} cy={cy} r="31" fill="#2a2a34" />
      {busy ? (
        <g>
          <clipPath id={drumId}>
            <circle cx={cx} cy={cy} r="30" />
          </clipPath>
          <g clipPath={`url(#${drumId})`}>
            <rect x={cx - 31} y={cy - 2} width="62" height="34" fill="#4a86ac" />
            <g className="bw-drum">
              <circle cx={cx} cy={cy} r="30" fill="none" />
              <path d={`M${cx - 22} ${cy - 8} q10 -14 24 -4 q-6 12 -24 4z`} fill="#c0442f" />
              <path d={`M${cx + 4} ${cy + 8} q14 -6 18 8 q-12 8 -18 -8z`} fill="#ffd23f" />
              <path d={`M${cx - 6} ${cy + 14} q-14 0 -16 -10 q12 -2 16 10z`} fill="#86c86e" />
              <path d={`M${cx + 6} ${cy - 20} q12 2 12 14 q-10 -2 -12 -14z`} fill="#fbfaf6" />
            </g>
            <g fill="#fbfaf6" opacity="0.85">
              <circle cx={cx - 14} cy={cy - 2} r="4" />
              <circle cx={cx - 4} cy={cy} r="3" />
              <circle cx={cx + 10} cy={cy - 3} r="5" />
              <circle cx={cx + 20} cy={cy} r="3" />
            </g>
          </g>
        </g>
      ) : (
        <path d={`M${cx - 20} ${cy + 18} q20 10 40 0 q-6 10 -20 10 q-14 0 -20 -10z`} fill={kind === 'dryer' ? '#55505c' : '#3a3a46'} />
      )}
      <path d={`M${cx - 18} ${cy - 20} a26 26 0 0 1 22 -8`} stroke="#fff" strokeWidth="3" opacity="0.35" fill="none" />
      <rect x={cx + 32} y={cy - 8} width="6" height="16" rx="2" fill="#9aa0a8" />
      {broken && (
        <g transform={`rotate(-12 ${cx} ${cy})`}>
          <rect x={cx - 46} y={cy - 6} width="92" height="13" fill="#ffd23f" />
          <text x={cx} y={cy + 4} className="bw-t-notice" textAnchor="middle" fill="#26222c" style={{ fontSize: 8.4 }}>
            OUT OF ORDER
          </text>
        </g>
      )}
    </g>
  )
}

function Machines({ note, drumId }: { note: string; drumId: string }) {
  const { x0 } = LAUNDRY_MACHINES
  return (
    <g>
      <ellipse cx="932" cy="612" rx="240" ry="7" fill="#1a0f14" opacity="0.35" />
      {[0, 1, 2, 3].map((i) => {
        const x = x0 + i * 110
        return (
          <g key={i}>
            <Washer x={x} top={344} kind="dryer" broken={i === 2} />
            <Washer x={x} top={474} kind="washer" busy={i === 1} drumId={drumId} />
            <text x={x + 44} y={363.5} className="bw-t-label" fill="#55505c" style={{ fontSize: 9 }}>
              {i + 1}
            </text>
          </g>
        )
      })}
      {/* the note on the one that is running, and somebody's basket on top */}
      <g transform="rotate(5 878 456)">
        <rect x="844" y="440" width="72" height="32" fill="#fbfaf6" />
        <TextBlock x={880} y={451} w={66} text={note} size={7.8} maxLines={3} lead={1.12} className="bw-t-hand" fill="#b3261e" />
      </g>
      <path d="M936 344 l6 -40 h74 l6 40z" fill="#5e9fc4" />
      <path d="M944 312 h70 M942 326 h74" stroke="#4a86ac" strokeWidth="3" />
      <path d="M946 306 q14 -16 30 -6 q16 -12 28 4z" fill="#fbfaf6" />
      <path d="M1100 344 q4 -10 14 -8 l8 8z" fill="#86c86e" />
    </g>
  )
}

function Boiler() {
  return (
    <g>
      {/* pipes up to the ceiling */}
      <path d="M1196 330 V150 M1268 330 V150" stroke="#b0674a" strokeWidth="12" />
      <path d="M1196 330 V150" stroke="#d08a68" strokeWidth="3" />
      <rect x="1186" y="226" width="20" height="10" rx="2" fill="#8a4e36" />
      <circle cx="1268" cy="250" r="12" fill="none" stroke="#c0442f" strokeWidth="4" />
      <path d="M1256 250 h24 M1268 238 v24" stroke="#c0442f" strokeWidth="2.4" />
      {/* the tank */}
      <rect x="1172" y="320" width="118" height="282" rx="16" fill="#7a8088" />
      <rect x="1172" y="320" width="22" height="282" rx="10" fill="#8f959d" />
      <rect x="1166" y="348" width="130" height="8" rx="3" fill="#5e636b" />
      <rect x="1166" y="560" width="130" height="8" rx="3" fill="#5e636b" />
      <g>
        <circle cx="1214" cy="400" r="15" fill="#f6eedb" stroke="#4a4a54" strokeWidth="3" />
        <path d="M1214 400 l8 -7" stroke="#c0442f" strokeWidth="2" />
        <circle cx="1252" cy="408" r="11" fill="#f6eedb" stroke="#4a4a54" strokeWidth="3" />
        <path d="M1252 408 l-6 -6" stroke="#2a1d16" strokeWidth="2" />
      </g>
      <rect x="1206" y="520" width="50" height="30" rx="3" fill="#26222c" />
      <ellipse cx="1231" cy="540" rx="14" ry="6" fill="#ff8a3d" opacity="0.9" />
      <ellipse cx="1231" cy="542" rx="9" ry="3.5" fill="#6ccbff" />
      <ellipse cx="1231" cy="560" rx="80" ry="40" fill="#ff8a3d" opacity="0.12" />
      <g transform="rotate(-2 1231 462)">
        <rect x="1196" y="440" width="70" height="44" fill="#fbfaf6" />
        <rect x="1196" y="440" width="70" height="14" fill="#b3261e" />
        <text x="1231" y="451" className="bw-t-notice" textAnchor="middle" fill="#fff" style={{ fontSize: 9 }}>
          BOILER
        </text>
        <text x="1231" y="466" className="bw-t-note" textAnchor="middle" fill="#2b2433" style={{ fontSize: 8 }}>
          Do not ask.
        </text>
        <text x="1231" y="478" className="bw-t-note" textAnchor="middle" fill="#6b6b6b" style={{ fontSize: 7 }}>
          It knows the date.
        </text>
      </g>
    </g>
  )
}

function FloorThings() {
  return (
    <g>
      {/* a rubber mat in front of the machines, a drain, a puddle that came from machine 2 */}
      <rect x="704" y="608" width="456" height="30" rx="3" fill="#3a3036" />
      {Array.from({ length: 22 }, (_, i) => (
        <rect key={i} x={712 + i * 20.5} y="612" width="12" height="22" rx="2" fill="#2e262b" />
      ))}
      <ellipse cx="1236" cy="700" rx="22" ry="7" fill="#4a3f3a" />
      <path d="M1220 700 h32 M1224 697 h24 M1224 703 h24" stroke="#77695f" strokeWidth="1.5" />
      <path d="M800 640 q60 -6 120 4 q40 12 -10 20 q-80 8 -120 -6 q-20 -10 10 -18z" fill="#8fb0c8" opacity="0.35" />
      {/* lint, from the dryers that work */}
      <g fill="#b8b0c4" opacity="0.8">
        <ellipse cx="736" cy="662" rx="9" ry="4" />
        <ellipse cx="1120" cy="668" rx="7" ry="3.4" />
        <ellipse cx="1140" cy="660" rx="5" ry="2.6" />
      </g>
      {/* a basket somebody left, a sock it dropped */}
      <g>
        <ellipse cx="470" cy="774" rx="64" ry="7" fill="#1a0f14" opacity="0.35" />
        <path d="M418 708 q24 -26 50 -10 q22 -20 54 2 q-4 -6 -8 8z" fill="#efe3c4" />
        <path d="M430 702 q16 -12 34 -6" stroke="#5e9fc4" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M470 700 q20 -16 40 -2" stroke="#c0442f" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M412 708 h116 l-10 64 h-96z" fill="#e8e0d0" />
        <path d="M412 708 h116" stroke="#c9bfa9" strokeWidth="5" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={426 + i * 16} y="722" width="8" height="38" rx="3" fill="#c9bfa9" />
        ))}
        <path d="M560 760 h16 v-5 q8 -2 12 5 q4 8 -6 10 h-22z" fill="#86c86e" />
        <path d="M560 760 h16" stroke="#2f6a3a" strokeWidth="3" />
      </g>
      {/* the detergent, knocked over, and what it did */}
      <g>
        <path d="M880 790 q-10 -16 40 -20 q70 -4 96 10 q20 14 -30 20 q-70 6 -106 -10z" fill="#5ec2e8" opacity="0.7" />
        <path d="M900 784 q30 -6 60 -2" stroke="#e8f8ff" strokeWidth="2" opacity="0.6" fill="none" />
        <g transform="rotate(-78 960 770)">
          <path d="M940 790 v-44 q0 -8 8 -8 h22 q8 0 8 8 v44z" fill="#ff8a3d" />
          <rect x="952" y="728" width="14" height="12" rx="2" fill="#2f6fcf" />
          <rect x="946" y="758" width="26" height="18" rx="2" fill="#fff2dc" />
        </g>
      </g>
      {/* a dryer sheet, for no reason */}
      <path d="M1160 772 l34 -6 l6 20 l-34 6z" fill="#f4f2fa" opacity="0.9" />
      {/* a laundry cart, parked in front, as they are */}
      <g>
        <ellipse cx="190" cy="790" rx="70" ry="6" fill="#1a0f14" opacity="0.35" />
        <path d="M130 704 h120 l-10 70 h-100z" fill="#9aa0a8" opacity="0.35" />
        <g stroke="#9aa0a8" strokeWidth="2.4">
          <path d="M130 704 h120 l-10 70 h-100z" fill="none" />
          {[150, 170, 190, 210, 230].map((x) => (
            <path key={x} d={`M${x} 704 l${(190 - x) * -0.08} 70`} />
          ))}
          <path d="M134 728 h112 M137 752 h106" />
        </g>
        <path d="M134 704 q20 -30 50 -14 q30 -20 60 6z" fill="#e8e0d0" />
        <path d="M150 700 q12 -10 26 -4" stroke="#c0442f" strokeWidth="4" fill="none" />
        <path d="M250 704 l20 -30 h16" stroke="#6b7078" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M146 774 v10 M234 774 v10" stroke="#6b7078" strokeWidth="3" />
        <circle cx="146" cy="788" r="6" fill="#26222c" />
        <circle cx="234" cy="788" r="6" fill="#26222c" />
      </g>
    </g>
  )
}
