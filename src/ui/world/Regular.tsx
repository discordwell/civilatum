// The building's three regulars (user, 2026-11-28: "The guy lives in an apartment complex. He can go by
// apartment neighbors and stuff."), drawn to be placed in any scene: the cryptographer on a stool beside the
// roof's chess table with her clock, the founder on the lobby couch with his laptop, the bodega owner leaning in
// his window. Built like the hallway's doorway figure (Door.tsx): the neighbour's Portrait for head and
// shoulders, flat shapes for the rest. The scene draws the furniture (stool, table, couch, window); this draws
// the person and what they carry.
//
// Figure units are the hallway's: a standing person is FIGURE_H tall with the feet on y = 296, centred on x = 65.
import { memo, useId } from 'react'
import { Portrait, shade } from '../hallway/Portrait'
import { REGULAR_LOOKS } from '../hallway/looks'
import type { Look, Mood, RegularWho } from '../hallway/looks'
import './Regular.css'

export type { RegularWho } from '../hallway/looks'
export const REGULARS: readonly RegularWho[] = ['cryptographer', 'founder', 'owner']

const INK = '#1e1622'
const FIGURE_H = 231
const FEET = 296
/** Where a seated regular's seat is, in figure units: the top of the stool or cushion. */
const SEAT = 250

/**
 * How high above the floor, as a share of `size`, the seated regulars sit (the top of the stool or the couch's
 * cushion) and where the cryptographer's clock stands (the chess table's top).
 */
export const REGULAR_HEIGHTS = { seat: (FEET - SEAT) / FIGURE_H, table: (FEET - 208) / FIGURE_H } as const

interface Frame {
  /** The drawing's box in figure units. */
  box: { x: number; y: number; w: number; h: number }
  /** The point that lands on (x, y): the floor under the seat, or the middle of the window sill. */
  anchor: { x: number; y: number }
}

const FRAMES: Record<RegularWho, Frame> = {
  cryptographer: { box: { x: -40, y: 40, w: 200, h: 262 }, anchor: { x: 65, y: FEET } },
  founder: { box: { x: -10, y: 40, w: 220, h: 262 }, anchor: { x: 65, y: FEET } },
  owner: { box: { x: 0, y: 40, w: 130, h: 172 }, anchor: { x: 65, y: 206 } },
}

/** The box a regular `size` px tall (standing) takes, and where the anchor is inside it, in px. */
export function regularBox(who: RegularWho, size: number): { width: number; height: number; anchorX: number; anchorY: number } {
  const k = size / FIGURE_H
  const { box, anchor } = FRAMES[who]
  return { width: box.w * k, height: box.h * k, anchorX: (anchor.x - box.x) * k, anchorY: (anchor.y - box.y) * k }
}

interface RegularProps {
  who: RegularWho
  /** In a conversation with you: they turn to you, a lamp-amber halo behind them, the head moving as they talk. */
  talking: boolean
  /** How the conversation is going for them; the hallway's moodOf gives it. */
  mood?: Mood
  /** How tall a standing person is in this scene, px: the scene's avatar size. */
  size: number
  /**
   * In an SVG: where the anchor lands. For the cryptographer and the founder, the floor under the middle of the
   * seat; for the owner, the middle of the window's sill. Left out, the regular is a plain box (regularBox).
   */
  x?: number
  y?: number
  className?: string
}

function RegularImpl({ who, talking, mood = 'neutral', size, x, y, className }: RegularProps) {
  const id = useId().replace(/:/g, '')
  const { box } = FRAMES[who]
  const b = regularBox(who, size)
  const place = x !== undefined && y !== undefined ? { x: x - b.anchorX, y: y - b.anchorY } : {}
  const look = REGULAR_LOOKS[who]
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      width={b.width}
      height={b.height}
      {...place}
      overflow="visible"
      className={`rg rg-${who}${talking ? ' rg-talking' : ''}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`rg-halo${id}`}>
          <stop offset="0" stopColor="#ffb547" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffb547" stopOpacity="0" />
        </radialGradient>
      </defs>
      {talking && <ellipse className="rg-halo" cx="65" cy={who === 'owner' ? 140 : 170} rx="86" ry="100" fill={`url(#rg-halo${id})`} />}
      {who === 'cryptographer' && <Cryptographer look={look} mood={mood} />}
      {who === 'founder' && <Founder look={look} mood={mood} />}
      {who === 'owner' && <Owner look={look} mood={mood} />}
    </svg>
  )
}

/** One of the building's regulars, full body, for the wiring unit to place in a scene. Presentational. */
export const Regular = memo(RegularImpl)

// ---------- seated ----------

/**
 * A person sitting on a seat at y = SEAT, seen from the front: knees toward you, shins down to the floor. The
 * arms are the caller's (each regular holds something different).
 */
function Seated({ look, mood, long = false }: { look: Look; mood: Mood; long?: boolean }) {
  const trousers = '#2b2433'
  const topDark = shade(look.top, 0.25)
  return (
    <g>
      <rect x="40" y="256" width="21" height="36" fill={trousers} />
      <rect x="69" y="256" width="21" height="36" fill={trousers} />
      <rect x="37" y="288" width="26" height="8" rx="4" fill="#16121c" />
      <rect x="67" y="288" width="26" height="8" rx="4" fill="#16121c" />
      <path d="M34 166 L96 166 L97 252 L33 252 Z" fill={look.top} />
      {look.extras.includes('blazer') && <path d="M33 166 L50 166 L56 252 L33 252 Z M97 166 L80 166 L74 252 L97 252 Z" fill="#2b3550" />}
      {/* the lap: two knees toward you, lit on top; a long coat falls open either side of them */}
      {long && <path d="M33 214 L42 214 L40 284 L22 286 Z M97 214 L88 214 L90 284 L108 286 Z" fill={look.top} />}
      <rect x="34" y="236" width="29" height="26" rx="12" fill={trousers} />
      <rect x="67" y="236" width="29" height="26" rx="12" fill={trousers} />
      <path d="M38 240 Q48 234 59 240 M71 240 Q81 234 92 240" stroke={shade('#5a5068', 0)} strokeWidth="3" fill="none" strokeLinecap="round" />
      <g className="rg-head">
        <Portrait look={look} mood={mood} companions={false} x={22} y={70} width={86} height={103} />
      </g>
    </g>
  )
}

/** An arm: shoulder at (sx, sy), elbow, hand; a sleeve of `cloth` and a hand of `skin`. */
function Limb({ pts, cloth, skin, hand = true }: { pts: [number, number][]; cloth: string; skin: string; hand?: boolean }) {
  const d = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px} ${py}`).join(' ')
  const end = pts[pts.length - 1]!
  return (
    <g>
      <path d={d} stroke={cloth} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {hand && <circle cx={end[0]} cy={end[1]} r="6" fill={skin} />}
    </g>
  )
}

/** Retired Cryptographer, Speed Chess: on a stool beside the chess table (to her left on screen), hand over the clock. */
function Cryptographer({ look, mood }: { look: Look; mood: Mood }) {
  const sleeve = shade(look.top, 0.2)
  return (
    <g>
      {/* a pigeon at her feet, which she has named */}
      <Pigeon x={-14} y={FEET} s={0.9} />
      <Seated look={look} mood={mood} long />
      {/* the left hand on her knee */}
      <Limb pts={[[94, 174], [100, 210], [86, 238]]} cloth={sleeve} skin={look.skin} />
      {/* the chess clock on the table's corner, and the right hand over it */}
      <g transform="translate(-30 186)">
        <rect x="0" y="4" width="40" height="18" rx="2" fill="#6b4532" />
        <rect x="0" y="4" width="40" height="4" rx="2" fill="#8a5a32" />
        <circle cx="11" cy="14" r="6" fill="#f4efe3" />
        <circle cx="29" cy="14" r="6" fill="#f4efe3" />
        <path d="M11 14 V9.6 M29 14 l3 -2.4" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
        <rect x="24" y="0" width="10" height="4" rx="1" fill="#2a1d16" />
        <rect className="rg-plunger" x="6" y="0" width="10" height="4" rx="1" fill="#2a1d16" />
        <rect x="-4" y="21" width="48" height="2" fill="#000" opacity="0.18" />
      </g>
      <g className="rg-slap">
        <Limb pts={[[36, 174], [18, 196], [-17, 180]]} cloth={sleeve} skin={look.skin} />
      </g>
    </g>
  )
}

/** Stealth Founder, Year Four: on the couch, laptop on his knees, the charger's lead off to the one socket. */
function Founder({ look, mood }: { look: Look; mood: Mood }) {
  const sleeve = '#2b3550'
  return (
    <g>
      <Seated look={look} mood={mood} />
      {/* the lead: from the laptop, down the couch, along the floor to a power strip and on toward the socket */}
      <path d="M96 236 C112 238 118 252 116 270 C114 288 124 293 146 293 H158" stroke="#1e1a22" strokeWidth="2.6" fill="none" />
      <rect x="156" y="286" width="34" height="10" rx="3" fill="#e8e2d6" />
      <circle cx="166" cy="291" r="2" fill="#1e1a22" />
      <circle cx="178" cy="291" r="2" fill="#1e1a22" />
      <circle cx="186" cy="289" r="1.4" fill="#ff5d8f" className="rg-led" />
      <path d="M190 292 H212" stroke="#1e1a22" strokeWidth="2.6" />
      {/* arms forward to the keys */}
      <Limb pts={[[36, 172], [28, 210], [48, 226]]} cloth={sleeve} skin={look.skin} hand={false} />
      <Limb pts={[[94, 172], [102, 210], [82, 226]]} cloth={sleeve} skin={look.skin} hand={false} />
      {/* the laptop, lid to you, thick with stickers */}
      <g className="rg-type">
        <circle cx="50" cy="229" r="6" fill={look.skin} />
        <circle cx="80" cy="229" r="6" fill={look.skin} />
      </g>
      <path d="M30 246 L35 196 H95 L100 246 Z" fill="#b9bec8" />
      <path d="M34 242 L38.4 200 H91.6 L96 242 Z" fill="#a8aeb9" />
      <rect x="28" y="244" width="74" height="6" rx="2" fill="#8d93a0" />
      <circle cx="47" cy="212" r="7" fill="#ff5d8f" />
      <path d="M43.6 212 l2.4 2.6 l4.4 -5" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M60 205 l7 -4 l7 4 v8 l-7 4 l-7 -4z" fill="#86c86e" stroke="#16132e" strokeWidth="1" />
      <rect x="78" y="204" width="15" height="9" rx="2" fill="#ffd166" transform="rotate(8 85 208)" />
      <text x="85.5" y="211" textAnchor="middle" className="rg-t-sticker" transform="rotate(8 85 208)">10x</text>
      <circle cx="65" cy="228" r="7.4" fill="#1b2f55" />
      <path d="M61.6 228 h6.8 M65 224.6 v6.8" stroke="#fff" strokeWidth="1.6" />
      <rect x="40" y="222" width="18" height="9" rx="4.5" fill="#7cf5c8" transform="rotate(-10 49 226)" />
      <path d="M80 220 l5 -6 l5 6 l-2 10 h-6 z" fill="#e0892a" />
      <rect x="44" y="234" width="20" height="6" rx="1.4" fill="#f4efe3" transform="rotate(-4 54 237)" />
      <text x="54" y="239" textAnchor="middle" className="rg-t-sticker rg-t-dark" transform="rotate(-4 54 237)">STEALTH</text>
      {/* a cold brew, untouched since the seed round */}
      <g transform="translate(118 268)">
        <path d="M0 4 H13 L11.4 26 H1.6 Z" fill="#f4efe3" fillOpacity="0.85" />
        <rect x="1.6" y="10" width="9.8" height="15" fill="#5a3a2a" />
        <rect x="-1" y="0" width="15" height="5" rx="2" fill="#2f6b4f" />
        <path d="M8 0 L11 -10" stroke="#ff5d8f" strokeWidth="2" />
      </g>
    </g>
  )
}

/** Bodega Owner, Seen Everything: in the serving window, forearms folded on the sill (y = 206). */
function Owner({ look, mood }: { look: Look; mood: Mood }) {
  return (
    <g>
      <path d="M30 150 L100 150 L104 206 L26 206 Z" fill={look.top} />
      <path d="M44 150 H86 L92 206 H38 Z" fill="#2f6b4f" />
      <rect x="58" y="176" width="16" height="13" rx="2" fill="#285c44" />
      <rect x="66" y="170" width="3" height="11" rx="1" fill="#f4f1ea" />
      <g className="rg-head rg-head-lean">
        <Portrait look={look} mood={mood} companions={false} x={22} y={56} width={86} height={103} />
      </g>
      {/* a pencil behind the ear, the ledger he keeps on everyone */}
      <rect x="96" y="104" width="4" height="22" rx="1.4" fill="#ffd166" transform="rotate(24 98 115)" />
      <rect x="20" y="190" width="60" height="15" rx="7.5" fill={look.skin} />
      <rect x="52" y="186" width="60" height="15" rx="7.5" fill={shade(look.skin, 0.1)} />
      <rect x="20" y="190" width="22" height="15" rx="7.5" fill={look.top} />
      <rect x="90" y="186" width="22" height="15" rx="7.5" fill={look.top} />
    </g>
  )
}

/** A pigeon, about the height of a slipper, pecking. Draws from its feet. */
export function Pigeon({ x, y, s, flip = false, delay = 0 }: { x: number; y: number; s: number; flip?: boolean; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M-4 0 v-5 M2 0 v-5" stroke="#c96a5a" strokeWidth="1.6" />
      <path d="M-16 -12 C-12 -24 6 -26 12 -18 C14 -12 8 -5 -2 -5 C-8 -5 -14 -7 -16 -12 Z" fill="#8f94a6" />
      <path d="M-18 -13 L-26 -10 L-16 -9 Z" fill="#6b6f80" />
      <path d="M-10 -18 C-4 -22 4 -20 6 -14 C0 -12 -6 -13 -10 -18 Z" fill="#a9aec0" />
      <g className="rg-peck" style={delay ? { animationDelay: `${delay}s` } : undefined}>
        <path d="M6 -18 C8 -24 12 -27 14 -26 C16 -24 16 -20 12 -16 Z" fill="#5f8f86" />
        <circle cx="14" cy="-26" r="4.4" fill="#8f94a6" />
        <circle cx="15.4" cy="-27" r="1" fill={INK} />
        <path d="M18 -26 l3 1 l-3 1 Z" fill="#d9a35b" />
      </g>
    </g>
  )
}
