// What the rooms of The Halcyon at Fogbottom share, so the lobby, the roof and the laundry room look like one
// building and like its hallway (src/ui/hallway/Wall.tsx): the scale, the camera, the light by the clock, the
// hallway's wallpaper, wainscot and carpet, the stairwell door, and the type on their signs.
//
// (user, 2026-11-28) "The guy lives in an apartment complex. He can go by apartment neighbors and stuff. [...] a
// lot of it is just him being in his apartment complex."
//
// Every room is drawn side-on in world pixels: x = paces * PX_PER_PACE from the room's left end, the back wall
// meets the floor at WALL_BASE, and a standing person's feet go on GROUND_Y, PERSON_H tall.
import { useId } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { skyAt } from '../shell/model'
import type { Sky } from '../shell/model'
import './building.css'

/** The view a room draws into: the stage's view area under the HUD. */
export const VIEW = { w: 1440, h: 840 } as const
/**
 * World pixels per pace. A person here is 23 paces tall (230 px, the hallway's avatar size); on the street a person
 * is 17.5 (Avatar.tsx AVATAR_SIZE.street 140 px at StreetScene's 8 px a pace).
 */
export const PX_PER_PACE = 10
/** Where the back wall meets the floor, px. */
export const WALL_BASE = 600
/** Where a standing person's feet go, px: a step in front of the wall. */
export const GROUND_Y = 632
/** The height to draw a standing person at, px (the hallway's avatar size). The stair opening is 265 tall. */
export const PERSON_H = 230

// The hallway's wall, at this scale: its chair rail stands 132 px above the floor.
export const RAIL_Y = WALL_BASE - 142
export const WAINSCOT_Y = WALL_BASE - 132
export const BASEBOARD_Y = WALL_BASE - 14

export const TRIM = '#3a2419'
export const BRASS = '#d9b46a'
export const BRASS_DARK = '#a88442'
export const PAPER = '#efe3c4'
export const INK = '#3a2419'

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/**
 * The camera's centre in world px for a camera at `cameraX` paces, kept so the view never runs past the drawing.
 * A room narrower than the view stays centred.
 */
export function cameraPx(cameraX: number, worldL: number, worldR: number): number {
  const lo = worldL + VIEW.w / 2
  const hi = worldR - VIEW.w / 2
  if (hi <= lo) return (worldL + worldR) / 2
  return Math.min(hi, Math.max(lo, cameraX * PX_PER_PACE))
}

/** The light of the day, from the game clock. Quantised to five minutes so the rooms redraw rarely. */
export interface Light {
  minute: number
  sky: Sky
  /** 0..1: the sun is up. */
  daylight: number
  /** 0..1: it is dark out. */
  night: number
  /** 0..1: the low orange sun, strongest at 6 PM. */
  dusk: number
}

export function lightAt(minute: number): Light {
  const m = Math.round(minute / 5) * 5
  const sky = skyAt(m)
  return { minute: m, sky, daylight: sky.daylight, night: sky.night, dusk: clamp01(1 - Math.abs(m - 18 * 60) / 100) }
}

/** Ids for one drawing's gradients and patterns, unique per mounted scene (two roofs can share a page). */
export function useIds(): (name: string) => string {
  const base = `bw${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (name) => `${base}-${name}`
}

/** Greedy word wrap by characters. A text that runs out of lines ends in an ellipsis. */
export function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const lines: string[] = []
  let cur = ''
  for (const w of text.trim().split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${w}` : w
    if (next.length <= maxChars || !cur) cur = next
    else {
      lines.push(cur)
      cur = w
    }
  }
  if (cur) lines.push(cur)
  if (lines.length <= maxLines) return lines
  const kept = lines.slice(0, maxLines)
  kept[maxLines - 1] = `${kept[maxLines - 1]}…`
  return kept
}

interface TextBlockProps {
  x: number
  y: number
  /** The width the text must fit, px. */
  w: number
  text: string
  size: number
  maxLines: number
  className: string
  fill?: string
  /** Line height as a multiple of `size`. */
  lead?: number
  anchor?: 'start' | 'middle'
  /** Average glyph width as a multiple of `size`, for the font the class sets. */
  em?: number
}

/** A short text wrapped into a box: long words squeeze to the width instead of clipping. `y` is the first baseline. */
export function TextBlock({ x, y, w, text, size, maxLines, className, fill = INK, lead = 1.22, anchor = 'middle', em = 0.56 }: TextBlockProps) {
  const lines = wrap(text, Math.max(4, Math.floor(w / (size * em))), maxLines)
  return (
    <text x={x} y={y} className={className} fill={fill} textAnchor={anchor} style={{ fontSize: size }}>
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : size * lead} {...(line.length * size * em > w ? { textLength: w, lengthAdjust: 'spacingAndGlyphs' } : {})}>
          {line}
        </tspan>
      ))}
    </text>
  )
}

/** One line squeezed to fit `w` if it must. */
export function FitText({ x, y, w, children, className, fill = INK, anchor = 'middle', size, em = 0.58 }: { x: number; y: number; w: number; children: string; className: string; fill?: string; anchor?: 'start' | 'middle' | 'end'; size: number; em?: number }) {
  const squeeze = children.length * size * em > w
  return (
    <text x={x} y={y} className={className} fill={fill} textAnchor={anchor} style={{ fontSize: size }} {...(squeeze ? { textLength: w, lengthAdjust: 'spacingAndGlyphs' } : {})}>
      {children}
    </text>
  )
}

// ---------- the hallway's wall, carpet and trim ----------

/** The patterns the building's surfaces use. Put once in a scene's <defs>. */
export function BuildingPatterns({ id }: { id: (name: string) => string }) {
  return (
    <>
      <pattern id={id('paper')} width="36" height="10" patternUnits="userSpaceOnUse">
        <rect width="36" height="10" fill="#c9a46a" />
        <rect width="12" height="10" fill="#c39c60" />
      </pattern>
      <pattern id={id('carpet')} width="60" height="40" patternUnits="userSpaceOnUse">
        <rect width="60" height="40" fill="#7a2e3a" />
        <path d="M30 4 L52 20 L30 36 L8 20 Z" fill="none" stroke="#933c48" strokeWidth="3" />
        <circle cx="30" cy="20" r="3" fill="#c98a4b" />
      </pattern>
      <linearGradient id={id('shade-down')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1a0f14" stopOpacity="0" />
        <stop offset="1" stopColor="#1a0f14" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id={id('shade-up')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1a0f14" stopOpacity="0.45" />
        <stop offset="1" stopColor="#1a0f14" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={id('warm')}>
        <stop offset="0" stopColor="#fff2c4" stopOpacity="0.75" />
        <stop offset="1" stopColor="#fff2c4" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id('amber')}>
        <stop offset="0" stopColor="#ffb547" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffb547" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={id('leak')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd58a" stopOpacity="0.5" />
        <stop offset="1" stopColor="#ffd58a" stopOpacity="0" />
      </linearGradient>
    </>
  )
}

/** The hallway's wall from `x0` to `x1`: striped paper from `top`, a chair rail, the wainscot and the baseboard. */
export function HallWall({ id, x0, x1, top }: { id: (name: string) => string; x0: number; x1: number; top: number }) {
  const w = x1 - x0
  const first = Math.ceil((x0 + 10) / 120) * 120 - 10
  return (
    <g>
      <rect x={x0} y={top} width={w} height={RAIL_Y - top} fill={`url(#${id('paper')})`} />
      <rect x={x0} y={RAIL_Y} width={w} height="10" fill="#a9824b" />
      <rect x={x0} y={RAIL_Y + 10} width={w} height="3" fill="#8a6a3e" />
      <rect x={x0} y={WAINSCOT_Y} width={w} height={BASEBOARD_Y - WAINSCOT_Y} fill="#b48d55" />
      {Array.from({ length: Math.max(0, Math.floor((x1 - first) / 120) + 1) }, (_, i) => (
        <rect key={i} x={first + i * 120} y={WAINSCOT_Y + 14} width="2" height="96" fill="#a37d47" opacity="0.6" />
      ))}
      <rect x={x0} y={BASEBOARD_Y} width={w} height="14" fill="#5b3b2c" />
    </g>
  )
}

/** The hallway's crown molding, with the ceiling above it. */
export function Crown({ x0, x1, y, ceiling = '#2a1c22' }: { x0: number; x1: number; y: number; ceiling?: string }) {
  return (
    <g>
      <rect x={x0} y="0" width={x1 - x0} height={y} fill={ceiling} />
      <rect x={x0} y={y} width={x1 - x0} height="22" fill="#8a6a3e" />
      <rect x={x0} y={y + 22} width={x1 - x0} height="5" fill="#6e5230" />
    </g>
  )
}

// ---------- the stairwell, the same on every level ----------

/** The levels the stairwell opens onto besides the hallway, which has its own (Stairwell.tsx). */
export type Level = 'roof' | 'lobby' | 'laundry'

/** The directory over the stairs on each level, top to bottom in the building's order, as the hallway's reads. */
const DIRECTORY: Record<Level, [string, string, string]> = {
  roof: ['▼ HALLWAY', '▼▼ LOBBY', '▼▼▼ LAUNDRY'],
  lobby: ['▲▲ ROOF', '▲ HALLWAY', '▼ LAUNDRY'],
  laundry: ['▲▲▲ ROOF', '▲▲ HALLWAY', '▲ LOBBY'],
}

/**
 * Where the stairwell art goes for stairs whose foot is at world `x`, standing on `base`. Every level draws the
 * hallway's Stairwell (src/ui/world/Stairwell.tsx) at 1:1 in its own units: the opening is art x 86..190, its foot
 * art x 138, the floor art y 296, the lift (the lobby's) art x 2..78.
 */
export function stairsArt(x: number, base = WALL_BASE): string {
  return `translate(${x - 138} ${base - 296})`
}

/**
 * The stairwell's opening on one level, in the hallway's language: the trim, the lit well, the flight up (not on
 * the roof), the hole and the flight down with its rail (not in the basement), the green directory and the STAIRS
 * plate. `x` is the foot of the stairs, world px.
 */
export function Stairs({ x, here, id, base = WALL_BASE }: { x: number; here: Level; id: (name: string) => string; base?: number }) {
  const up = here !== 'roof'
  const down = here !== 'laundry'
  return (
    <g transform={stairsArt(x, base)}>
      <defs>
        <linearGradient id={id('sw-well')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a5a34" />
          <stop offset="1" stopColor="#5b4128" />
        </linearGradient>
        <linearGradient id={id('sw-down')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1218" stopOpacity="0" />
          <stop offset="1" stopColor="#1a1218" stopOpacity="0.95" />
        </linearGradient>
        <clipPath id={id('sw-open')}>
          <rect x="86" y="31" width="104" height="300" />
        </clipPath>
      </defs>
      <rect x="80" y="24" width="118" height="272" fill={TRIM} />
      <rect x="86" y="31" width="104" height="265" fill={`url(#${id('sw-well')})`} />
      <g clipPath={`url(#${id('sw-open')})`}>
        {up ? (
          // the flight up, rising to the right
          <g>
            <path d="M100 296 L190 150 V296 Z" fill="#6b4c30" />
            {Array.from({ length: 9 }, (_, i) => {
              const sx = 104 + i * 10
              const sy = 290 - i * 16.2
              return (
                <g key={i}>
                  <rect x={sx} y={sy - 16.2} width="10" height="16.2" fill="#8a6a42" />
                  <rect x={sx - 1} y={sy - 16.2} width="12" height="3" fill="#a5814f" />
                </g>
              )
            })}
            <path d="M98 230 L190 80" stroke="#4a2f22" strokeWidth="5" strokeLinecap="round" />
            <g stroke="#4a2f22" strokeWidth="2.4">
              {Array.from({ length: 7 }, (_, i) => (
                <path key={i} d={`M${108 + i * 13} ${218 - i * 21.2} V${270 - i * 21.2}`} />
              ))}
            </g>
          </g>
        ) : (
          // the top of the building: no flight up, only the well's back wall and its caged bulb
          <g>
            <rect x="86" y="31" width="104" height="265" fill="#1a1218" opacity="0.18" />
            <path d="M92 150 H184" stroke="#4a2f22" strokeWidth="3" opacity="0.5" />
            <rect x="132" y="112" width="12" height="7" fill="#26222c" />
            <circle cx="138" cy="126" r="7" fill="#fff2c4" />
            <path d="M131 123 a7 8 0 0 1 14 0 M130 128 h16 M138 118 v15" stroke="#26222c" strokeWidth="1.4" fill="none" />
          </g>
        )}
        {down && (
          // the flight down: the floor opens into the dark
          <g>
            <rect x="86" y="296" width="104" height="40" fill="#2a1d22" />
            {Array.from({ length: 4 }, (_, i) => (
              <g key={i}>
                <rect x={150 - i * 16} y={296 + i * 9} width="40" height="9" fill="#5b4128" />
                <rect x={150 - i * 16} y={296 + i * 9} width="40" height="2.4" fill="#7a5a34" />
              </g>
            ))}
            <rect x="86" y="296" width="104" height="40" fill={`url(#${id('sw-down')})`} />
          </g>
        )}
      </g>
      {down ? (
        // the newel post and the rail round the hole in the floor
        <g>
          <path d="M92 296 V246 M92 252 H190" stroke="#4a2f22" strokeWidth="4" />
          <g stroke="#4a2f22" strokeWidth="2">
            {[110, 128, 146, 164, 182].map((bx) => (
              <path key={bx} d={`M${bx} 252 V296`} />
            ))}
          </g>
          <rect x="87" y="240" width="10" height="10" rx="2" fill="#6b4532" />
          <circle cx="92" cy="238" r="4" fill={BRASS} />
        </g>
      ) : (
        // the newel post at the foot of the flight up
        <g>
          <path d="M98 296 V228" stroke="#4a2f22" strokeWidth="5" />
          <rect x="93" y="220" width="10" height="10" rx="2" fill="#6b4532" />
          <circle cx="98" cy="218" r="4" fill={BRASS} />
        </g>
      )}
      {/* the floor directory: where the stairs go from here */}
      <rect x="98" y="38" width="82" height="58" rx="3" fill="#2f4a3e" stroke={BRASS} strokeWidth="1.6" />
      {DIRECTORY[here].map((line, i) => (
        <text key={line} x="139" y={54 + i * 16} textAnchor="middle" className="bw-t-dir">
          {line}
        </text>
      ))}
      {/* the unit plate over it, as on the doors */}
      <rect x="117" y="0" width="44" height="17" rx="3" fill={BRASS} />
      <text x="139" y="13" textAnchor="middle" className="bw-t-unit">
        STAIRS
      </text>
      {/* the floor stops at a brass strip */}
      <rect x="84" y="296" width="108" height="4" fill={BRASS} opacity="0.85" />
    </g>
  )
}

/** A wall clock that keeps the game's time, as the hallway's does. */
export function WallClock({ x, y, minute, r = 26 }: { x: number; y: number; minute: number; r?: number }) {
  const m = ((minute % 1440) + 1440) % 1440
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r + 5} fill="#5b3b2c" />
      <circle r={r} fill="#f6eedb" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x="-1.2" y={-r + 2} width="2.4" height={i % 3 === 0 ? 6 : 3.5} fill="#5b3b2c" transform={`rotate(${i * 30})`} />
      ))}
      <rect x="-2" y={-r * 0.55} width="4" height={r * 0.62} rx="2" fill="#2a1d16" transform={`rotate(${((m / 60) % 12) * 30})`} />
      <rect x="-1.3" y={-r * 0.8} width="2.6" height={r * 0.88} rx="1.3" fill="#2a1d16" transform={`rotate(${(m % 60) * 6})`} />
      <circle r="2.6" fill="#c0442f" />
    </g>
  )
}

/** A brass wall sconce with a pleated shade, and its pool of light. */
export function Sconce({ x, y, id, glow = 1 }: { x: number; y: number; id: (name: string) => string; glow?: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y + 10} rx="120" ry="110" fill={`url(#${id('warm')})`} opacity={0.55 * glow} />
      <rect x={x - 7} y={y + 22} width="14" height="20" rx="3" fill={BRASS_DARK} />
      <path d={`M${x} ${y + 26} v-14`} stroke={BRASS_DARK} strokeWidth="4" />
      <path d={`M${x - 18} ${y + 12} h36 l-6 -26 h-24 z`} fill="#f3dfb0" />
      <path d={`M${x - 18} ${y + 12} h36 l-6 -26 h-24 z`} fill="none" stroke="#d8bf86" strokeWidth="1.5" />
      <path d={`M${x - 8} ${y - 12} l-3 22 M${x} ${y - 13} v24 M${x + 8} ${y - 12} l3 22`} stroke="#d8bf86" strokeWidth="1.2" />
    </g>
  )
}

/** A lamp's pool of light: centre and radii, px. */
export type Pool = [cx: number, cy: number, rx: number, ry: number]

/**
 * The dark of the hour over a room, with the lamps' pools left lit: a `color` rect at `opacity`, masked so it fades
 * out inside each pool.
 */
export function Shade({ id, x0, x1, pools, color, opacity }: { id: (name: string) => string; x0: number; x1: number; pools: Pool[]; color: string; opacity: number }) {
  if (opacity <= 0.001) return null
  return (
    <g>
      <defs>
        <radialGradient id={id('hole')}>
          <stop offset="0" stopColor="#000" />
          <stop offset="0.45" stopColor="#000" stopOpacity="0.85" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <mask id={id('shade')} maskUnits="userSpaceOnUse" x={x0} y="0" width={x1 - x0} height={VIEW.h}>
          <rect x={x0} y="0" width={x1 - x0} height={VIEW.h} fill="#fff" />
          {pools.map(([cx, cy, rx, ry], i) => (
            <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id('hole')})`} />
          ))}
        </mask>
      </defs>
      <rect x={x0} y="0" width={x1 - x0} height={VIEW.h} fill={color} opacity={opacity} mask={`url(#${id('shade')})`} />
    </g>
  )
}

/** Props every room takes. */
export interface RoomProps {
  /** The game clock: minutes since midnight of the day's start (past 1440 after midnight). */
  minute: number
  /** The world point at the centre of the view, in paces. The scene keeps the view inside its drawing. */
  cameraX: number
  /** People and the avatar, drawn in the room's world px between the room and its foreground. */
  children?: ReactNode
}

interface RoomFrameProps {
  className: string
  label: string
  worldL: number
  worldR: number
  cameraX: number
  /** What stays behind the room (a sky, a skyline), given how far the camera is from its leftmost, px. */
  far?: (along: number) => ReactNode
  room: ReactNode
  front?: ReactNode
  actorStyle?: CSSProperties
  children?: ReactNode
}

/** The box every room draws in: a 1440 x 840 view, the room's world SVG slid by the camera, the actors on top. */
export function RoomFrame({ className, label, worldL, worldR, cameraX, far, room, front, actorStyle, children }: RoomFrameProps) {
  const cam = cameraPx(cameraX, worldL, worldR)
  const w = worldR - worldL
  return (
    <div className={`bw ${className}`} role="img" aria-label={label} data-camera={Math.round(cam)}>
      {far?.(Math.max(0, cam - (worldL + VIEW.w / 2)))}
      <svg className="bw-layer" viewBox={`${worldL} 0 ${w} ${VIEW.h}`} width={w} height={VIEW.h} style={{ transform: `translateX(${worldL - cam + VIEW.w / 2}px)` }} aria-hidden="true">
        {room}
        <g className="bw-actors" style={actorStyle}>
          {children}
        </g>
        {front}
      </svg>
    </div>
  )
}
