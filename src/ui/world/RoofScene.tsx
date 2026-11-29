// The roof of The Halcyon at Fogbottom, 0 to 140 paces: the stairwell's hut, a water tank, a deck chair, a chess
// table with two empty stools by a pigeon coop, somebody's tomato planters, a string of lights, aerials and dishes,
// and the skyline all around under a sky that keeps the game's time (the bedroom window's skyline, seen from above).
//
// (user, 2026-11-28) "There's a little world for you to explore, not a big world."
//
// Layers: the sky stays put, two skylines slide slower than the roof (parallax), and the roof moves with the
// camera. `children` are drawn in the roof's world px between the roof and the dark of the night; put the avatar
// at x = paces * PX_PER_PACE with its feet on GROUND_Y. The regular sits on ROOF_CHESS.stools[1].
import { memo, useMemo } from 'react'
import { mixColor } from '../shell/model'
import {
  BuildingPatterns,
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

/** The roof's walkable length, paces (world.md). */
export const ROOF_LEN = 140
/** Where each spot is, paces from the left end (world.md). */
export const ROOF_SPOTS = { stairs: 20, chess: 80, planters: 115 } as const
export type RoofSpot = keyof typeof ROOF_SPOTS
const WORLD_L = -80
const WORLD_R = ROOF_LEN * PX_PER_PACE + 120
/** The roof's drawing, px: its left edge in world x, and its size. */
export const ROOF_SIZE = { x: WORLD_L, w: WORLD_R - WORLD_L, h: VIEW.h } as const
/**
 * The chess table, px: its middle, the top of its board, and the two stools (middle, and the top of the seat). You
 * stand by the left stool at the chess spot; the regular sits on the right one.
 */
export const ROOF_CHESS = { table: 850, boardY: 536, stools: [790, 910], seatY: 566 } as const

/** The camera for a player at `x` paces: centred on them, kept inside the roof. In paces. */
export function roofCamera(x: number): number {
  return cameraPx(x, WORLD_L, WORLD_R) / PX_PER_PACE
}

/** The roof's writing, so the building's writers can replace it. At most eight words a line. */
export interface RoofSigns {
  roofSign: [string, string, string]
  /** The stake in the tomatoes. */
  tomatoes: string
  /** The note on the pigeon coop. */
  coop: string
}

/** The writers' words (the writers' draft street.final.json, `scenery`) and two of the roof's own. */
export const ROOF_SIGNS: RoofSigns = {
  roofSign: ['ROOF: TENANTS ONLY. Pigeons grandfathered in.', 'Chess table: clock running or keep walking.', 'Do not feed the pigeons. They report it.'],
  tomatoes: 'PROPERTY OF [REDACTED]. Counted daily.',
  coop: 'PIGEON HQ. Knock first. They will not answer.',
}

export interface RoofSceneProps extends RoomProps {
  signs?: Partial<RoofSigns>
}

const FAR_K = 0.25
const MID_K = 0.55
const SPAN = WORLD_R - WORLD_L - VIEW.w
const FAR_W = Math.ceil(VIEW.w + SPAN * FAR_K)
const MID_W = Math.ceil(VIEW.w + SPAN * MID_K)

export function RoofScene({ minute, cameraX, signs, children }: RoofSceneProps) {
  const light = lightAt(minute)
  const text = useMemo(() => ({ ...ROOF_SIGNS, ...signs }), [signs])
  const dim = light.night > 0 ? { filter: `brightness(${1 - 0.3 * light.night}) saturate(${1 - 0.2 * light.night})` } : undefined
  return (
    <RoomFrame
      className="bw-roof"
      label="The roof at night or by day: the stairwell's hut, a water tank, tomato planters, a chess table with two stools, a pigeon coop, a deck chair, and the city all around"
      worldL={WORLD_L}
      worldR={WORLD_R}
      cameraX={cameraX}
      far={(along) => (
        <>
          <RoofSky minute={light.minute} />
          <svg className="bw-layer" viewBox={`0 0 ${FAR_W} ${VIEW.h}`} width={FAR_W} height={VIEW.h} style={{ transform: `translateX(${-along * FAR_K}px)` }} aria-hidden="true">
            <FarCity minute={light.minute} />
          </svg>
          <svg className="bw-layer" viewBox={`0 0 ${MID_W} ${VIEW.h}`} width={MID_W} height={VIEW.h} style={{ transform: `translateX(${-along * MID_K}px)` }} aria-hidden="true">
            <MidCity minute={light.minute} />
          </svg>
        </>
      )}
      room={<RoofDeck minute={light.minute} text={text} />}
      front={<RoofNight minute={light.minute} />}
      actorStyle={dim}
    >
      {children}
    </RoomFrame>
  )
}

// ---------- the sky ----------

const STARS = Array.from({ length: 54 }, (_, i) => ({ x: (i * 271 + 37) % 1440, y: 16 + ((i * 149) % 360), r: i % 7 === 0 ? 1.7 : i % 3 === 0 ? 1.3 : 1 }))
const CLOUDS: [number, number, number][] = [
  [180, 150, 1],
  [620, 96, 0.8],
  [1040, 176, 1.15],
  [1340, 110, 0.7],
]

function Cloud({ x, y, k, fill }: { x: number; y: number; k: number; fill: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${k})`}
      d="M-90 20 q0 -22 26 -22 q6 -26 38 -24 q18 -22 46 -8 q26 -10 38 14 q30 -2 32 24 q20 4 18 16 z"
      fill={fill}
    />
  )
}

// Where the sun and the moon are in the view through the day: [minute, x, y].
const SUN: [number, number, number][] = [
  [9 * 60, 250, 130],
  [12 * 60 + 30, 700, 70],
  [16 * 60, 1060, 150],
  [18 * 60 + 10, 1300, 226],
  [19 * 60, 1390, 470],
]
const MOON: [number, number, number][] = [
  [19 * 60, 180, 470],
  [23 * 60, 620, 160],
  [26 * 60, 900, 110],
  [29 * 60, 1200, 300],
]

function along(path: [number, number, number][], minute: number): { x: number; y: number } {
  const m = Math.max(path[0]![0], Math.min(path[path.length - 1]![0], minute))
  let i = 0
  while (i < path.length - 2 && m > path[i + 1]![0]) i++
  const [m0, x0, y0] = path[i]!
  const [m1, x1, y1] = path[i + 1]!
  const t = (m - m0) / (m1 - m0)
  return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t }
}

const RoofSky = memo(function RoofSky({ minute }: { minute: number }) {
  const id = useIds()
  const l = lightAt(minute)
  // The sun climbs over the hut in the morning and sets into the city at 7 PM; the moon rises after.
  const sun = along(SUN, minute)
  const moon = along(MOON, minute)
  const cloud = mixColor(mixColor('#fff8ea', '#ffb59a', l.dusk), '#2c3462', l.night)
  return (
    <svg className="bw-layer" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} width={VIEW.w} height={VIEW.h} aria-hidden="true">
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={l.sky.top} />
          <stop offset="0.62" stopColor={l.sky.low} />
          <stop offset="1" stopColor={l.sky.low} />
        </linearGradient>
        <radialGradient id={id('sun')}>
          <stop offset="0" stopColor="#fff4c2" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('moon')}>
          <stop offset="0" stopColor="#fff1c9" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff1c9" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={VIEW.w} height={VIEW.h} fill={`url(#${id('sky')})`} />
      <g fill="#fff" opacity={l.night}>
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} />
        ))}
      </g>
      {minute < 19 * 60 ? (
        <g>
          <circle cx={sun.x} cy={sun.y} r={110 + 60 * l.dusk} fill={`url(#${id('sun')})`} />
          <circle cx={sun.x} cy={sun.y} r="26" fill={mixColor('#fff3c4', '#ffb070', l.dusk)} />
        </g>
      ) : (
        <g>
          <circle cx={moon.x} cy={moon.y} r="90" fill={`url(#${id('moon')})`} />
          <circle cx={moon.x} cy={moon.y} r="24" fill="#fff1c9" />
          <circle cx={moon.x - 8} cy={moon.y - 6} r="4.5" fill="#efdcaa" />
          <circle cx={moon.x + 7} cy={moon.y + 7} r="3.2" fill="#efdcaa" />
          <circle cx={moon.x + 9} cy={moon.y - 9} r="2.2" fill="#efdcaa" />
        </g>
      )}
      <g className="bw-drift" opacity={0.85 - 0.35 * l.night}>
        {CLOUDS.map(([x, y, k]) => (
          <Cloud key={x} x={x} y={y} k={k} fill={cloud} />
        ))}
      </g>
    </svg>
  )
})

// ---------- the city ----------

/** Lit windows: a fixed scatter, so the same ones are lit every night. */
function lit(i: number, j: number, seed: number): boolean {
  return ((i * 7 + j * 13 + seed * 5) % 11) % 3 !== 0
}

function Windows({ x, y, w, h, cols, rows, seed, night, day }: { x: number; y: number; w: number; h: number; cols: number; rows: number; seed: number; night: number; day: string }) {
  const cw = w / cols
  const rh = h / rows
  return (
    <g>
      {Array.from({ length: cols * rows }, (_, k) => {
        const i = k % cols
        const j = Math.floor(k / cols)
        const on = lit(i, j, seed)
        return (
          <rect
            key={k}
            x={x + i * cw + cw * 0.28}
            y={y + j * rh + rh * 0.22}
            width={cw * 0.44}
            height={rh * 0.5}
            fill={on && night > 0.3 ? '#ffd27a' : day}
            opacity={on && night > 0.3 ? 0.4 + 0.6 * night : 0.55}
          />
        )
      })}
    </g>
  )
}

const FarCity = memo(function FarCity({ minute }: { minute: number }) {
  const id = useIds()
  const l = lightAt(minute)
  const tone = mixColor(mixColor('#a9b6d6', '#c99aac', l.dusk), '#1b2148', l.night)
  const hill = mixColor(mixColor('#93a6c4', '#b0849c', l.dusk), '#151a3c', l.night)
  const fog = mixColor(mixColor('#f4efe6', '#ffc9b0', l.dusk), '#3a4270', l.night)
  const towers: [number, number, number][] = [
    [30, 70, 360], [110, 50, 300], [170, 64, 390], [250, 44, 270], [300, 80, 340], [400, 56, 380], [470, 40, 250],
    [520, 70, 330], [610, 52, 360], [680, 90, 300], [790, 46, 380], [850, 66, 280], [930, 54, 350], [1000, 84, 310],
    [1100, 48, 370], [1160, 70, 290], [1250, 60, 350], [1320, 46, 260], [1380, 76, 330],
  ]
  return (
    <g>
      <defs>
        <linearGradient id={id('fog')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={fog} stopOpacity="0" />
          <stop offset="0.55" stopColor={fog} stopOpacity="0.85" />
          <stop offset="1" stopColor={fog} stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <path d={`M0 430 q160 -60 340 -30 q200 -50 420 -10 q240 -46 460 4 q150 -20 ${FAR_W - 1220} 0 V840 H0z`} fill={hill} />
      <g fill={tone}>
        {towers.map(([x, w, top]) => (
          <rect key={x} x={x} y={top} width={w} height={470 - top} />
        ))}
        {/* a mast with a light that blinks for the planes */}
        <rect x="716" y="210" width="6" height="92" />
        <path d="M700 302 h38 l-8 -14 h-22z" />
      </g>
      <circle cx="719" cy="208" r="3" fill="#ff3b4e" className="bw-rec" opacity={0.4 + 0.6 * l.night} />
      {towers.map(([x, w, top], i) =>
        l.night > 0.3 ? <Windows key={x} x={x + 4} y={top + 8} w={w - 8} h={460 - top - 16} cols={Math.max(2, Math.round(w / 16))} rows={Math.round((460 - top) / 22)} seed={i} night={l.night} day={tone} /> : null,
      )}
      <rect x="0" y="380" width={FAR_W} height="110" fill={`url(#${id('fog')})`} opacity={0.75 - 0.35 * l.night} />
    </g>
  )
})

const MidCity = memo(function MidCity({ minute }: { minute: number }) {
  const l = lightAt(minute)
  // The bedroom window's buildings, the same colour, seen from their own roofs' height.
  const tone = mixColor(mixColor('#8296c6', '#a07a96', l.dusk * 0.6), '#0c1230', l.night)
  const roofTone = mixColor(tone, '#000000', 0.18)
  const day = mixColor(mixColor('#c9d6f0', '#ffc6a0', l.dusk), '#1b2350', l.night)
  const base = 476
  const k = 2.2
  const bedroom: [number, number][] = [
    [40, 82],
    [34, 106],
    [46, 68],
    [30, 120],
    [44, 86],
    [44, 98],
  ]
  let x = 560
  const cluster = bedroom.map(([w, h]) => {
    const b = { x, w: w * k, top: base - h * 1.45 }
    x += w * k + 5
    return b
  })
  const others = [
    { x: 30, w: 120, top: 404 },
    { x: 160, w: 90, top: 386 },
    { x: 262, w: 140, top: 420 },
    { x: 410, w: 120, top: 396 },
    { x: 1150, w: 130, top: 410 },
    { x: 1290, w: 90, top: 380 },
    { x: 1390, w: 150, top: 414 },
  ]
  return (
    <g>
      {[...others, ...cluster].map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={b.top} width={b.w} height={base - b.top + 40} fill={tone} />
          <rect x={b.x - 3} y={b.top - 6} width={b.w + 6} height="8" fill={roofTone} />
          <Windows x={b.x + 6} y={b.top + 12} w={b.w - 12} h={base - b.top - 12} cols={Math.max(2, Math.round(b.w / 22))} rows={Math.max(1, Math.round((base - b.top) / 26))} seed={i + 3} night={l.night} day={day} />
        </g>
      ))}
      {/* what is on their roofs: tanks, a dish, a stairwell hut like ours */}
      <g fill={roofTone}>
        {[cluster[1]!, cluster[3]!].map((b, i) => (
          <g key={i}>
            <rect x={b.x + b.w / 2 - 16} y={b.top - 44} width="4" height="40" />
            <rect x={b.x + b.w / 2 + 12} y={b.top - 44} width="4" height="40" />
            <rect x={b.x + b.w / 2 - 20} y={b.top - 74} width="40" height="34" rx="3" />
            <path d={`M${b.x + b.w / 2 - 22} ${b.top - 74} l22 -16 l22 16z`} />
          </g>
        ))}
        <rect x={cluster[5]!.x + 12} y={cluster[5]!.top - 30} width="34" height="26" />
        <path d={`M${cluster[0]!.x + 30} ${cluster[0]!.top - 6} q-6 -22 16 -30 q4 16 -16 30z`} />
        <rect x={cluster[4]!.x + 40} y={cluster[4]!.top - 40} width="3" height="36" />
        <path d={`M${cluster[4]!.x + 30} ${cluster[4]!.top - 32} h24 M${cluster[4]!.x + 33} ${cluster[4]!.top - 24} h18`} stroke={roofTone} strokeWidth="2.4" />
        <rect x="200" y="350" width="3" height="40" />
        <rect x="1320" y="330" width="4" height="54" />
      </g>
    </g>
  )
})

// ---------- the roof ----------

const RoofDeck = memo(function RoofDeck({ minute, text }: { minute: number; text: RoofSigns }) {
  const id = useIds()
  const l = lightAt(minute)
  const lightsOn = l.night > 0.05 || l.dusk > 0.6
  return (
    <g>
      <defs>
        <BuildingPatterns id={id} />
        <pattern id={id('brick')} width="44" height="18" patternUnits="userSpaceOnUse">
          <rect width="44" height="18" fill="#8a4a3a" />
          <rect x="4" y="2" width="16" height="5" fill="#94533f" />
          <rect x="26" y="11" width="14" height="5" fill="#7e4234" />
          <path d="M0 0.5 H44 M0 9.5 H44 M0.5 0 V9 M22.5 9 V18" stroke="#5e3026" strokeWidth="1.6" />
        </pattern>
        <pattern id={id('brick2')} width="44" height="18" patternUnits="userSpaceOnUse">
          <rect width="44" height="18" fill="#a35d45" />
          <rect x="6" y="2" width="14" height="5" fill="#ad6850" />
          <path d="M0 0.5 H44 M0 9.5 H44 M0.5 0 V9 M22.5 9 V18" stroke="#6e3a2c" strokeWidth="1.6" />
        </pattern>
        <pattern id={id('gravel')} width="30" height="18" patternUnits="userSpaceOnUse">
          <rect width="30" height="18" fill="#3d3138" />
          <circle cx="4" cy="4" r="1.4" fill="#57484f" />
          <circle cx="17" cy="9" r="1.2" fill="#2f262c" />
          <circle cx="25" cy="3" r="1.1" fill="#57484f" />
          <circle cx="10" cy="14" r="1.3" fill="#4a3d44" />
          <circle cx="26" cy="15" r="1" fill="#2f262c" />
        </pattern>
        <radialGradient id={id('bulb')}>
          <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* the parapet, the deck, the walkway */}
      <rect x={WORLD_L} y="470" width={WORLD_R - WORLD_L} height={WALL_BASE - 470} fill={`url(#${id('brick')})`} />
      <rect x={WORLD_L} y="470" width={WORLD_R - WORLD_L} height="10" fill="#1a0f14" opacity="0.3" />
      <rect x={WORLD_L} y="456" width={WORLD_R - WORLD_L} height="16" fill="#b8a68a" />
      <rect x={WORLD_L} y="456" width={WORLD_R - WORLD_L} height="4" fill="#d2c3a6" />
      {Array.from({ length: 28 }, (_, i) => (
        <rect key={i} x={WORLD_L + 20 + i * 60} y="456" width="2" height="16" fill="#9a8a70" />
      ))}
      <rect x={WORLD_L} y={WALL_BASE} width={WORLD_R - WORLD_L} height={VIEW.h - WALL_BASE} fill={`url(#${id('gravel')})`} />
      <rect x={WORLD_L} y={WALL_BASE} width={WORLD_R - WORLD_L} height="12" fill="#1a0f14" opacity="0.35" />
      <Walkway />

      <Chimney />
      <Hut text={text.roofSign} lightsOn={lightsOn} id={id} />
      <WaterTank />
      <DeckChair />
      <StringLights lightsOn={lightsOn} night={l.night} id={id} />
      <Chess />
      <Coop note={text.coop} />
      <Tomatoes sign={text.tomatoes} />
      <RightEnd />
      <NearEdge id={id} skyLow={l.sky.low} />

      {/* the light of the hour on the roof */}
      <rect x={WORLD_L} y="0" width={WORLD_R - WORLD_L} height={VIEW.h} fill="#ff9a6b" opacity={0.14 * l.dusk} className="bw-screen" />
      <rect x={WORLD_L} y="0" width={WORLD_R - WORLD_L} height={VIEW.h} fill="#fff4d6" opacity={0.06 * l.daylight} className="bw-screen" />
    </g>
  )
})

/** The night over the roof and whoever is on it, the string lights and the hut's bulb keeping their pools. */
const RoofNight = memo(function RoofNight({ minute }: { minute: number }) {
  const id = useIds()
  const l = lightAt(minute)
  if (l.night <= 0.01) return null
  return (
    <g>
      <Shade
        id={id}
        x0={WORLD_L}
        x1={WORLD_R}
        pools={[[200, 290, 200, 260], [560, 420, 200, 260], [860, 450, 220, 260], [1150, 420, 200, 240], [1400, 380, 160, 200]]}
        color="#0c1230"
        opacity={0.42 * l.night}
      />
      <g className="bw-screen" opacity={l.night}>
        <ellipse cx="860" cy="560" rx="260" ry="120" fill={`url(#${id('glow')})`} />
        <ellipse cx="200" cy="300" rx="140" ry="140" fill={`url(#${id('glow')})`} />
      </g>
      <defs>
        <radialGradient id={id('glow')}>
          <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
        </radialGradient>
      </defs>
    </g>
  )
})

/** The near side of the roof: a skylight, a drain, a puddle with the sky in it, a cooler, the front parapet's top. */
function NearEdge({ id, skyLow }: { id: (name: string) => string; skyLow: string }) {
  return (
    <g>
      {/* the skylight over the top-floor stairs */}
      <g>
        <path d="M486 760 h150 l-14 -46 h-122z" fill="#6b6f78" />
        <path d="M506 714 h110 l-12 -26 h-86z" fill="#9fb8d8" opacity="0.85" />
        <path d="M506 714 h110 l-12 -26 h-86z" fill="none" stroke="#4a4a54" strokeWidth="3" />
        <path d="M534 688 v26 M561 688 v26 M588 688 v26" stroke="#4a4a54" strokeWidth="2" />
        <path d="M512 708 l20 -16 h10 l-22 16z" fill="#fff" opacity="0.4" />
        <rect x="482" y="756" width="158" height="8" fill="#3a3036" />
      </g>
      {/* a puddle that has the sky in it */}
      <ellipse cx="1010" cy="738" rx="86" ry="12" fill={skyLow} opacity="0.55" />
      <ellipse cx="1010" cy="738" rx="86" ry="12" fill="none" stroke="#2f262c" strokeWidth="2" opacity="0.6" />
      <path d="M960 736 h30 M1030 741 h22" stroke="#fff" strokeWidth="1.6" opacity="0.35" />
      {/* a drain */}
      <ellipse cx="250" cy="730" rx="20" ry="6" fill="#2a2228" />
      <path d="M236 730 h28 M240 727 h20 M240 733 h20" stroke="#57484f" strokeWidth="1.5" />
      {/* the string lights' extension lead, run back across the roof to the hut */}
      <path d={`M${POLE + 4} 600 q6 50 -90 60 q-200 22 -420 34 q-240 10 -420 -6 q-110 -12 -130 -60 q-6 -18 4 -30`} stroke="#b8642e" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.85" />
      {/* a crate of empties from the last chess tournament */}
      <g>
        <ellipse cx="878" cy="760" rx="52" ry="6" fill="#1a0f14" opacity="0.4" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x={836 + i * 17} y={i % 2 ? 690 : 696} width="10" height="40" rx="3" fill={i === 2 ? '#3e8a4a' : '#7a4a2a'} />
            <rect x={838 + i * 17} y={i % 2 ? 680 : 686} width="6" height="12" rx="2" fill={i === 2 ? '#3e8a4a' : '#7a4a2a'} />
          </g>
        ))}
        <rect x="828" y="716" width="100" height="42" fill="#b08550" />
        <path d="M828 730 h100 M828 744 h100" stroke="#8a6040" strokeWidth="2" />
        <rect x="828" y="716" width="100" height="4" fill="#c99a62" />
      </g>
      {/* the tomatoes' soil, slumped against the walkway */}
      <g>
        <path d="M1136 748 q-6 -40 12 -54 q30 -10 60 0 q16 14 8 54z" fill="#5e7a3e" />
        <path d="M1150 698 q28 -6 54 0" stroke="#4a622e" strokeWidth="3" fill="none" />
        <rect x="1150" y="712" width="52" height="18" fill="#efe3c4" />
        <text x="1176" y="725" className="bw-t-stencil" textAnchor="middle" fill="#4a622e" style={{ fontSize: 9 }}>
          SOIL
        </text>
      </g>
      {/* a cooler, left out since the last party nobody was allowed to have */}
      <g>
        <rect x="1300" y="690" width="76" height="44" rx="5" fill="#2f6fcf" />
        <rect x="1296" y="684" width="84" height="12" rx="4" fill="#ebe7ff" />
        <rect x="1326" y="678" width="24" height="7" rx="3" fill="#ebe7ff" />
        <rect x="1300" y="720" width="76" height="6" fill="#1b4f9f" />
      </g>
      {/* the front parapet, its top in the bottom of the view */}
      <rect x={WORLD_L} y="806" width={WORLD_R - WORLD_L} height="40" fill={`url(#${id('brick')})`} />
      <rect x={WORLD_L} y="796" width={WORLD_R - WORLD_L} height="16" fill="#b8a68a" />
      <rect x={WORLD_L} y="796" width={WORLD_R - WORLD_L} height="4" fill="#d2c3a6" />
      <rect x={WORLD_L} y="812" width={WORLD_R - WORLD_L} height="8" fill="#1a0f14" opacity="0.3" />
      {Array.from({ length: 28 }, (_, i) => (
        <rect key={i} x={WORLD_L + 50 + i * 60} y="796" width="2" height="16" fill="#9a8a70" />
      ))}
    </g>
  )
}

function Walkway() {
  return (
    <g>
      <rect x="-40" y="610" width="1500" height="48" fill="#7a5a40" />
      <rect x="-40" y="610" width="1500" height="5" fill="#9a7a58" />
      {Array.from({ length: 58 }, (_, i) => (
        <rect key={i} x={-40 + i * 26} y="612" width="2.4" height="46" fill="#5a4030" />
      ))}
      <rect x="-40" y="652" width="1500" height="6" fill="#5a4030" />
      <path d="M120 630 l8 3 M400 640 l6 -2 M780 628 l10 2 M1100 642 l6 3 M1330 630 l8 -2" stroke="#5a4030" strokeWidth="1.5" />
    </g>
  )
}

function Chimney() {
  return (
    <g>
      <rect x="-60" y="380" width="56" height={WALL_BASE - 380} fill="#8a4a3a" />
      <path d="M-60 400 h56 M-60 420 h56 M-60 440 h56 M-60 460 h56 M-32 380 v20 M-46 400 v20 M-20 420 v20 M-40 440 v20" stroke="#5e3026" strokeWidth="1.5" />
      <rect x="-66" y="372" width="68" height="12" fill="#b8a68a" />
      <rect x="-48" y="354" width="14" height="20" fill="#6b4a3a" />
      <rect x="-28" y="358" width="12" height="16" fill="#6b4a3a" />
      <Steam x={-41} y={352} />
    </g>
  )
}

/** Steam off a flue: soft ribbons that curl up and thin out, not balls. */
function Steam({ x, y }: { x: number; y: number }) {
  return (
    <g className="bw-steam" fill="none" stroke="#f1ece4" strokeLinecap="round">
      <path d={`M${x} ${y} c-4 -18 14 -24 8 -42 c-5 -16 -20 -18 -12 -40`} strokeWidth="16" opacity="0.18" />
      <path d={`M${x + 2} ${y - 6} c-2 -14 10 -18 6 -32 c-4 -12 -14 -14 -8 -30`} strokeWidth="8" opacity="0.3" />
    </g>
  )
}

function Hut({ text, lightsOn, id }: { text: RoofSigns['roofSign']; lightsOn: boolean; id: (name: string) => string }) {
  return (
    <g>
      {/* the hut, built of the building's own brick, with a flat roof */}
      <rect x="20" y="236" width="320" height={WALL_BASE - 236} fill={`url(#${id('brick2')})`} />
      <rect x="20" y="236" width="320" height={WALL_BASE - 236} fill="#1a0f14" opacity="0.08" />
      <rect x="8" y="222" width="344" height="18" fill="#b8a68a" />
      <rect x="8" y="222" width="344" height="4" fill="#d2c3a6" />
      <rect x="20" y="240" width="320" height="8" fill="#1a0f14" opacity="0.25" />
      <Stairs x={ROOF_SPOTS.stairs * PX_PER_PACE} here="roof" id={id} />
      {/* the door, propped open with a brick: the rain gets in, and so do the pigeons */}
      <g>
        <path d="M260 326 L294 336 V614 L260 600 Z" fill="#34503f" />
        <path d="M260 326 L266 328 V602 L260 600 Z" fill="#243a2d" />
        <path d="M272 470 L288 474 V486 L272 482 Z" fill="#9aa0a8" />
        <path d="M270 360 L290 366 V424 L270 418 Z" fill="#efd9a0" opacity="0.7" />
        <rect x="286" y="604" width="24" height="12" fill="#8a4a3a" />
        <rect x="286" y="604" width="24" height="3" fill="#a35d45" />
      </g>
      {/* the caged bulb over the stairs */}
      <g>
        {lightsOn && <ellipse cx="200" cy="276" rx="110" ry="90" fill={`url(#${id('bulb')})`} />}
        <rect x="194" y="254" width="12" height="8" fill="#26222c" />
        <circle cx="200" cy="270" r="8" fill={lightsOn ? '#fff2c4' : '#d8d2c0'} />
        <path d="M192 266 a8 9 0 0 1 16 0 M191 272 h18 M200 261 v18" stroke="#26222c" strokeWidth="1.6" fill="none" />
      </g>
      {/* the sign, big enough for the building's rules */}
      <g>
        <rect x="26" y="328" width="110" height="146" rx="3" fill="#efe7d2" />
        <rect x="26" y="328" width="110" height="146" rx="3" fill="none" stroke="#8a7a5a" strokeWidth="2" />
        <circle cx="32" cy="334" r="2" fill="#8a7a5a" />
        <circle cx="130" cy="334" r="2" fill="#8a7a5a" />
        <rect x="31" y="340" width="100" height="42" fill="#1b2f55" />
        <TextBlock x={81} y={353} w={92} text={text[0]} size={9} maxLines={3} lead={1.12} className="bw-t-notice" fill="#fff" em={0.6} />
        <TextBlock x={81} y={398} w={98} text={text[1]} size={8.4} maxLines={3} lead={1.16} className="bw-t-note" fill="#2b2433" em={0.57} />
        <TextBlock x={81} y={438} w={98} text={text[2]} size={8.4} maxLines={3} lead={1.16} className="bw-t-notice" fill="#b3261e" em={0.6} />
      </g>
      {/* a hose reel, a fire bucket */}
      <circle cx="320" cy="500" r="17" fill="#b3261e" />
      <circle cx="320" cy="500" r="10" fill="none" stroke="#7a1a14" strokeWidth="5" />
      <path d="M320 517 q-6 40 14 60 q14 14 6 22" stroke="#b3261e" strokeWidth="4" fill="none" />
      {/* on the hut: a dish and an aerial */}
      <g>
        <rect x="86" y="198" width="6" height="26" fill="#6b6f78" />
        <path d="M60 200 q10 -34 50 -38 q-8 30 -50 38z" fill="#d8d6d0" />
        <path d="M60 200 q10 -34 50 -38" fill="none" stroke="#9a9890" strokeWidth="2" />
        <path d="M84 182 l14 -10" stroke="#6b6f78" strokeWidth="2.4" />
        <rect x="296" y="96" width="4" height="128" fill="#4a4a54" />
        {[110, 130, 150, 170].map((y, i) => (
          <path key={y} d={`M${278 + i * 2} ${y} h${44 - i * 4}`} stroke="#4a4a54" strokeWidth="3" />
        ))}
        <path d="M298 140 l-30 84 M298 140 l30 84" stroke="#4a4a54" strokeWidth="1.2" />
      </g>
    </g>
  )
}

function WaterTank() {
  const wood = '#8a6040'
  return (
    <g>
      {/* the stand */}
      <g stroke="#3a3036" strokeWidth="7">
        <path d="M384 600 V332 M496 600 V332" />
        <path d="M440 600 V332" strokeWidth="5" opacity="0.7" />
      </g>
      <path d="M384 340 L496 470 M496 340 L384 470 M384 470 L496 600 M496 470 L384 600" stroke="#3a3036" strokeWidth="3" />
      <rect x="370" y="324" width="140" height="12" fill="#2b2328" />
      {/* the barrel */}
      <path d="M380 324 V196 q60 -10 120 0 V324 z" fill={wood} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={386 + i * 13} y="194" width="2" height="130" fill="#6e4a30" />
      ))}
      <rect x="380" y="196" width="18" height="128" fill="#a7774f" opacity="0.6" />
      {[214, 252, 290, 316].map((y) => (
        <rect key={y} x="376" y={y} width="128" height="5" rx="2" fill="#3a3036" />
      ))}
      <path d="M372 198 L440 150 L508 198 Z" fill="#6e4a30" />
      <path d="M372 198 L440 150 L444 152 L382 198 Z" fill="#8a6040" />
      <rect x="436" y="138" width="8" height="14" rx="2" fill="#3a3036" />
      {/* the ladder up its side */}
      <path d="M512 600 V200 M528 600 V200" stroke="#3a3036" strokeWidth="3" />
      {Array.from({ length: 20 }, (_, i) => (
        <rect key={i} x="512" y={212 + i * 19} width="16" height="2.4" fill="#3a3036" />
      ))}
    </g>
  )
}

/** Somebody's tomatoes at the planters spot: three boxes, staked, one tomato not yet red, and a watering can. */
function Tomatoes({ sign }: { sign: string }) {
  const boxes = [548, 612, 676]
  // Drawn about x 642 and moved to the spot.
  return (
    <g transform={`translate(${ROOF_SPOTS.planters * PX_PER_PACE - 642} 0)`}>
      {boxes.map((x, i) => (
        <g key={x}>
          {/* stakes and vines */}
          <path d={`M${x + 18} 560 V${430 + i * 8} M${x + 40} 560 V${444 - i * 6}`} stroke="#c9a46a" strokeWidth="3" />
          <path d={`M${x + 18} 556 q-14 -30 2 -60 q14 -30 -2 -56 M${x + 40} 556 q14 -30 -2 -60 q-12 -26 4 -44`} stroke="#3e7a44" strokeWidth="3.5" fill="none" />
          {[
            [x + 6, 520, -30],
            [x + 28, 500, 20],
            [x + 50, 520, 40],
            [x + 10, 470, -10],
            [x + 46, 470, 30],
            [x + 30, 450, -40],
            [x + 22, 540, 10],
          ].map(([lx, ly, r], j) => (
            <ellipse key={j} cx={lx} cy={ly} rx="11" ry="6" fill={j % 2 ? '#4f9a54' : '#3e8a4a'} transform={`rotate(${r} ${lx} ${ly})`} />
          ))}
          {[
            [x + 14, 512],
            [x + 36, 490],
            [x + 44, 532],
            [x + 24, 470],
          ].map(([tx, ty], j) => (
            <g key={j}>
              <circle cx={tx} cy={ty} r={j === 2 ? 6 : 7.5} fill={i === 1 && j === 3 ? '#e8a23a' : '#d9412e'} />
              <circle cx={tx! - 2} cy={ty! - 2.5} r="2" fill="#ff8a70" opacity="0.7" />
              <path d={`M${tx! - 3} ${ty! - 7} l3 2 l3 -2`} stroke="#2f6a3a" strokeWidth="2" fill="none" />
            </g>
          ))}
          {/* the planter */}
          <rect x={x - 2} y="556" width="62" height="44" fill="#8a5a3a" />
          <rect x={x - 6} y="552" width="70" height="8" fill="#a06a44" />
          <path d={`M${x - 2} 574 h62 M${x - 2} 588 h62`} stroke="#6e4630" strokeWidth="2" />
        </g>
      ))}
      <rect x="640" y="540" width="3" height="20" fill="#c9a46a" />
      <g transform="rotate(-3 642 520)">
        <rect x="604" y="496" width="76" height="46" fill="#fbfaf6" />
        <TextBlock x={642} y={508} w={68} text={sign} size={8} maxLines={4} lead={1.12} className="bw-t-hand" fill="#b3261e" />
      </g>
      {/* the watering can */}
      <g>
        <path d="M720 600 v-26 h30 v26z" fill="#4a7a9a" />
        <path d="M750 584 l20 -16" stroke="#4a7a9a" strokeWidth="5" strokeLinecap="round" />
        <path d="M724 574 q11 -18 22 0" stroke="#3a6a8a" strokeWidth="3" fill="none" />
      </g>
    </g>
  )
}

const POLE = 1300

function StringLights({ lightsOn, night, id }: { lightsOn: boolean; night: number; id: (name: string) => string }) {
  // Two sags: from the hut's corner to a pole past the tomatoes, then on to a pole at the right end.
  const spans: [number, number, number, number, number][] = [
    [340, 236, POLE, 300, 96],
    [POLE, 300, 1430, 290, 14],
  ]
  const bulbs: [number, number][] = []
  for (const [x0, y0, x1, y1, sag] of spans) {
    const n = Math.round((x1 - x0) / 46)
    for (let i = 1; i < n; i++) {
      const t = i / n
      bulbs.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 4 * sag * t * (1 - t) + 7])
    }
  }
  const colors = ['#ffcf7a', '#ff8fa8', '#7cf5c8', '#ffcf7a', '#b49bff']
  return (
    <g>
      {[POLE, 1430].map((x) => (
        <g key={x}>
          <rect x={x - 3} y={x === POLE ? 296 : 286} width="6" height={WALL_BASE - (x === POLE ? 296 : 286)} fill="#3a3036" />
          <rect x={x - 8} y={WALL_BASE - 14} width="16" height="14" fill="#2b2328" />
        </g>
      ))}
      {spans.map(([x0, y0, x1, y1, sag]) => (
        <path key={x0} d={`M${x0} ${y0} Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + 2 * sag} ${x1} ${y1}`} stroke="#1e1622" strokeWidth="2" fill="none" />
      ))}
      <g className={lightsOn ? 'bw-twinkle' : undefined}>
        {bulbs.map(([x, y], i) => (
          <g key={i}>
            <rect x={x - 2} y={y - 9} width="4" height="5" fill="#1e1622" />
            <ellipse cx={x} cy={y} rx="4.2" ry="5.4" fill={lightsOn ? colors[i % colors.length] : '#e8e2d2'} />
          </g>
        ))}
      </g>
      {lightsOn && (
        <g opacity={0.5 + 0.5 * night} className="bw-screen">
          {bulbs.map(([x, y], i) => (i % 2 === 0 ? <circle key={i} cx={x} cy={y} r="18" fill={`url(#${id('bulb')})`} /> : null))}
        </g>
      )}
    </g>
  )
}

function Stool({ x }: { x: number }) {
  const y = ROOF_CHESS.seatY
  return (
    <g>
      <path d={`M${x - 14} ${y + 6} L${x - 20} 624 M${x + 14} ${y + 6} L${x + 20} 624 M${x} ${y + 6} V624`} stroke="#4a4a54" strokeWidth="4" />
      <path d={`M${x - 17} 600 h34`} stroke="#4a4a54" strokeWidth="3" />
      <rect x={x - 22} y={y - 4} width="44" height="10" rx="5" fill="#b3261e" />
      <rect x={x - 20} y={y - 4} width="40" height="3" rx="1.5" fill="#d9553e" />
    </g>
  )
}

function Chess() {
  const { table, boardY, stools } = ROOF_CHESS
  const t = table
  const pieces: [number, string, 'k' | 'q' | 'r' | 'b' | 'n' | 'p'][] = [
    [t - 34, '#efe3c4', 'r'],
    [t - 24, '#efe3c4', 'p'],
    [t - 15, '#efe3c4', 'k'],
    [t - 4, '#efe3c4', 'n'],
    [t + 6, '#2b2433', 'p'],
    [t + 14, '#2b2433', 'q'],
    [t + 25, '#2b2433', 'b'],
    [t + 34, '#2b2433', 'p'],
  ]
  const shape = (x: number, c: string, k: string) => {
    const y = boardY - 2
    switch (k) {
      case 'k':
        return <path d={`M${x - 4} ${y} h8 l-1.5 -14 h-5z M${x - 3} ${y - 14} h6 v-3 h-6z M${x - 0.8} ${y - 23} h1.6 v6 h-1.6z M${x - 2.5} ${y - 21} h5 v1.6 h-5z`} fill={c} />
      case 'q':
        return <path d={`M${x - 4} ${y} h8 l-1.5 -12 l2 -6 l-2 2 l-1.5 -3 l-1 3 l-1 -3 l-1.5 3 l-2 -2 l2 6z`} fill={c} />
      case 'r':
        return <path d={`M${x - 4} ${y} h8 l-1 -10 h1 v-4 h-2 v2 h-1.5 v-2 h-1 v2 h-1.5 v-2 h-2 v4 h1z`} fill={c} />
      case 'b':
        return <path d={`M${x - 4} ${y} h8 l-2 -9 q3 -4 -2 -9 q-5 5 -2 9z`} fill={c} />
      case 'n':
        return <path d={`M${x - 4} ${y} h8 l-1 -6 q1 -8 -4 -11 l-1 2 q-4 1 -4 5 l3 0 l-1 4z`} fill={c} />
      default:
        return <path d={`M${x - 3.5} ${y} h7 l-2 -5 a3 3 0 1 0 -3 0z`} fill={c} />
    }
  }
  return (
    <g>
      <ellipse cx={t} cy="626" rx="120" ry="7" fill="#1a0f14" opacity="0.35" />
      <Stool x={stools[0]} />
      <Stool x={stools[1]} />
      {/* the table: a pedestal, a top, the board on it, a clock that is always running */}
      <path d={`M${t - 26} 622 h52 l-8 -8 h-36z`} fill="#3a3036" />
      <rect x={t - 5} y={boardY + 10} width="10" height={614 - boardY - 10} fill="#3a3036" />
      <rect x={t - 50} y={boardY + 4} width="100" height="9" rx="2" fill="#5b3b2c" />
      <path d={`M${t - 46} ${boardY + 4} l6 -6 h80 l6 6z`} fill="#efe3c4" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M${t - 46 + i * 11.5} ${boardY + 4} l${0.75 + i * 0} -3 h10 l0.75 3z`} fill={i % 2 ? '#5b3b2c' : '#efe3c4'} transform={`translate(${1.5 * (4 - i) / 4} 0)`} />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <path key={`b${i}`} d={`M${t - 43 + i * 10.6} ${boardY + 1} l0.6 -3 h9.6 l0.4 3z`} fill={i % 2 ? '#efe3c4' : '#5b3b2c'} />
      ))}
      {pieces.map(([x, c, k], i) => (
        <g key={i} stroke={c === '#efe3c4' ? '#8a7a5a' : '#000'} strokeWidth="0.6">
          {shape(x, c, k)}
        </g>
      ))}
      <g>
        <rect x={t + 44} y={boardY - 18} width="30" height="20" rx="3" fill="#6b4a2a" />
        <circle cx={t + 52} cy={boardY - 8} r="5.5" fill="#f6eedb" />
        <circle cx={t + 66} cy={boardY - 8} r="5.5" fill="#f6eedb" />
        <path d={`M${t + 52} ${boardY - 8} v-4 M${t + 66} ${boardY - 8} l3 -2`} stroke="#2a1d16" strokeWidth="1.4" />
        <rect x={t + 48} y={boardY - 22} width="8" height="4" rx="1.5" fill="#c0442f" />
        <rect x={t + 62} y={boardY - 20} width="8" height="2" rx="1" fill="#2a1d16" />
        <circle cx={t + 66} cy={boardY - 16.5} r="1.6" fill="#ff3b4e" className="bw-rec" />
      </g>
    </g>
  )
}

function Pigeon({ x, y, flip = false, tone = '#8d8a9a' }: { x: number; y: number; flip?: boolean; tone?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <path d="M-14 -6 q2 -10 14 -10 q10 0 12 8 l-2 6 q-10 6 -22 2z" fill={tone} />
      <path d="M-14 -6 l-10 -2 l2 6z" fill="#5e5a6a" />
      <path d="M-4 -14 q8 -2 10 4 q-6 2 -10 -4z" fill="#6e6a7a" />
      <g className="bw-peck">
        <circle cx="9" cy="-16" r="5.5" fill="#7a7788" />
        <path d="M5 -12 q4 4 8 0" stroke="#5e9a8a" strokeWidth="2.4" fill="none" />
        <path d="M14 -17 l4 1.2 l-4 1.2z" fill="#e8a23a" />
        <circle cx="10.5" cy="-17.5" r="1.1" fill="#ff7a3a" />
      </g>
      <path d="M-2 2 v5 M4 2 v5" stroke="#d27a6a" strokeWidth="1.6" />
    </g>
  )
}

function Coop({ note }: { note: string }) {
  // Drawn about x 1035, moved left to stand clear of the tomatoes.
  return (
    <g transform="translate(-30 0)">
      {/* legs, the box, a mesh front, a sloping roof */}
      <path d="M972 600 V476 M1098 600 V476" stroke="#6e4a30" strokeWidth="7" />
      <path d="M972 560 L1098 500" stroke="#6e4a30" strokeWidth="3" />
      <rect x="960" y="404" width="150" height="78" fill="#9a7048" />
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={962 + i * 25} y="404" width="2" height="78" fill="#7e5a38" />
      ))}
      <rect x="976" y="418" width="72" height="54" fill="#2a1d1a" />
      <g stroke="#c9c2b4" strokeWidth="1" opacity="0.7">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${976 + i * 9} 418 v54`} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <path key={`h${i}`} d={`M976 ${418 + i * 9} h72`} />
        ))}
      </g>
      <rect x="1060" y="430" width="34" height="42" fill="#1e1416" />
      <rect x="1056" y="470" width="42" height="5" fill="#7e5a38" />
      <path d="M950 410 L1120 388 L1120 400 L950 422 Z" fill="#5b3b2c" />
      <path d="M950 410 L1120 388" stroke="#7a5238" strokeWidth="3" />
      <Pigeon x={1076} y={472} tone="#9a96a6" />
      <Pigeon x={1010} y={403} flip />
      <Pigeon x={1050} y={398} tone="#b6b2be" />
      <Pigeon x={1300} y={457} flip tone="#7e7a8c" />
      <g transform="rotate(-3 1000 500)">
        <rect x="958" y="486" width="84" height="40" fill="#fbfaf6" />
        <TextBlock x={1000} y={498} w={76} text={note} size={8.4} maxLines={3} lead={1.15} className="bw-t-hand" fill="#3a2419" />
      </g>
      {/* seed on the walkway: somebody feeds them */}
      <g fill="#d8c08a">
        {[[1010, 618], [1018, 622], [1026, 617], [1040, 624], [1004, 626]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />
        ))}
      </g>
    </g>
  )
}

/** A deck chair beside the water tank, and a paperback face down. */
function DeckChair() {
  // Drawn about x 1240, moved beside the tank.
  return (
    <g transform="translate(-580 0)">
      <ellipse cx="1240" cy="626" rx="70" ry="6" fill="#1a0f14" opacity="0.35" />
      <path d="M1190 622 L1270 520 M1290 622 L1220 560 M1180 600 h40" stroke="#c9a46a" strokeWidth="6" strokeLinecap="round" />
      <path d="M1258 528 Q1236 586 1206 600 L1222 604 Q1250 590 1272 534 Z" fill="#efe3c4" />
      <path d="M1262 538 Q1244 582 1214 600 M1266 548 Q1248 586 1220 602" stroke="#c0442f" strokeWidth="5" fill="none" />
      <path d="M1250 520 q14 -6 24 6 l-6 26 q-12 -8 -22 -4z" fill="#5e9fc4" />
      <path d="M1252 524 l-2 30" stroke="#4a86ac" strokeWidth="2" />
      {/* a paperback, face down */}
      <path d="M1306 620 l14 -14 l14 14z" fill="#2f6fcf" />
      <path d="M1320 606 v14" stroke="#1b3f8a" strokeWidth="1.4" />
      <rect x="1300" y="604" width="10" height="14" rx="2" fill="#ebe7ff" transform="rotate(-10 1305 611)" />
    </g>
  )
}

function RightEnd() {
  return (
    <g>
      {/* a dish on the parapet, the fire escape's handrail, a vent, the mast */}
      <g>
        <rect x="1340" y="430" width="6" height="28" fill="#6b6f78" />
        <path d="M1312 434 q12 -30 50 -30 q-8 28 -50 30z" fill="#d8d6d0" />
        <path d="M1336 420 l12 -6" stroke="#6b6f78" strokeWidth="2.4" />
      </g>
      <path d="M1380 600 V470 q0 -36 30 -36 q30 0 30 36 V600" stroke="#3a3036" strokeWidth="5" fill="none" />
      <path d="M1394 600 V474 q0 -22 16 -22 q16 0 16 22 V600" stroke="#3a3036" strokeWidth="3" fill="none" />
      <g>
        <rect x="1468" y="420" width="22" height={WALL_BASE - 420} fill="#9aa0a8" />
        <rect x="1462" y="412" width="34" height="12" rx="3" fill="#6b7078" />
        <Steam x={1479} y={410} />
      </g>
      <g>
        <rect x="1510" y="40" width="5" height={WALL_BASE - 40} fill="#4a4a54" />
        {[120, 220, 320, 420].map((y) => (
          <path key={y} d={`M1512 ${y} l-22 40 M1512 ${y} l22 40`} stroke="#4a4a54" strokeWidth="1.6" />
        ))}
        <circle cx="1512" cy="38" r="4" fill="#ff3b4e" className="bw-rec" />
      </g>
    </g>
  )
}
