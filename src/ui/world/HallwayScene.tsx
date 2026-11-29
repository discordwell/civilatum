// The hallway you walk along (user, 2026-11-28: "The guy lives in an apartment complex. He can go by apartment
// neighbors and stuff."): the ten doors 20 paces apart, yours among them, and the stairwell at the right end, drawn at
// the building's scale (building.tsx: 10 px a pace, the wall meeting the carpet at WALL_BASE) so it is the same
// building as the lobby, the roof and the laundry room. The doors and the stairwell are the hallway's own art
// (hallway/Door.tsx DoorArt, Stairwell.tsx) at 1:1; the wall's pictures and notices are hallway/Wall.tsx's,
// spread along its length.
import { memo } from 'react'
import type { ReactNode } from 'react'
import { DoorShading, HallCamera, wallPieces } from '../hallway/Wall'
import { DoorArt } from '../hallway/Door'
import type { Look, Mood } from '../hallway/looks'
import { BuildingPatterns, Crown, HallWall, RoomFrame, WALL_BASE, useIds } from './building'
import { STAIRWELL_ART, Stairwell } from './Stairwell'
import './HallwayScene.css'

/** The hallway's drawing runs a little past both ends of its paces (10 px a pace): the wall past the stairwell. */
export const HALL_EDGES = { left: -40, right: 2440 } as const
/** Door art units (a door is 130 x 330, its floor line at y 296) sit 1:1 in the hallway's px. */
const DOOR_W = 130
const DOOR_FLOOR = 296
const DOOR_TOP = WALL_BASE - DOOR_FLOOR
/** The strip's chair rail is at y 338, the building's at 458: the wall's pieces move down by the difference. */
const PIECE_DY = 120
/** Where each of the wall's pieces hangs, its middle in the hallway's px, in wallPieces' order. */
const PIECE_AT = [300, 620, 1000, 1880, 1390, 1640, 2242]
/** Where the ceiling meets the wall's crown: a low hallway ceiling, its lights flush with it. */
const CEIL = 36
const LIGHTS = [160, 560, 960, 1360, 1760]
const FLICKER = 2160
const L = HALL_EDGES.left
const R = HALL_EDGES.right

/** One door along the hallway, as the scene draws it. */
export interface HallDoor {
  key: string
  /** The door's middle, px. */
  x: number
  unit: string
  plate: string
  look: Look
  open: boolean
  /** Open with nobody in it: you, going through your own. */
  nobody?: boolean
  mood: Mood
  /** Your agents run on their account: a lilac glow under the door. */
  lit?: boolean
  visitor?: { look: Look; mood: Mood }
  /** What is hung on the door besides its own decor (your door's note). */
  extra?: ReactNode
}

interface HallwaySceneProps {
  minute: number
  cameraX: number
  doors: HallDoor[]
  /** The stairs' foot, px. */
  stairsX: number
  /** The flight in use: it lights. */
  going: 'up' | 'down' | null
  children?: ReactNode
}

export function HallwayScene({ minute, cameraX, doors, stairsX, going, children }: HallwaySceneProps) {
  return (
    <RoomFrame
      className="hs"
      label="The hallway: ten apartment doors, yours among them, and the stairwell at the end"
      worldL={L}
      worldR={R}
      cameraX={cameraX}
      room={
        <g>
          <HallBack minute={Math.floor(minute)} />
          {doors.map((d) => (
            <svg key={d.key} x={d.x - DOOR_W / 2} y={DOOR_TOP} width={DOOR_W} height={330} overflow="visible">
              <DoorArt unit={d.unit} plate={d.plate} look={d.look} open={d.open} nobody={d.nobody} mood={d.mood} lit={d.lit} visitor={d.visitor}>
                {d.extra}
              </DoorArt>
            </svg>
          ))}
          <svg x={stairsX - STAIRWELL_ART.stairsX} y={WALL_BASE - STAIRWELL_ART.floorY} width={STAIRWELL_ART.w} height={STAIRWELL_ART.h} overflow="visible">
            <Stairwell going={going} />
          </svg>
        </g>
      }
    >
      {children}
    </RoomFrame>
  )
}

/** The wall, the ceiling and its lights, the pictures and notices, and the carpet: everything but the doors. */
const HallBack = memo(function HallBack({ minute }: { minute: number }) {
  const id = useIds()
  const pieces = wallPieces(minute)
  return (
    <g>
      <defs>
        <BuildingPatterns id={id} />
        <DoorShading />
        <linearGradient id={id('floor-fade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a140c" stopOpacity="0" />
          <stop offset="1" stopColor="#2a140c" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <Crown x0={L} x1={R} y={CEIL} />
      <HallWall id={id} x0={L} x1={R} top={CEIL + 27} />
      <rect x={L} y={WALL_BASE} width={R - L} height={840 - WALL_BASE} fill={`url(#${id('carpet')})`} />
      <rect x={L} y={WALL_BASE} width={R - L} height={840 - WALL_BASE} fill={`url(#${id('floor-fade')})`} />
      <rect x={L} y={WALL_BASE} width={R - L} height="8" fill="#1a0f14" opacity="0.35" />
      {LIGHTS.map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={CEIL + 28} rx="240" ry="220" fill={`url(#${id('warm')})`} />
          <ellipse cx={x} cy={CEIL + 26} rx="40" ry="9" fill="#fff6dc" />
        </g>
      ))}
      <g className="hw-flicker">
        <ellipse cx={FLICKER} cy={CEIL + 28} rx="220" ry="200" fill={`url(#${id('warm')})`} opacity="0.7" />
        <ellipse cx={FLICKER} cy={CEIL + 26} rx="40" ry="9" fill="#e8dcbc" />
      </g>
      {pieces.map((p, i) => (
        <g key={p.x0} transform={`translate(${(PIECE_AT[i] ?? p.x0) - (p.x0 + p.x1) / 2} ${PIECE_DY})`}>
          {p.node}
        </g>
      ))}
      <HallCamera x={1180} y={CEIL + 40} />
      {/* both ends of the hallway: the wall turning the corner */}
      <rect x={L} y={CEIL} width="26" height={WALL_BASE - CEIL} fill="#1a0f14" opacity="0.4" />
      <rect x={R - 26} y={CEIL} width="26" height={WALL_BASE - CEIL} fill="#1a0f14" opacity="0.4" />
    </g>
  )
})
