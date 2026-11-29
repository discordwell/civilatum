// The stairwell at the hallway's right end (user, 2026-11-28: "a lot of it is just him being in his apartment
// complex"): an opening with a flight up to the roof and a flight down to the lobby and the laundry, and beside
// it the lift, out of order. Drawn in the hallway's door units (Door.tsx): the floor line is y = 296 and the
// carpet runs below it, so it sits in the hallway's row of doors (HallwayScene) at the same scale, a door and a half wide.
// The steps are the avatar's (gait.ts STAIR) at the hallway's avatar size, so a climb lands on the treads.
import { memo } from 'react'
import { AVATAR_SIZE } from './Avatar'
import { CLIMB, FIG_H, STAIR } from './gait'
import './Stairwell.css'

const TRIM = '#3a2419'
const BRASS = '#d9b46a'
const PLATE = '#efe3c4'
const INK = '#1e1622'

const FLOOR = 296
/** Door units per avatar unit: the hallway's avatar stands AVATAR_SIZE.hallway door units tall. */
const K = AVATAR_SIZE.hallway / FIG_H
const RUN = STAIR.run * K
const RISE = STAIR.rise * K
const RAIL = STAIR.rail * K
/** The up flight's first riser, and the down flight's first nosing. */
const UP_X = 100
const DOWN_X = 176
const STEPS = 3

/**
 * A flight, for the avatar's feet anchor (Avatar pose "stairs"), in door units. Start the anchor at `start` and move
 * it `steps` steps (to start + steps * step) over the climb, facing `facing`: its feet then land on the treads. The
 * climb's first foot lands at once, so `start` is that much past `from`, the floor in front of the first step.
 */
export interface Flight {
  from: readonly [number, number]
  start: readonly [number, number]
  /** One step along the flight: a tread across, a riser up (or down). */
  step: readonly [number, number]
  /** The steps that show. */
  steps: number
  facing: 1 | -1
}

function flight(fromX: number, dx: number, dy: number, facing: 1 | -1): Flight {
  const ahead = 1 - CLIMB.stance
  return { from: [fromX, FLOOR], start: [fromX + ahead * dx, FLOOR + ahead * dy], step: [dx, dy], steps: STEPS, facing }
}

/**
 * The art's size in door units (a hallway door is 130 x 330), its floor line, the middle of the stairwell's
 * opening (the stairs spot) and of the lift, and the two flights. A climb: an Avatar with pose "stairs", size
 * AVATAR_SIZE.hallway (in door units), moved along `up` over STAIRS_SEC with pxPerSec = steps * |step.x| /
 * STAIRS_SEC. Going down is the same along `down`, with climb="down".
 */
export const STAIRWELL_ART = {
  w: 200,
  h: 330,
  floorY: FLOOR,
  stairsX: 138,
  liftX: 40,
  up: flight(UP_X - RUN / 2, RUN, -RISE, 1),
  down: flight(DOWN_X + RUN / 2, -RUN, RISE, -1),
} as const

interface StairwellProps {
  /** Which flight you are on: the one you climb lights up, the other dims. */
  going?: 'up' | 'down' | null
  className?: string
}

/** The up flight's hand rail, STAIR.rail over the nosings: its height at `x`. */
function railY(x: number): number {
  return FLOOR - RISE - (x - UP_X) * (RISE / RUN) - RAIL
}

function StairwellImpl({ going = null, className }: StairwellProps) {
  const up = going === 'up'
  const down = going === 'down'
  return (
    <svg className={`sw${className ? ` ${className}` : ''}`} viewBox={`0 0 ${STAIRWELL_ART.w} ${STAIRWELL_ART.h}`} overflow="visible" aria-hidden="true">
      <defs>
        <linearGradient id="sw-well" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a5a34" />
          <stop offset="1" stopColor="#5b4128" />
        </linearGradient>
        <linearGradient id="sw-down" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1218" stopOpacity="0" />
          <stop offset="1" stopColor="#1a1218" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="sw-steel" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8d939c" />
          <stop offset="0.5" stopColor="#b9bec6" />
          <stop offset="1" stopColor="#8d939c" />
        </linearGradient>
        <clipPath id="sw-open">
          <rect x="86" y="31" width="104" height={FLOOR + STEPS * RISE + 8 - 31} />
        </clipPath>
      </defs>

      {/* ---------- the lift, out of order ---------- */}
      <rect x="2" y="24" width="76" height="272" fill={TRIM} />
      <rect x="8" y="58" width="64" height="238" fill="url(#sw-steel)" />
      <path d="M40 58 V296" stroke="#6f747c" strokeWidth="2" />
      <rect x="8" y="58" width="64" height="238" fill="#000" opacity="0.06" />
      {/* the floor dial, stuck between floors since the last administration */}
      <path d="M20 46 A20 20 0 0 1 60 46 Z" fill={PLATE} />
      <path d="M40 46 L49 34" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <circle cx="40" cy="46" r="2.6" fill={INK} />
      <g fill={INK}>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = Math.PI * (1 - i / 4)
          return <circle key={i} cx={40 + 15 * Math.cos(a)} cy={46 - 15 * Math.sin(a)} r="1.2" />
        })}
      </g>
      <g transform="rotate(-7 40 150)">
        <rect x="14" y="128" width="52" height="40" fill="#fbfaf6" />
        <rect x="14" y="128" width="52" height="10" fill="#b3261e" />
        <text x="40" y="136" textAnchor="middle" className="sw-t-head">OUT OF</text>
        <text x="40" y="150" textAnchor="middle" className="sw-t-big">ORDER</text>
        <text x="40" y="162" textAnchor="middle" className="sw-t-tiny">(the lift, not you)</text>
        <rect x="32" y="124" width="16" height="6" fill="#e8e0b0" opacity="0.9" />
      </g>
      <rect x="80" y="150" width="6" height="22" rx="2" fill="#2a1d16" />
      <circle cx="83" cy="156" r="2" fill="#5b4128" />
      <circle cx="83" cy="166" r="2" fill="#5b4128" />
      <path d="M14 230 l40 6 M22 214 l30 -3" stroke="#6f747c" strokeWidth="1.4" opacity="0.7" />

      {/* ---------- the stairwell ---------- */}
      <rect x="80" y="24" width="118" height="272" fill={TRIM} />
      <rect x="86" y="31" width="104" height="265" fill="url(#sw-well)" />
      <g clipPath="url(#sw-open)">
        {/* the flight up, rising to the right toward the roof, on past the wall */}
        <g className={down ? 'sw-dim' : undefined}>
          {Array.from({ length: 8 }, (_, i) => {
            const x = UP_X + i * RUN
            const y = FLOOR - (i + 1) * RISE
            return (
              <g key={i}>
                <rect x={x} y={y} width={RUN + 0.5} height={FLOOR - y} fill="#6b4c30" />
                <rect x={x} y={y} width={RUN + 0.5} height={RISE} fill="#8a6a42" />
                <rect x={x - 1.5} y={y} width={RUN + 2} height="3.4" fill="#a5814f" />
              </g>
            )
          })}
          <g stroke="#4a2f22" strokeWidth="2.4">
            {Array.from({ length: 6 }, (_, i) => {
              const x = UP_X + (i + 0.5) * RUN
              const tread = FLOOR - (i + 1) * RISE
              return <path key={i} d={`M${x} ${tread} V${railY(x)}`} />
            })}
          </g>
          <path d={`M${UP_X - 8} ${railY(UP_X - 8)} L${UP_X + 6 * RUN} ${railY(UP_X + 6 * RUN)}`} stroke="#4a2f22" strokeWidth="5" strokeLinecap="round" />
          {up && <path d={`M${UP_X - 8} ${railY(UP_X - 8)} L${UP_X + 6 * RUN} ${railY(UP_X + 6 * RUN)}`} stroke="#ffb547" strokeWidth="2" strokeLinecap="round" className="sw-glow" />}
        </g>
        {/* the flight down: the floor opens into the dark, toward the lobby and the laundry */}
        <g className={up ? 'sw-dim' : undefined}>
          <rect x="86" y={FLOOR} width="104" height={STEPS * RISE + 8} fill="#2a1d22" />
          {Array.from({ length: STEPS + 1 }, (_, i) => {
            const y = FLOOR + (i + 1) * RISE
            return (
              <g key={i}>
                <rect x={DOWN_X - (i + 1) * RUN} y={y} width={RUN + 0.5} height={RISE} fill="#5b4128" />
                <rect x={DOWN_X - (i + 1) * RUN} y={y} width={RUN + 0.5} height="2.4" fill="#7a5a34" />
              </g>
            )
          })}
          <rect x="86" y={FLOOR} width="104" height={STEPS * RISE + 8} fill="url(#sw-down)" />
        </g>
      </g>
      {/* the newel post at the foot of the flight up */}
      <rect x={UP_X - 12} y={railY(UP_X - 8)} width="8" height={FLOOR - railY(UP_X - 8)} fill="#4a2f22" />
      <rect x={UP_X - 14} y={railY(UP_X - 8) - 8} width="12" height="10" rx="2" fill="#6b4532" />
      <circle cx={UP_X - 8} cy={railY(UP_X - 8) - 10} r="4" fill={BRASS} />
      {/* the top of the flight down: its rail, and a glow on it when you take it */}
      <path d={`M${DOWN_X + 10} ${FLOOR - RAIL + 18} V${FLOOR}`} stroke="#4a2f22" strokeWidth="4" />
      {down && <path d={`M${DOWN_X + 10} ${FLOOR - RAIL + 18} V${FLOOR}`} stroke="#ffb547" strokeWidth="2" className="sw-glow" />}
      {/* the floor directory: where the stairs go, and a reminder about the architect */}
      <rect x="98" y="38" width="82" height="58" rx="3" fill="#2f4a3e" stroke={BRASS} strokeWidth="1.6" />
      <text x="139" y="54" textAnchor="middle" className={`sw-t-dir${up ? ' sw-t-lit' : ''}`}>▲ ROOF</text>
      <text x="139" y="70" textAnchor="middle" className={`sw-t-dir${down ? ' sw-t-lit' : ''}`}>▼ LOBBY</text>
      <text x="139" y="86" textAnchor="middle" className={`sw-t-dir${down ? ' sw-t-lit' : ''}`}>▼▼ LAUNDRY</text>
      {/* the unit plate over it, as on the doors */}
      <rect x="117" y="0" width="44" height="17" rx="3" fill={BRASS} />
      <text x="139" y="13" textAnchor="middle" className="sw-t-unit">
        STAIRS
      </text>
      <rect x="18" y="0" width="44" height="17" rx="3" fill={BRASS} />
      <text x="40" y="13" textAnchor="middle" className="sw-t-unit">
        LIFT
      </text>
      {/* the carpet stops at a brass strip */}
      <rect x="84" y="296" width="108" height="4" fill={BRASS} opacity="0.85" />
    </svg>
  )
}

/** The way up and down out of the hallway. Presentational: the hallway places it and says which flight is in use. */
export const Stairwell = memo(StairwellImpl)
