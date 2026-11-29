// The stretch of street in front of the building (user, 2026-11-28: "Having a street is fine. A bodega or cafe,
// or some place to buy food, is fine but a lot of it is just him being in his apartment complex."): the front
// door and steps of The Halcyon at Fogbottom, Fogbottom Provisions with its serving window and Mr. Pickles, and
// the roadworks and the fence that close the two ends, under a sky that keeps the game's time.
//
// Drawn in world pixels (PX_PER_PACE per pace, x = 0 at the street's left end) as stacked layers: the sky, two
// skylines in parallax, then the street. The camera only moves the layers (CSS transforms), so walking does not
// redraw the street. `children` are drawn in the street's own coordinates, between the street and its lamp posts:
// put the avatar at x = paces * PX_PER_PACE with its feet on GROUND_Y, and the bodega's owner (Regular) on
// BODEGA_SILL.
import { memo, useId, useMemo } from 'react'
import type { ReactNode } from 'react'
import { mixColor, skyAt } from '../shell/model'
import { AVATAR_SIZE } from './Avatar'
import './StreetScene.css'

/** The view the street draws into: the stage's view area under the HUD. */
export const STREET_VIEW = { w: 1440, h: 840 } as const
export const PX_PER_PACE = 8
/** The street's walkable length in paces (world.md). */
export const STREET_LEN = 200
/** Where feet go: the middle of the sidewalk. */
export const GROUND_Y = 700
/** A standing person's height on the street, px: the Avatar's and the Regular's `size`. */
export const STREET_AVATAR_SIZE = AVATAR_SIZE.street

export type StreetSpot = 'entrance' | 'bodega'
/** Where each spot is, in paces from the left end (world.md). */
export const STREET_SPOTS: Record<StreetSpot, number> = { entrance: 50, bodega: 140 }

// The drawing runs past both ends, so the roadworks and the fence show beyond where you can walk.
const WORLD_L = -200
const WORLD_R = STREET_LEN * PX_PER_PACE + 200
const WORLD_W = WORLD_R - WORLD_L
const BASE_Y = 640 // where the buildings meet the sidewalk
const CURB_Y = 752
const CAM_MIN = WORLD_L + STREET_VIEW.w / 2
const CAM_MAX = WORLD_R - STREET_VIEW.w / 2
const FAR_K = 0.25
const MID_K = 0.5

const HALCYON_X = STREET_SPOTS.entrance * PX_PER_PACE - 360
const BODEGA_X = STREET_SPOTS.bodega * PX_PER_PACE - 260
/** The middle of the top of the bodega's serving-window sill, in the street's px: Regular "owner" goes here. */
export const BODEGA_SILL = { x: STREET_SPOTS.bodega * PX_PER_PACE, y: 596 } as const

/** The camera for a player at `x` paces: centred on them, kept inside the drawn street. In paces. */
export function streetCamera(x: number): number {
  return Math.min(CAM_MAX, Math.max(CAM_MIN, x * PX_PER_PACE)) / PX_PER_PACE
}

/** The writing on the street, so the content's writers can replace it. Each card grows to fit up to six lines. */
export interface StreetSigns {
  /** Three hand-written notices round the serving window. */
  bodegaWindow: [string, string, string]
  /** Under the ROAD WORK sign at the left end. */
  roadworks: string
  /** On the fence at the right end. */
  fence: string
  /** Flyers on the lamp posts and the hoarding. */
  posters: string[]
}

/** The content unit's words for the street (the writers' draft street.final.json, "scenery"). */
export const STREET_SIGNS: StreetSigns = {
  bodegaWindow: ['CAT IS NOT LOST. CAT IS STAFF.', 'Burrito: same as the app, minus the app.', 'Tabs due Friday. I know who you are.'],
  roadworks: 'ROAD CLOSED. DETOUR UNDER REVIEW SINCE 2019.',
  fence: 'COMING SOON: MORE WORLD. PENDING BUDGET APPROVAL.',
  posters: ['LOST: one Series A. Last seen Q3.', 'GUITAR LESSONS from Claude (a man). Unrelated.', "BLITZ LESSONS, rooftop. Bring a coat. You'll lose.", 'STOOP SALE: 40 lanyards, gently worn.'],
}

const NIGHT = '#141a3c'
/** Dusk's grade: light faces go rose, shadow faces go violet. */
const DUSK_LIT = '#ff8c64'
const DUSK_SHADE = '#3e3a78'

const clamp01 = (x: number) => (x > 1 ? 1 : x > 0 ? x : 0)
const ramp = (minute: number, from: number, to: number) => clamp01((minute - from) / (to - from))

/** How the street is lit at `minute`, each 0..1. The sky is the bedroom's (skyAt); this is the light on the street. */
export interface StreetLight {
  /** Late afternoon into dusk: the warm grade, from 3 PM, strongest 5:40 to 6:20 PM, gone by 8 PM. */
  warm: number
  /** The dark, from 5 PM, full by 8:15 PM. */
  dark: number
  /** The street lamps: on from about 6 PM. */
  lamps: number
  /** Lit windows: the first from 6 PM, all of them by 7:30 PM. */
  windows: number
}

export function streetLight(minute: number): StreetLight {
  return {
    warm: Math.min(ramp(minute, 15 * 60, 17 * 60 + 40), 1 - ramp(minute, 18 * 60 + 20, 20 * 60)),
    dark: ramp(minute, 17 * 60, 20 * 60 + 15),
    lamps: ramp(minute, 17 * 60 + 55, 18 * 60 + 15),
    windows: ramp(minute, 18 * 60, 19 * 60 + 30),
  }
}

type Tint = (hex: string) => string

const luma = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
}

/** A colour under the street's light: graded toward dusk by how light it is, then darkened toward NIGHT by `k`. */
function tinter(warm: number, dark: number, k = 0.55): Tint {
  return (hex) => {
    const grade = mixColor(DUSK_SHADE, DUSK_LIT, clamp01((luma(hex) - 0.2) / 0.5))
    return mixColor(mixColor(hex, grade, warm * 0.36), NIGHT, dark * k)
  }
}

/** The tints a part of the street draws with: walls and things, paper (stays pale), and paper under a lamp. */
interface Tints {
  t: Tint
  paper: Tint
  lampPaper: Tint
}

function tints(warm: number, dark: number): Tints {
  return { t: tinter(warm, dark), paper: tinter(warm, dark, 0.42), lampPaper: tinter(warm, dark, 0.24) }
}

/** A line's rough width in lowercase letters: capitals and digits run wide, spaces and stops narrow. */
function widthOf(line: string): number {
  let n = 0
  for (const c of line) n += /[A-Z0-9MW?]/.test(c) ? 1.3 : /[\s.,:;'!()il]/.test(c) ? 0.5 : 1
  return n
}

/** Greedy word wrap to lines at most `max` lowercase letters wide (widthOf); a longer word gets a line of its own. */
export function wrapWords(text: string, max: number): string[] {
  const lines: string[] = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1]
    if (last !== undefined && widthOf(`${last} ${word}`) <= max) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}

/** The most lines any card on the street shows. */
const MAX_LINES = 6

interface StreetSceneProps {
  /** The game clock: minutes since the day's midnight (it may run past 24:00). */
  minute: number
  /** The world point at the centre of the view, in paces. streetCamera() gives one that stays inside the street. */
  cameraX: number
  signs?: Partial<StreetSigns>
  children?: ReactNode
}

export function StreetScene({ minute, cameraX, signs, children }: StreetSceneProps) {
  // The light changes slowly; redraw the street only when it has changed enough to see.
  const light = streetLight(minute)
  const q = (v: number) => Math.round(v * 20) / 20
  const lp: StreetLight = { warm: q(light.warm), dark: q(light.dark), lamps: q(light.lamps), windows: q(light.windows) }
  const text = useMemo(() => ({ ...STREET_SIGNS, ...signs }), [signs])
  // Each street's gradients get their own ids, so two streets on one page (the gallery) keep their own skies.
  const uid = useId().replace(/:/g, '')
  const cam = Math.min(CAM_MAX, Math.max(CAM_MIN, cameraX * PX_PER_PACE))
  const along = cam - CAM_MIN
  // People on the street take its light too: dimmer and a little warmer at dusk, dim and cool at night.
  const people = lp.dark > 0 || lp.warm > 0 ? `sepia(${0.24 * lp.warm}) brightness(${1 - 0.28 * lp.dark}) saturate(${1 - 0.15 * lp.dark})` : undefined
  return (
    <div className="st" role="img" aria-label="The street outside: your building's front steps, a corner shop, roadworks at one end and a fence at the other">
      <Sky minute={Math.round(minute)} uid={uid} />
      <svg className="st-layer" viewBox={`0 0 ${FAR_W} 840`} width={FAR_W} height={840} style={{ transform: `translateX(${-along * FAR_K}px)` }} aria-hidden="true">
        <FarSkyline warm={lp.warm} dark={lp.dark} windows={lp.windows} />
      </svg>
      <svg className="st-layer" viewBox={`0 0 ${MID_W} 840`} width={MID_W} height={840} style={{ transform: `translateX(${-along * MID_K}px)` }} aria-hidden="true">
        <MidRoofs warm={lp.warm} dark={lp.dark} windows={lp.windows} />
      </svg>
      <svg className="st-layer" viewBox={`${WORLD_L} 0 ${WORLD_W} 840`} width={WORLD_W} height={840} style={{ transform: `translateX(${WORLD_L - cam + STREET_VIEW.w / 2}px)` }} aria-hidden="true">
        <defs>
          <radialGradient id={`st-pool${uid}`}>
            <stop offset="0" stopColor="#ffd58a" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffd58a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`st-cone${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe2a6" stopOpacity="0.42" />
            <stop offset="1" stopColor="#ffe2a6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <Street {...lp} text={text} uid={uid} />
        <g style={{ filter: people }}>{children}</g>
        <Front {...lp} text={text} uid={uid} />
      </svg>
    </div>
  )
}

// ---------- the sky ----------

const STARS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 317) % 1440, y: 20 + ((i * 131) % 330), r: i % 5 === 0 ? 1.6 : 1.1 }))

const Sky = memo(function Sky({ minute, uid }: { minute: number; uid: string }) {
  const sky = skyAt(minute)
  // The sun and the moon cross the open sky over the shop (the Halcyon hides the left of it).
  const bx = 1000 + 400 * sky.body.x
  const by = 40 + 150 * sky.body.y
  const cloud = mixColor('#fff6e8', '#ffb38a', streetLight(minute).warm * 0.7)
  return (
    <svg className="st-sky" viewBox="0 0 1440 840" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`st-sky${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky.top} />
          <stop offset="0.75" stopColor={sky.low} />
        </linearGradient>
        <radialGradient id={`st-sun${uid}`}>
          <stop offset="0" stopColor="#fff4c2" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`st-moon${uid}`}>
          <stop offset="0" stopColor="#fff1c9" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff1c9" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="840" fill={`url(#st-sky${uid})`} />
      <g fill="#fff" opacity={sky.night}>
        {STARS.map((s) => (
          <circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r={s.r} />
        ))}
      </g>
      {sky.body.kind === 'sun' ? (
        <g>
          <circle cx={bx} cy={by} r="120" fill={`url(#st-sun${uid})`} />
          <circle cx={bx} cy={by} r="32" fill="#fff3c4" />
        </g>
      ) : (
        <g>
          <circle cx={bx} cy={by} r="110" fill={`url(#st-moon${uid})`} />
          <circle cx={bx} cy={by} r="30" fill="#fff1c9" />
          <circle cx={bx - 9} cy={by - 8} r="5" fill="#efdcaa" />
          <circle cx={bx + 8} cy={by + 9} r="4" fill="#efdcaa" />
          <circle cx={bx + 11} cy={by - 10} r="2.6" fill="#efdcaa" />
        </g>
      )}
      <g className="st-clouds" fill={cloud} opacity={(1 - sky.night) * 0.85}>
        {[[880, 70, 0.8], [1180, 150, 1.1], [1380, 60, 0.9]].map(([x, y, k]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
            <rect x="-70" y="0" width="150" height="22" rx="11" />
            <rect x="-34" y="-16" width="70" height="26" rx="13" />
            <rect x="6" y="-26" width="44" height="30" rx="15" />
          </g>
        ))}
      </g>
    </svg>
  )
})

// ---------- the skylines behind ----------

const FAR_W = 1440 + Math.ceil((CAM_MAX - CAM_MIN) * FAR_K) + 40
const MID_W = 1440 + Math.ceil((CAM_MAX - CAM_MIN) * MID_K) + 40

/** Deterministic noise for the skylines: no Math.random, so every render draws the same city. */
const noise = (i: number, salt: number) => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return v - Math.floor(v)
}

const FAR_TOWERS = Array.from({ length: Math.ceil(FAR_W / 82) + 1 }, (_, i) => {
  const w = 60 + Math.round(noise(i, 1) * 80)
  return { x: i * 82 - 20 + Math.round(noise(i, 2) * 30), w, top: 110 + Math.round(noise(i, 3) * 200), cap: Math.floor(noise(i, 4) * 4) }
})

interface SkylineProps {
  warm: number
  dark: number
  windows: number
}

const FarSkyline = memo(function FarSkyline({ warm, dark, windows }: SkylineProps) {
  const body = mixColor(mixColor('#9aa6cf', '#9a7aa0', warm * 0.6), '#1b2249', dark)
  const edge = mixColor(mixColor('#aeb8dc', '#e0a08a', warm * 0.6), '#232b58', dark)
  return (
    <g>
      {FAR_TOWERS.map((t, i) => (
        <g key={i}>
          <rect x={t.x} y={t.top} width={t.w} height={840 - t.top} fill={body} />
          <rect x={t.x} y={t.top} width={6} height={840 - t.top} fill={edge} />
          {t.cap === 1 && <rect x={t.x + t.w / 2 - 1.5} y={t.top - 50} width="3" height="50" fill={body} />}
          {t.cap === 2 && <rect x={t.x + 10} y={t.top - 22} width={t.w - 20} height="22" fill={body} />}
          {t.cap === 3 && <path d={`M${t.x} ${t.top} L${t.x + t.w / 2} ${t.top - 30} L${t.x + t.w} ${t.top} Z`} fill={body} />}
          <g fill="#ffd27a" opacity={windows * 0.9}>
            {Array.from({ length: 14 }, (_, n) =>
              noise(i * 20 + n, 5) > 0.45 ? <rect key={n} x={t.x + 12 + (n % 3) * ((t.w - 24) / 3)} y={t.top + 18 + Math.floor(n / 3) * 36} width="5" height="7" /> : null,
            )}
          </g>
        </g>
      ))}
    </g>
  )
})

const MID_BLOCKS = Array.from({ length: Math.ceil(MID_W / 150) + 1 }, (_, i) => {
  const w = 120 + Math.round(noise(i, 7) * 90)
  return { x: i * 150 - 30, w, top: 150 + Math.round(noise(i, 8) * 120), tank: noise(i, 9) > 0.55, chimney: noise(i, 10) > 0.5 }
})

const MidRoofs = memo(function MidRoofs({ warm, dark: night, windows }: SkylineProps) {
  const body = mixColor(mixColor('#76709a', '#8a5a7a', warm * 0.5), '#12163a', night)
  const dark = mixColor(mixColor('#5f5a82', '#6a4262', warm * 0.5), '#0d1030', night)
  const tank = mixColor(mixColor('#6b4a3a', '#5a3a4a', warm * 0.5), '#1a1530', night)
  return (
    <g>
      {MID_BLOCKS.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={b.top} width={b.w} height={840 - b.top} fill={i % 2 ? body : dark} />
          <rect x={b.x - 4} y={b.top - 8} width={b.w + 8} height="10" fill={dark} />
          {b.chimney && <rect x={b.x + 18} y={b.top - 34} width="16" height="30" fill={dark} />}
          {b.tank && (
            <g transform={`translate(${b.x + b.w - 60} ${b.top - 8})`}>
              <path d="M6 0 L10 -26 M38 0 L34 -26 M14 0 L16 -26 M30 0 L28 -26" stroke={tank} strokeWidth="3" />
              <rect x="4" y="-66" width="36" height="42" fill={tank} />
              <path d="M2 -66 L22 -84 L42 -66 Z" fill={tank} />
              <path d="M4 -52 H40 M4 -38 H40" stroke={dark} strokeWidth="2" />
            </g>
          )}
          <g fill="#ffcf85" opacity={windows * 0.85}>
            {Array.from({ length: 12 }, (_, n) =>
              noise(i * 30 + n, 11) > 0.5 ? <rect key={n} x={b.x + 14 + (n % 4) * ((b.w - 28) / 4)} y={b.top + 24 + Math.floor(n / 4) * 46} width="12" height="16" /> : null,
            )}
          </g>
        </g>
      ))}
      {/* a crane over the site past the fence, working on whatever the dead end will be; its jib rides below the
          band the sun and the moon cross (y 20 to 135), so neither ever sits on it */}
      <g transform={`translate(${MID_W - 300} 100)`} stroke={dark} fill="none">
        <path d="M0 840 V100 M24 840 V100 M0 100 H24" strokeWidth="5" />
        <path d="M0 140 L24 180 L0 220 L24 260 L0 300 L24 340 L0 380 L24 420 L0 460 L24 500" strokeWidth="2.4" />
        <path d="M-200 100 H120 M-200 84 H120 M12 84 L12 50 M12 50 L-200 84 M12 50 L120 84" strokeWidth="4" />
        <path d="M-150 100 V240" strokeWidth="2" />
        <rect x="-160" y="238" width="20" height="14" fill={dark} />
        <circle cx="12" cy="46" r="4" fill="#ff3b4e" stroke="none" opacity={0.4 + 0.6 * night} className="st-blink" />
      </g>
    </g>
  )
})

// ---------- the street ----------

interface PartProps extends StreetLight {
  /** The street's id suffix for its gradients and patterns. */
  uid: string
}

/** A sash window: trim, glass, bars, sill and lintel. `lit` is the warm light inside at night (0..1). */
function Window({ x, y, w = 74, h = 100, t, lit = 0, curtain }: { x: number; y: number; w?: number; h?: number; t: Tint; lit?: number; curtain?: string }) {
  return (
    <g>
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} fill={t('#e7d8bb')} />
      <rect x={x} y={y} width={w} height={h} fill={t('#38425f')} />
      <path d={`M${x + 8} ${y + h - 10} L${x + w - 26} ${y + 10}`} stroke={t('#6f86b8')} strokeWidth="8" opacity="0.35" />
      {lit > 0 && <rect x={x} y={y} width={w} height={h} fill="#ffcf85" opacity={lit} className="st-glow" />}
      {curtain && (
        <g fill={t(curtain)}>
          <path d={`M${x} ${y} h${w * 0.3} q-6 ${h * 0.5} 0 ${h} h-${w * 0.3} Z`} />
          <path d={`M${x + w} ${y} h-${w * 0.3} q6 ${h * 0.5} 0 ${h} h${w * 0.3} Z`} />
        </g>
      )}
      <path d={`M${x} ${y + h / 2} H${x + w} M${x + w / 2} ${y} V${y + h}`} stroke={t('#e7d8bb')} strokeWidth="4" />
      <rect x={x - 10} y={y + h + 5} width={w + 20} height="8" fill={t('#cdb994')} />
      <rect x={x - 8} y={y - 15} width={w + 16} height="10" fill={t('#cdb994')} />
    </g>
  )
}

/** Bricks: mortar lines over a fill. */
function Bricks({ x, y, w, h, fill, t }: { x: number; y: number; w: number; h: number; fill: string; t: Tint }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={t(fill)} />
      <g stroke="#000" strokeOpacity="0.13" strokeWidth="1.4">
        {Array.from({ length: Math.ceil(h / 14) }, (_, r) => (
          <path key={r} d={`M${x} ${y + r * 14} H${x + w}`} />
        ))}
      </g>
    </g>
  )
}

/** Lines of text, centred under each other. */
function Lines({ x, y, lines, className, step }: { x: number; y: number; lines: string[]; className: string; step: number }) {
  return (
    <g>
      {lines.map((l, i) => (
        <text key={i} x={x} y={y + i * step} textAnchor="middle" className={className}>
          {l}
        </text>
      ))}
    </g>
  )
}

const Street = memo(function Street({ warm, dark, lamps, windows, text, uid }: PartProps & { text: StreetSigns }) {
  const tn = tints(warm, dark)
  return (
    <g>
      <RoadworksSite t={tn.t} />
      <Alley t={tn.t} glow={windows} />
      <Halcyon tn={tn} dark={dark} lamps={lamps} windows={windows} />
      <Bodega tn={tn} dark={dark} windows={windows} notes={text.bodegaWindow} />
      <Hoarding tn={tn} posters={[text.posters[0] ?? '', ...text.posters.slice(3)]} />
      <Sidewalk t={tn.t} />
      <Litter tn={tn} />
      {/* the dig goes on the sidewalk, so it is drawn over it: you stop beside its barricade */}
      <RoadworksDig tn={tn} dark={dark} label={text.roadworks} />
      <Fence tn={tn} label={text.fence} uid={uid} />
    </g>
  )
})

function Sidewalk({ t }: { t: Tint }) {
  return (
    <g>
      <rect x={WORLD_L} y={BASE_Y} width={WORLD_W} height={CURB_Y - BASE_Y} fill={t('#a3959a')} />
      <rect x={WORLD_L} y={BASE_Y} width={WORLD_W} height="12" fill="#000" opacity="0.12" />
      <path d={`M${WORLD_L} 694 H${WORLD_R}`} stroke={t('#b8acae')} strokeWidth="2" />
      <g stroke={t('#8a7c82')} strokeWidth="2">
        {Array.from({ length: Math.ceil(WORLD_W / 96) }, (_, i) => (
          <path key={i} d={`M${WORLD_L + i * 96} ${BASE_Y + 12} V${CURB_Y}`} />
        ))}
      </g>
      {/* a cellar hatch in front of the shop, and a crack the city knows about */}
      <rect x={BODEGA_X + 380} y="660" width="96" height="30" fill={t('#6b6470')} />
      <path d={`M${BODEGA_X + 428} 660 V690`} stroke={t('#4a4454')} strokeWidth="2" />
      <path d="M600 712 l14 6 l10 -4 l18 8" stroke={t('#7d6f76')} strokeWidth="1.6" fill="none" />
      <rect x={WORLD_L} y={CURB_Y} width={WORLD_W} height="8" fill={t('#cfc3ba')} />
      <rect x={WORLD_L} y={CURB_Y + 8} width={WORLD_W} height="10" fill={t('#6f6468')} />
      <rect x={WORLD_L} y={CURB_Y + 18} width={WORLD_W} height={840 - CURB_Y - 18} fill={t('#3c3646')} />
      <g fill={t('#cdbf86')} opacity="0.7">
        {Array.from({ length: Math.ceil(WORLD_W / 160) }, (_, i) => (
          <rect key={i} x={WORLD_L + i * 160 + 40} y="814" width="70" height="6" />
        ))}
      </g>
      <ellipse cx="980" cy="796" rx="34" ry="7" fill={t('#2e2936')} />
      <ellipse cx="980" cy="795" rx="28" ry="5" fill="none" stroke={t('#4a4454')} strokeWidth="2" />
    </g>
  )
}

/** What lives on the paving: bags out by the Halcyon's can, a free-paper box, chalk hexes, a bike on the lamp. */
function Litter({ tn }: { tn: Tints }) {
  const { t, paper } = tn
  const chalk = paper('#f4efe3')
  return (
    <g>
      {/* two bags beside the building's can, waiting for Thursday */}
      <g transform={`translate(${HALCYON_X + 64} 0)`}>
        <path d="M0 646 C-6 628 6 614 18 612 C14 606 16 600 22 598 C26 602 26 608 24 612 C40 616 46 630 42 646 Z" fill={t('#2a2630')} />
        <path d="M6 628 q10 -8 20 -4 M18 612 h8" stroke={t('#4a4454')} strokeWidth="2" fill="none" />
        <path d="M34 648 C30 632 38 624 50 623 C48 618 50 613 55 612 C58 616 58 620 56 623 C68 628 72 640 68 648 Z" fill={t('#3a3442')} />
        <path d="M42 638 q8 -6 18 -2 M50 623 h7" stroke={t('#57506a')} strokeWidth="2" fill="none" />
      </g>
      {/* a free-paper box, chained to nothing */}
      <g transform={`translate(${HALCYON_X + 560} 0)`}>
        <rect x="0" y="604" width="44" height="54" rx="3" fill={t('#2f6fcf')} />
        <rect x="0" y="604" width="44" height="8" rx="3" fill={t('#2559a8')} />
        <rect x="6" y="616" width="32" height="22" rx="2" fill={paper('#e8e4d8')} />
        <path d="M10 622 h24 M10 627 h18 M10 632 h22" stroke={t('#8a8a92')} strokeWidth="1.6" />
        <rect x="16" y="642" width="12" height="4" rx="1" fill={t('#1e2a4a')} />
        <path d="M6 658 v6 M38 658 v6" stroke={t('#1e2a4a')} strokeWidth="4" />
      </g>
      {/* a chalk hopscotch in hexes, signed by whoever lives in 2C's grandson */}
      <g stroke={chalk} strokeWidth="2" fill="none" opacity="0.55" transform={`translate(${HALCYON_X + 520} 724) scale(1 0.42)`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${i * 40 - 20} 0 l10 -17 h20 l10 17 l-10 17 h-20 Z`} />
        ))}
        <path d="M184 -8 q12 -18 24 0 q-12 18 -24 0" />
      </g>
      {/* a bike locked to the lamp post between the Halcyon and the shop; the post is drawn in front of it */}
      <g transform={`translate(${LAMPS[1]! - 58} 690)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="0" cy="-30" r="29" stroke={t('#1e1a22')} strokeWidth="4" />
        <circle cx="96" cy="-30" r="29" stroke={t('#1e1a22')} strokeWidth="4" />
        <circle cx="0" cy="-30" r="3" fill={t('#9aa0a8')} stroke="none" />
        <circle cx="96" cy="-30" r="3" fill={t('#9aa0a8')} stroke="none" />
        <path d="M0 -30 L36 -32 L26 -74 M36 -32 L76 -70 L26 -74 M76 -70 L96 -30 M76 -70 L72 -84" stroke={t('#3fae9a')} strokeWidth="5" />
        <path d="M16 -80 h20 M64 -86 h16" stroke={t('#1e1a22')} strokeWidth="5" />
        <circle cx="36" cy="-32" r="6" stroke={t('#1e1a22')} strokeWidth="3" />
        <path d="M44 -46 c6 -8 18 -8 22 2 c-4 8 -16 8 -22 -2" stroke={t('#d9a12a')} strokeWidth="3" />
      </g>
    </g>
  )
}

/** The left end, the building next door: in scaffolding and green netting, as it has been since before you moved in. */
function RoadworksSite({ t }: { t: Tint }) {
  const w = HALCYON_X - WORLD_L
  return (
    <g>
      <rect x={WORLD_L} y="-10" width={w} height={BASE_Y + 10} fill={t('#7c6f86')} />
      <g fill={t('#6a5e74')}>
        {[60, 200, 340].map((y) => (
          <rect key={y} x={WORLD_L + 40} y={y} width="70" height="96" />
        ))}
        {[60, 200, 340].map((y) => (
          <rect key={y} x={WORLD_L + 150} y={y} width="70" height="96" />
        ))}
      </g>
      <rect x={WORLD_L} y="40" width={w} height="320" fill={t('#3e7a5e')} opacity="0.55" />
      <g stroke={t('#9aa0a8')} strokeWidth="4">
        {[WORLD_L + 16, WORLD_L + 130, WORLD_L + 230].map((x) => (
          <path key={x} d={`M${x} 0 V${BASE_Y}`} />
        ))}
        {[40, 180, 320, 460].map((y) => (
          <path key={y} d={`M${WORLD_L} ${y} H${HALCYON_X}`} />
        ))}
        <path d={`M${WORLD_L + 16} 180 L${WORLD_L + 130} 320 L${WORLD_L + 230} 460`} strokeWidth="3" />
      </g>
      <g fill={t('#c9a46a')}>
        {[180, 320, 460].map((y) => (
          <rect key={y} x={WORLD_L} y={y - 8} width={w} height="8" />
        ))}
      </g>
    </g>
  )
}

/** A road barricade seen face on: two striped boards on splayed legs, its feet at `y`. */
function Barricade({ x, y, w, tn, lamp, dark }: { x: number; y: number; w: number; tn: Tints; lamp?: boolean; dark: number }) {
  const { t, paper } = tn
  const white = paper('#fff4e0')
  const orange = paper('#f07a2a')
  const stripes = (top: number, h: number) => (
    <g>
      <rect x="0" y={top} width={w} height={h} fill={white} />
      <g fill={orange}>
        {Array.from({ length: Math.floor((w - 13 - h / 2) / 20) + 1 }, (_, i) => (
          <path key={i} d={`M${4 + i * 20} ${top + h} l${h / 2} ${-h} h9 l${-h / 2} ${h} Z`} />
        ))}
      </g>
      <rect x="0" y={top} width={w} height={h} fill="none" stroke={t('#2a2a30')} strokeWidth="1.6" />
    </g>
  )
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M8 0 L16 -84 M${w - 8} 0 L${w - 16} -84`} stroke={t('#2a2a30')} strokeWidth="5" strokeLinecap="round" />
      <path d={`M2 0 h14 M${w - 16} 0 h14`} stroke={t('#2a2a30')} strokeWidth="4" strokeLinecap="round" />
      {stripes(-84, 20)}
      {stripes(-50, 12)}
      {lamp && (
        <g transform={`translate(${w - 10} -84)`}>
          <rect x="-5" y="-12" width="10" height="12" rx="2" fill={t('#2a2a30')} />
          <circle cx="0" cy="-16" r="6" fill="#ffc14d" className="st-blink" opacity={0.55 + 0.45 * dark} />
        </g>
      )}
    </g>
  )
}

/** A traffic cone, `s` times the size of the small one, its base at (x, y). */
function Cone({ x, y, s, tn }: { x: number; y: number; s: number; tn: Tints }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-12 0 L-3 -38 H3 L12 0 Z" fill={tn.paper('#f07a2a')} />
      <rect x="-7" y="-24" width="14" height="6" fill={tn.paper('#fff4e0')} />
      <rect x="-16" y="-2" width="32" height="5" rx="2" fill={tn.paper('#d9612a')} />
    </g>
  )
}

/** The dig in the sidewalk at the left end: the hole, its barricades and cones, and the sign about it. */
function RoadworksDig({ tn, dark, label }: { tn: Tints; dark: number; label: string }) {
  const { t, paper } = tn
  const plate = wrapWords(label, 15).slice(0, MAX_LINES)
  return (
    <g>
      {/* the hole, through the paving and the curb, a pipe in the bottom of it and the dirt that came out */}
      <path d={`M${WORLD_L} 664 Q${WORLD_L + 60} 656 ${WORLD_L + 112} 664 L${WORLD_L + 120} ${CURB_Y + 18} H${WORLD_L} Z`} fill={t('#3e2c22')} />
      <path d={`M${WORLD_L} 664 Q${WORLD_L + 60} 656 ${WORLD_L + 112} 664 L${WORLD_L + 113} 672 Q${WORLD_L + 60} 664 ${WORLD_L} 672 Z`} fill={t('#7a5a40')} />
      <rect x={WORLD_L} y="724" width="118" height="12" rx="5" fill={t('#5b6a74')} />
      <rect x={WORLD_L} y="724" width="118" height="3" fill={t('#7d8c96')} />
      <path d={`M${WORLD_L + 100} 664 Q${WORLD_L + 116} 636 ${WORLD_L + 140} 646 Q${WORLD_L + 156} 640 ${WORLD_L + 166} 664 Z`} fill={t('#7a5a40')} />
      <path d={`M${WORLD_L + 124} 650 l6 -3 M${WORLD_L + 144} 652 l5 2`} stroke={t('#5a4030')} strokeWidth="2.4" strokeLinecap="round" />
      <Barricade x={WORLD_L + 4} y={662} w={96} tn={tn} dark={dark} />
      {/* the sign, on its pole behind the barricade */}
      <g transform="translate(-112 -16)">
        <rect x="-3" y="552" width="6" height={716 - 552} fill={t('#2a2a30')} />
        <path d="M0 480 L38 518 L0 556 L-38 518 Z" fill={paper('#f2a33a')} stroke="#1e1622" strokeWidth="3" />
        <text x="0" y="515" textAnchor="middle" className="st-t-road">ROAD</text>
        <text x="0" y="528" textAnchor="middle" className="st-t-road">WORK</text>
        <rect x="-58" y="562" width="116" height={10 + plate.length * 14} rx="3" fill={paper('#fff4e0')} stroke="#1e1622" strokeWidth="2" />
        <Lines x={0} y={577} lines={plate} className="st-t-plate" step={14} />
      </g>
      {/* the barricade across the sidewalk: the street ends here, for you */}
      <Barricade x={-96} y={700} w={88} tn={tn} lamp dark={dark} />
      <Cone x={-58} y={740} s={1.5} tn={tn} />
    </g>
  )
}

/** The gap between the Halcyon and the shop: a gate, the building's bins, a fire escape's last ladder. */
function Alley({ t, glow }: { t: Tint; glow: number }) {
  const x0 = HALCYON_X + 720
  return (
    <g>
      <rect x={x0} y="160" width={BODEGA_X - x0} height={BASE_Y - 160} fill={t('#2a2030')} />
      <path d={`M${x0} 160 H${BODEGA_X} V240 L${x0} 300 Z`} fill={t('#3a2c3e')} />
      <rect x={x0 + 30} y="300" width="40" height="56" fill="#ffcf85" opacity={0.15 + 0.6 * glow} />
      <g stroke={t('#1e1a22')} strokeWidth="3">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${x0 + 6 + i * 11} 500 V${BASE_Y}`} />
        ))}
        <path d={`M${x0 + 2} 500 H${BODEGA_X - 2} M${x0 + 2} 540 H${BODEGA_X - 2}`} />
      </g>
      <g transform={`translate(${x0 + 14} 0)`}>
        <rect x="0" y="584" width="40" height="56" rx="4" fill={t('#2f5a45')} />
        <rect x="-3" y="578" width="46" height="9" rx="3" fill={t('#24473a')} />
        <rect x="44" y="590" width="36" height="50" rx="4" fill={t('#3a5f9a')} />
        <rect x="41" y="584" width="42" height="9" rx="3" fill={t('#2f4f80')} />
        <path d="M56 610 l6 -6 l6 6 M62 604 v14" stroke={t('#dfe9ff')} strokeWidth="2.4" fill="none" />
      </g>
    </g>
  )
}

/** The Halcyon at Fogbottom: your building, all eight floors of it, of which the street sees three. */
function Halcyon({ tn, dark, lamps, windows }: { tn: Tints; dark: number; lamps: number; windows: number }) {
  const { t, paper } = tn
  const bays = [72, 216, 360, 504, 648]
  const rows = [14, 196]
  // Some flats light up as soon as it dims, the rest by 7:30 PM.
  const lit = (f: number, b: number) => ((f * 7 + b * 3) % 5 < 3 ? Math.min(1, windows * ((f + b) % 2 ? 1 : 2)) : 0)
  const stone = t('#bda988')
  return (
    <g transform={`translate(${HALCYON_X} 0)`}>
      <Bricks x={0} y={-10} w={720} h={392} fill="#8f4c3c" t={t} />
      <rect x="0" y="168" width="720" height="10" fill={stone} />
      {rows.map((y, f) =>
        bays.map((cx, b) =>
          f === 0 && b === 1 ? (
            <YourWindow key={b} x={cx - 40} y={y} t={t} dark={dark} />
          ) : (
            <Window key={b} x={cx - 40} y={y} w={80} h={118} t={t} lit={lit(f, b) * 0.9} curtain={(f + b) % 3 === 0 ? '#b8746a' : (f + b) % 4 === 1 ? '#6c8a6a' : undefined} />
          ),
        ),
      )}
      {/* somebody's air conditioner, dripping since 2019 */}
      <g transform="translate(616 296)">
        <rect x="0" y="0" width="60" height="34" rx="3" fill={t('#c9ccd4')} />
        <g stroke={t('#9aa0a8')} strokeWidth="2">
          {[8, 16, 24].map((y) => (
            <path key={y} d={`M6 ${y} H54`} />
          ))}
        </g>
      </g>
      {/* the fire escape down the right-hand bays */}
      <g stroke={t('#1e1a22')} fill="none">
        {[150, 334].map((y) => (
          <g key={y}>
            <path d={`M436 ${y} H700`} strokeWidth="5" />
            <path d={`M436 ${y - 28} H700`} strokeWidth="2" />
            {Array.from({ length: 14 }, (_, i) => (
              <path key={i} d={`M${436 + i * 20} ${y} V${y - 28}`} strokeWidth="1.6" />
            ))}
          </g>
        ))}
        <path d="M672 150 L590 334" strokeWidth="4" />
        <path d="M676 158 L594 342" strokeWidth="1.6" strokeDasharray="2 6" />
        <path d="M456 334 V392 M474 334 V392 M456 350 H474 M456 366 H474 M456 382 H474" strokeWidth="2.4" />
      </g>
      {/* a geranium on a sill, and a pigeon on another */}
      <g transform="translate(360 128)">
        <rect x="-16" y="0" width="32" height="14" fill={t('#a5583d')} />
        <circle cx="-8" cy="-4" r="6" fill={t('#c0442f')} />
        <circle cx="4" cy="-6" r="7" fill={t('#e0563d')} />
        <circle cx="12" cy="-2" r="5" fill={t('#4fa86e')} />
      </g>
      {/* the ground floor: stone, a cornice, garden windows, the door up a stoop */}
      <rect x="0" y="382" width="720" height="258" fill={stone} />
      <rect x="-6" y="372" width="732" height="16" fill={t('#d9c7a0')} />
      <g fill={t('#a8946f')}>
        {Array.from({ length: 36 }, (_, i) => (
          <rect key={i} x={6 + i * 20} y="388" width="10" height="6" />
        ))}
      </g>
      <g stroke={t('#a8946f')} strokeWidth="2" opacity="0.7">
        {[440, 500, 560].map((y) => (
          <path key={y} d={`M0 ${y} H${290} M430 ${y} H720`} />
        ))}
      </g>
      {[72, 216, 504, 648].map((cx) => (
        <g key={cx}>
          <Window x={cx - 38} y={430} w={76} h={104} t={t} lit={cx === 216 ? windows * 0.8 : 0} />
          <g stroke={t('#1e1a22')} strokeWidth="3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <path key={i} d={`M${cx - 33 + i * 13} 426 V536`} />
            ))}
          </g>
          <rect x={cx - 44} y="550" width="88" height="16" fill={t('#6b4532')} />
          <g fill={t(cx % 3 === 0 ? '#ff7a85' : '#ffd166')}>
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={cx - 32 + i * 16} cy="548" r="6.4" />
            ))}
          </g>
          <g fill={t('#4fa86e')}>
            {[0, 1, 2, 3].map((i) => (
              <circle key={i} cx={cx - 24 + i * 16} cy="552" r="5.4" />
            ))}
          </g>
        </g>
      ))}
      {/* the front door: two leaves, a transom, a canopy, two lamps, a buzzer panel */}
      <rect x="290" y="404" width="140" height="192" fill={t('#2a1d16')} />
      <rect x="298" y="412" width="124" height="22" fill={t('#2a2f4a')} />
      <rect x="298" y="412" width="124" height="22" fill="#ffcf85" opacity={0.15 + 0.7 * windows} />
      <path d="M298 434 H422 M329 412 V434 M360 412 V434 M391 412 V434" stroke={t('#2a1d16')} strokeWidth="3" />
      <rect x="298" y="436" width="60" height="158" fill={t('#5b3b2c')} />
      <rect x="362" y="436" width="60" height="158" fill={t('#5b3b2c')} />
      <rect x="306" y="446" width="44" height="62" rx="3" fill={t('#2a2f4a')} />
      <rect x="370" y="446" width="44" height="62" rx="3" fill={t('#2a2f4a')} />
      <rect x="306" y="446" width="44" height="62" rx="3" fill="#ffcf85" opacity={windows * 0.75} />
      <rect x="370" y="446" width="44" height="62" rx="3" fill="#ffcf85" opacity={windows * 0.75} />
      <rect x="306" y="522" width="44" height="62" rx="3" fill="none" stroke={t('#4a2f22')} strokeWidth="3" />
      <rect x="370" y="522" width="44" height="62" rx="3" fill="none" stroke={t('#4a2f22')} strokeWidth="3" />
      <rect x="351" y="500" width="5" height="20" rx="2" fill={t('#d9b46a')} />
      <rect x="364" y="500" width="5" height="20" rx="2" fill={t('#d9b46a')} />
      <g transform="rotate(-3 328 478)">
        <rect x="301" y="464" width="54" height="26" fill={paper('#fff8e6')} />
        <text x="329" y="475" textAnchor="middle" className="st-t-tiny">NO</text>
        <text x="329" y="485" textAnchor="middle" className="st-t-tiny">SOLICITING</text>
      </g>
      <path d="M268 384 H452 L462 418 H258 Z" fill={t('#2f5a45')} />
      <path d={`M258 418 ${Array.from({ length: 12 }, () => `q8.5 10 17 0`).join(' ')}`} fill={t('#2f5a45')} />
      <path d="M268 384 H452" stroke={t('#24473a')} strokeWidth="3" />
      <text x="360" y="409" textAnchor="middle" className="st-t-halcyon">THE HALCYON</text>
      {[270, 450].map((lx) => (
        <g key={lx}>
          <rect x={lx - 3} y="440" width="6" height="12" fill={t('#1e1a22')} />
          <path d={`M${lx - 11} 452 H${lx + 11} L${lx + 8} 486 H${lx - 8} Z`} fill={t('#1e1a22')} />
          <rect x={lx - 7} y="456" width="14" height="26" fill={lamps > 0.5 ? '#ffd58a' : t('#cfc6a8')} />
        </g>
      ))}
      <rect x="440" y="508" width="18" height="50" rx="2" fill={t('#c99a4b')} />
      <g fill={t('#6b4532')}>
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx="449" cy={514 + i * 4.8} r="1.4" />
        ))}
      </g>
      <rect x="444" y="560" width="10" height="6" fill={paper('#fff8e6')} />
      {/* the stoop: four steps, iron railings, and today's boxes for 4E */}
      {[0, 1, 2, 3].map((i) => {
        const w = 156 + i * 24
        return (
          <g key={i}>
            <rect x={360 - w / 2} y={596 + i * 11} width={w} height="11" fill={t('#c9b896')} />
            <rect x={360 - w / 2} y={596 + i * 11} width={w} height="3" fill={t('#ddd0b0')} />
          </g>
        )
      })}
      <rect x={360 - 116} y="640" width="232" height="4" fill={t('#9c8c6c')} />
      <g stroke={t('#1e1a22')} fill="none" strokeWidth="3.4">
        <path d="M284 556 C276 566 266 600 258 632 M436 556 C444 566 454 600 462 632" />
        <path d="M258 632 v12 M462 632 v12 M282 560 v38 M438 560 v38 M272 586 v26 M448 586 v26" />
        <path d="M258 632 q-10 -6 -4 -14 q8 -2 8 6 M462 632 q10 -6 4 -14 q-8 -2 -8 6" strokeWidth="2.6" />
      </g>
      <g transform="translate(394 570)">
        <rect x="0" y="4" width="32" height="22" fill={t('#c9a46a')} />
        <rect x="0" y="4" width="32" height="5" fill={t('#e9dcc0')} />
        <rect x="8" y="-12" width="22" height="16" fill={t('#b48d55')} />
        <rect x="16" y="-12" width="5" height="16" fill={t('#e9dcc0')} />
        <rect x="3" y="14" width="14" height="8" fill={paper('#fff8e6')} />
        <text x="10" y="20.4" textAnchor="middle" className="st-t-label">4E</text>
      </g>
      <g transform="translate(20 0)">
        <rect x="0" y="588" width="38" height="52" rx="4" fill={t('#5b5f66')} />
        <rect x="-3" y="582" width="44" height="9" rx="3" fill={t('#474b52')} />
        <path d="M8 600 V630 M19 600 V630 M30 600 V630" stroke={t('#474b52')} strokeWidth="2" />
      </g>
    </g>
  )
}

/** 4E, from outside: the home laptop's violet and the string lights, at any hour. */
function YourWindow({ x, y, t, dark }: { x: number; y: number; t: Tint; dark: number }) {
  const w = 80
  const h = 118
  return (
    <g>
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} fill={t('#e7d8bb')} />
      <rect x={x} y={y} width={w} height={h} fill={t('#2a1f3a')} />
      <rect x={x} y={y} width={w} height={h} fill="#9c7bff" opacity={0.3 + 0.55 * dark} className="st-violet" />
      <path d={`M${x} ${y + 16} Q${x + 20} ${y + 30} ${x + 40} ${y + 18} T${x + 80} ${y + 18}`} stroke="#120c18" strokeWidth="1.4" fill="none" />
      <g fill="#ffcf7a">
        {[6, 19, 32, 48, 61, 74].map((dx, i) => (
          <circle key={dx} cx={x + dx} cy={y + [21, 25, 23, 19, 22, 20][i]!} r="2.6" />
        ))}
      </g>
      <path d={`M${x} ${y + h / 2} H${x + w} M${x + w / 2} ${y} V${y + h}`} stroke={t('#e7d8bb')} strokeWidth="4" />
      <rect x={x - 10} y={y + h + 5} width={w + 20} height="8" fill={t('#cdb994')} />
      <rect x={x - 8} y={y - 15} width={w + 16} height="10" fill={t('#cdb994')} />
    </g>
  )
}

/** Fogbottom Provisions: produce out front, a window you are served through, and Mr. Pickles on the counter. */
function Bodega({ tn, dark, windows, notes }: { tn: Tints; dark: number; windows: number; notes: [string, string, string] }) {
  const { t, lampPaper } = tn
  // Inside the shop its own lights are on, whatever the hour.
  const lit = (hex: string) => mixColor(hex, NIGHT, dark * 0.12)
  const goods = ['#c0442f', '#2f6fcf', '#ffd166', '#4fa86e', '#ff9a7a', '#8c7bb0']
  return (
    <g transform={`translate(${BODEGA_X} 0)`}>
      {/* the flat upstairs, and its cornice */}
      <rect x="0" y="206" width="540" height="210" fill={t('#c98f3e')} />
      <rect x="-10" y="190" width="560" height="18" fill={t('#a8742e')} />
      <g fill={t('#8f6226')}>
        {Array.from({ length: 22 }, (_, i) => (
          <rect key={i} x={4 + i * 25} y="208" width="12" height="8" />
        ))}
      </g>
      {[100, 270, 440].map((cx, i) => (
        <g key={cx}>
          <Window x={cx - 38} y={246} w={76} h={110} t={t} lit={i === 1 ? windows : i === 2 ? windows * 0.5 : 0} curtain={i === 0 ? '#c96b5a' : undefined} />
          {i === 2 && (
            <g stroke={t('#e7d8bb')} strokeWidth="2" opacity="0.7">
              {Array.from({ length: 7 }, (_, n) => (
                <path key={n} d={`M${cx - 38} ${250 + n * 7} h76`} />
              ))}
            </g>
          )}
        </g>
      ))}
      <path d="M470 190 V150 M470 150 l-14 -10 M470 150 l14 -10 M470 162 h-10 M470 162 h10" stroke={t('#2a2a30')} strokeWidth="3" />
      {/* the hours, on a plate over the sign (the writers' bodegaSign: "FOGBOTTOM PROVISIONS · OPEN 25 HOURS") */}
      <rect x="196" y="380" width="148" height="26" rx="3" fill={t('#1f2a26')} stroke={t('#d9b46a')} strokeWidth="1.5" />
      <text x="270" y="398" textAnchor="middle" className="st-t-hours" textLength="128" lengthAdjust="spacingAndGlyphs">
        OPEN 25 HOURS
      </text>
      {/* the sign band */}
      <rect x="0" y="412" width="540" height="56" fill={t('#1f5a3e')} />
      <rect x="7" y="419" width="526" height="42" fill="none" stroke={t('#d9b46a')} strokeWidth="2" />
      <text x="270" y="450" textAnchor="middle" className="st-t-bodega" textLength="480" lengthAdjust="spacingAndGlyphs">
        FOGBOTTOM PROVISIONS
      </text>
      <rect x="0" y="468" width="540" height="172" fill={t('#b9793a')} />
      {/* the produce, under a striped awning */}
      <rect x="10" y="470" width="178" height="34" fill={t('#f4efe3')} />
      <g fill={t('#2f6b4f')}>
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={10 + i * 29.6} y="470" width="14.8" height="34" />
        ))}
      </g>
      <path d={`M10 504 ${Array.from({ length: 6 }, () => 'q14.8 10 29.6 0').join(' ')}`} fill={t('#2f6b4f')} />
      <rect x="20" y="512" width="160" height="72" fill={lit('#5a4234')} />
      <path d="M14 640 L22 580 H178 L186 640 Z" fill={lit('#c9a46a')} />
      <path d="M18 600 H182 M16 620 H184" stroke={lit('#8a6a4a')} strokeWidth="2" />
      {[
        { cx: 46, c: '#f29a3a' },
        { cx: 88, c: '#c0442f' },
        { cx: 130, c: '#7dbf4a' },
        { cx: 166, c: '#f29a3a' },
      ].map(({ cx, c }) => (
        <g key={cx} fill={lit(c)}>
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={cx - 14 + (i % 3) * 12 + (i > 2 ? 6 : 0)} cy={i > 2 ? 586 : 594} r="7" />
          ))}
        </g>
      ))}
      <path d="M36 566 q14 -14 30 -4 M42 572 q14 -14 30 -4" stroke={lit('#f2d34a')} strokeWidth="6" fill="none" strokeLinecap="round" />
      {/* the price, on the front of the crate, where the notice above cannot cover it */}
      <g transform="translate(150 622) rotate(-4)">
        <rect x="-16" y="-14" width="32" height="18" rx="2" fill={lampPaper('#fff8e6')} />
        <text x="0" y="-1" textAnchor="middle" className="st-t-price">2/$3</text>
      </g>
      {/* the serving window, shelves of everything behind it */}
      <rect x="192" y="470" width="136" height="130" fill={t('#2a2030')} />
      <rect x="200" y="478" width="120" height="118" fill={lit('#e8d4a8')} />
      <rect x="200" y="478" width="120" height="118" fill="#ffcf85" opacity={0.15 + 0.4 * dark} className="st-glow" />
      {[494, 524, 554].map((y) => (
        <g key={y}>
          <rect x="200" y={y + 20} width="120" height="4" fill={lit('#8a6a4a')} />
          {Array.from({ length: 10 }, (_, i) => {
            const h = 8 + ((i * 7 + y) % 9)
            return <rect key={i} x={204 + i * 11.6} y={y + 20 - h} width="8.6" height={h} fill={lit(goods[(i + y) % 6]!)} />
          })}
        </g>
      ))}
      <rect x="184" y="596" width="152" height="12" fill={t('#8a6a4a')} />
      <rect x="184" y="596" width="152" height="3" fill={t('#a8865e')} />
      <circle cx="210" cy="590" r="5" fill="#d9b46a" />
      <rect x="207" y="584" width="6" height="3" fill="#d9b46a" />
      <rect x="226" y="584" width="16" height="12" rx="1.6" fill={lit('#f4efe3')} />
      <path d="M229 588 h10 M229 591 h7" stroke="#9aa0a8" strokeWidth="1" />
      <Cat x={316} y={596} s={0.66} flip />
      {/* the door, the neon, the ice */}
      <rect x="350" y="478" width="80" height="162" fill={t('#2a2030')} />
      <rect x="358" y="486" width="64" height="120" fill={lit('#e8d4a8')} opacity="0.9" />
      <rect x="358" y="486" width="64" height="120" fill="#ffcf85" opacity={0.1 + 0.35 * dark} />
      <rect x="410" y="546" width="5" height="18" rx="2" fill={t('#d9b46a')} />
      <rect x="444" y="486" width="84" height="80" fill={t('#2a2f4a')} />
      <text x="486" y="518" textAnchor="middle" className="st-t-neon st-flicker">OPEN</text>
      <path d="M466 532 h40 v18 h-40 z M506 536 q8 0 8 5 q0 5 -8 5" fill="none" stroke="#7cf5c8" strokeWidth="2.4" />
      <g transform="translate(446 584)">
        <rect x="0" y="0" width="80" height="56" rx="4" fill={t('#eef0f5')} />
        <rect x="0" y="0" width="80" height="10" rx="3" fill={t('#c9d1e0')} />
        <text x="40" y="42" textAnchor="middle" className="st-t-ice">ICE</text>
      </g>
      {/* hand-written notices, taped up round the window */}
      <Notice x={140} y={516} w={60} rot={-5} fill={lampPaper('#fff8e6')} text={notes[0]} />
      <Notice x={390} y={490} w={60} rot={4} fill={lampPaper('#ffe066')} text={notes[1]} />
      <Notice x={390} y={550} w={60} rot={-3} fill={lampPaper('#fbfaf6')} text={notes[2]} />
    </g>
  )
}

/** A notice taped to a wall: a card as tall as its hand-written lines, and a strip of tape. */
function Notice({ x, y, w, rot, fill, text }: { x: number; y: number; w: number; rot: number; fill: string; text: string }) {
  const lines = wrapWords(text, (w - 8) / 5.7).slice(0, MAX_LINES)
  const h = 6 + lines.length * 9.5
  return (
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <rect x={x - w / 2} y={y} width={w} height={h} fill={fill} />
      <rect x={x - 7} y={y - 4} width="14" height="7" fill="#e8e0b0" opacity="0.85" />
      <Lines x={x} y={y + 11} lines={lines} className="st-t-note" step={9.5} />
    </g>
  )
}

/** Mr. Pickles, loafing on the counter: orange, striped, unbothered, and on the hallway's LOST CAT notice. */
function Cat({ x, y, s, flip = false }: { x: number; y: number; s: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <g className="st-tail">
        <path d="M-20 -4 C-30 -2 -32 12 -28 26" stroke="#c9873f" strokeWidth="5" fill="none" strokeLinecap="round" />
      </g>
      <ellipse cx="0" cy="-9" rx="22" ry="11" fill="#d9a35b" />
      <path d="M-10 -18 q3 8 0 16 M-2 -19 q3 8 0 17 M6 -18 q3 8 0 15" stroke="#b97a36" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <ellipse cx="10" cy="-2" rx="9" ry="3" fill="#f2d3a0" />
      <g className="st-cat-head">
        <circle cx="17" cy="-18" r="10" fill="#d9a35b" />
        <path d="M9 -24 L10 -34 L16 -27 Z M19 -27 L25 -34 L26 -23 Z" fill="#d9a35b" />
        <path d="M11 -26 L11.6 -31 L14.4 -27.4 Z M21.6 -28 L24.4 -31 L24.6 -26 Z" fill="#f2b9a0" />
        <path d="M12 -19 q2.4 1.6 4.6 0 M19.4 -19 q2.4 1.6 4.6 0" stroke="#1e1622" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M17 -15 l1.4 1.4 l1.4 -1.4" stroke="#b25a4a" strokeWidth="1.2" fill="none" />
        <path d="M8 -15 h-7 M8 -13 l-6 2 M27 -15 h7 M27 -13 l6 2" stroke="#fff4e6" strokeWidth="0.9" opacity="0.8" />
      </g>
    </g>
  )
}

/** Past the shop: a plywood hoarding round a site that has been about to start for years. `posters` are the
 * flyers on it, first the one it repeats from the lamp posts. The cards keep clear of the lamp post's flyer and
 * of the fence's top rail (y 516). */
function Hoarding({ tn, posters }: { tn: Tints; posters: string[] }) {
  const { t, paper } = tn
  const x0 = BODEGA_X + 540
  return (
    <g>
      <rect x={x0} y="360" width={WORLD_R - x0} height={BASE_Y - 360} fill={t('#b08a5a')} />
      <g stroke={t('#8f6c42')} strokeWidth="2">
        {Array.from({ length: Math.ceil((WORLD_R - x0) / 60) }, (_, i) => (
          <path key={i} d={`M${x0 + i * 60} 360 V${BASE_Y}`} />
        ))}
      </g>
      <rect x={x0} y="352" width={WORLD_R - x0} height="10" fill={t('#2f4a3e')} />
      <g stroke={t('#2f4a3e')} strokeWidth="3">
        {Array.from({ length: Math.ceil((WORLD_R - x0) / 120) }, (_, i) => (
          <path key={i} d={`M${x0 + 30 + i * 120} 352 V300 M${x0 + 18 + i * 120} 300 H${x0 + 42 + i * 120}`} />
        ))}
      </g>
      {/* the developer's own poster, older than the hoarding's other paper */}
      <g transform={`translate(${x0 + 12} 0) rotate(-3 32 436)`}>
        <rect x="0" y="396" width="64" height="80" fill={paper('#ff9a7a')} />
        <text x="32" y="424" textAnchor="middle" className="st-t-flyer">LUXURY</text>
        <text x="32" y="440" textAnchor="middle" className="st-t-flyer">LOFTS</text>
        <text x="32" y="460" textAnchor="middle" className="st-t-tiny">ready 2016</text>
      </g>
      {posters[1] && <Flyer x={x0 + 200} bottom={470} rot={4} fill={paper('#dfe9ff')} text={posters[1]} />}
      <g transform={`translate(${x0 + 262} 0)`}>
        <rect x="0" y="384" width="84" height="30" fill={paper('#fbfaf6')} />
        <rect x="0" y="384" width="84" height="8" fill={paper('#b3261e')} />
        <text x="42" y="408" textAnchor="middle" className="st-t-tiny">POST NO BILLS</text>
      </g>
      {/* the same flyer twice, as flyers are */}
      {posters[0] && <Flyer x={x0 + 340} bottom={500} rot={-6} fill={paper('#ffe066')} text={posters[0]} />}
    </g>
  )
}

/** A paper flyer, a little crooked: a card as tall as its wrapped lines, its bottom edge at `bottom`. */
function Flyer({ x, bottom, rot, fill, text }: { x: number; bottom: number; rot: number; fill: string; text: string }) {
  const lines = wrapWords(text, 12).slice(0, MAX_LINES)
  const h = 12 + lines.length * 11
  const y = bottom - h
  return (
    <g transform={`rotate(${rot} ${x} ${bottom - h / 2})`}>
      <rect x={x - 36} y={y} width="72" height={h} fill={fill} />
      <Lines x={x} y={y + 15} lines={lines} className="st-t-flyer-sm" step={11} />
    </g>
  )
}

/** The right end: a chain-link fence across the sidewalk, with a sign about it. */
function Fence({ tn, label, uid }: { tn: Tints; label: string; uid: string }) {
  const { t, paper } = tn
  const x0 = STREET_LEN * PX_PER_PACE + 14
  const lines = wrapWords(label, 12).slice(0, MAX_LINES)
  return (
    <g>
      <rect x={x0} y="520" width={WORLD_R - x0} height={CURB_Y - 520} fill={`url(#st-mesh${uid})`} />
      <defs>
        <pattern id={`st-mesh${uid}`} width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 0 L12 12 M12 0 L0 12" stroke={t('#9aa0a8')} strokeWidth="1.4" />
        </pattern>
      </defs>
      <g fill={t('#6f747c')}>
        {[x0, x0 + 110, x0 + 186].map((x) => (
          <g key={x}>
            <rect x={x - 3} y="512" width="6" height={CURB_Y - 512} />
            <rect x={x - 14} y={CURB_Y - 6} width="28" height="10" rx="2" fill={t('#4a4e56')} />
          </g>
        ))}
        <rect x={x0} y="516" width={WORLD_R - x0} height="5" />
      </g>
      <rect x={x0 + 10} y="546" width="94" height={12 + lines.length * 13} rx="3" fill={paper('#ffd23f')} stroke="#1e1622" strokeWidth="2.4" />
      <Lines x={x0 + 57} y={563} lines={lines} className="st-t-fence" step={13} />
    </g>
  )
}

// ---------- in front: lamp posts, a hydrant, the night's light ----------

const LAMPS = [STREET_SPOTS.entrance * PX_PER_PACE - 190, BODEGA_X - 50, BODEGA_X + 670]

const Front = memo(function Front({ warm, dark, lamps, text, uid }: PartProps & { text: StreetSigns }) {
  const { t, lampPaper } = tints(warm, dark)
  return (
    <g>
      <g transform={`translate(${BODEGA_X + 560} 0)`}>
        <rect x="-12" y="730" width="24" height="10" rx="3" fill={t('#9c2f22')} />
        <path d="M-9 730 V700 Q0 688 9 700 V730 Z" fill={t('#c0442f')} />
        <rect x="-15" y="708" width="30" height="7" rx="3" fill={t('#9c2f22')} />
        <circle cx="0" cy="690" r="4" fill={t('#9c2f22')} />
      </g>
      {LAMPS.map((x, i) => (
        <g key={x}>
          <rect x={x - 5} y="330" width="10" height={CURB_Y + 4 - 330} fill={t('#1e2a2a')} />
          <path d={`M${x - 12} ${CURB_Y + 4} h24 l-4 -24 h-16 Z`} fill={t('#1e2a2a')} />
          <path d={`M${x} 336 q0 -34 34 -34`} stroke={t('#1e2a2a')} strokeWidth="6" fill="none" />
          <path d={`M${x + 22} 300 h28 l-6 18 h-16 Z`} fill={t('#1e2a2a')} />
          <rect x={x + 30} y="316" width="12" height="6" fill={lamps > 0.5 ? '#ffe2a6' : t('#d9d2c2')} />
          {text.posters[i] && <Flyer x={x} bottom={560} rot={i % 2 ? 3 : -3} fill={lampPaper(['#fff8e6', '#c6f0dc', '#ffe066'][i % 3]!)} text={text.posters[i]!} />}
        </g>
      ))}
      {/* the lamps' light: faint while the sky still has some, full once it has none */}
      {lamps > 0 && (
        <g className="st-light" opacity={lamps * (0.35 + 0.65 * dark)}>
          {LAMPS.map((x) => (
            <g key={x}>
              <path d={`M${x + 22} 322 L${x - 40} ${CURB_Y} H${x + 110} L${x + 50} 322 Z`} fill={`url(#st-cone${uid})`} />
              <ellipse cx={x + 36} cy={GROUND_Y + 10} rx="120" ry="34" fill={`url(#st-pool${uid})`} />
              <circle cx={x + 36} cy="318" r="26" fill={`url(#st-pool${uid})`} />
            </g>
          ))}
          <ellipse cx={STREET_SPOTS.entrance * PX_PER_PACE} cy={GROUND_Y - 40} rx="200" ry="70" fill={`url(#st-pool${uid})`} opacity="0.65" />
          <ellipse cx={BODEGA_SILL.x} cy={GROUND_Y - 20} rx="240" ry="64" fill={`url(#st-pool${uid})`} opacity="0.75" />
        </g>
      )}
    </g>
  )
})
