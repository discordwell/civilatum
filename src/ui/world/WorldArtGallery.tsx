// `?only=world-art`: the walkable world's drawings, alone. `&show=` picks one section for a screenshot:
// poses, places, street, regulars, walk; or one frame: `one` (&pose, &size), `street1` (&at in paces, &min the
// clock, &talk to have the owner talking), `room1` (&pose, &x) and `hall1` (&pose, &x, &going up|down: with
// pose=stairs, you climb that flight, round and round).
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { DoorArt, Figure } from '../hallway/Door'
import { Wall } from '../hallway/Wall'
import { lookOf } from '../hallway/looks'
import type { Look } from '../hallway/looks'
import { RoomScene } from '../shell/RoomScene'
import { skyAt } from '../shell/model'
import { AVATAR_POSES, AVATAR_SIZE, Avatar, avatarSeat } from './Avatar'
import type { AvatarPose } from './Avatar'
import { CLIMB_DEFAULT_CYCLE, FIG_H, RUN, avatarCycleSec } from './gait'
import { REGULARS, REGULAR_HEIGHTS, Regular, regularBox } from './Regular'
import type { RegularWho } from './Regular'
import { Stairwell, STAIRWELL_ART } from './Stairwell'
import { BODEGA_SILL, GROUND_Y, PX_PER_PACE, STREET_AVATAR_SIZE, STREET_LEN, STREET_SPOTS, StreetScene, streetCamera } from './StreetScene'
import './HallwayScene.css'
import '../shell/RoomScene.css'
import './WorldArtGallery.css'

const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)
const WALK_SPEED = 50

function Poses() {
  const sizes = [AVATAR_SIZE.street, AVATAR_SIZE.hallway, AVATAR_SIZE.room] as const
  return (
    <section className="wa-sec">
      <h2>You, in every pose</h2>
      {sizes.map((size) => (
        <div key={size} className="wa-row">
          <h3>{size} px</h3>
          <div className="wa-poses">
            {AVATAR_POSES.map((pose: AvatarPose) => (
              <figure key={pose} className="wa-pose">
                {/* the climb only reads moving along a flight (Places); here it holds its step-up frame */}
                <div className={`wa-pair${pose === 'stairs' ? ' wa-still' : ''}`}>
                  <Avatar pose={pose} facing={1} size={size} />
                  <Avatar pose={pose} facing={-1} size={size} />
                </div>
                <figcaption>{pose}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

/** `&show=one&pose=walk&size=600`: one avatar, big, both ways, with a hallway neighbour standing between for scale. */
function One() {
  const pose = (params.get('pose') ?? 'idle') as AvatarPose
  const size = Number(params.get('size')) || 600
  const h = (size * 262) / 231
  return (
    <section className="wa-sec wa-one">
      <Avatar pose={pose} facing={1} size={size} />
      <svg viewBox="0 40 130 262" width={(h * 130) / 262} height={h} aria-hidden="true">
        <Figure look={lookOf('dale')} mood="neutral" />
      </svg>
      <Avatar pose={pose} facing={-1} size={size} />
    </section>
  )
}

// ---------- the avatar in the places that exist ----------

const SKY_NOON = skyAt(12 * 60)

/**
 * Stand-in seat, gallery only: a side-on stool whose top is where avatarSeat() says the seat goes. The room's desk
 * chair is drawn from behind, so a scene that seats you side-on brings its own seat at that height.
 */
function Stool({ x, y, size }: { x: number; y: number; size: number }) {
  const seat = avatarSeat(size)
  const k = size / FIG_H
  const top = y + seat.dy
  return (
    <g fill="#6b4532">
      <rect x={x + seat.dx - 26 * k} y={top} width={52 * k} height={6 * k} rx={2 * k} fill="#8a5a3a" />
      <path d={`M${x - 20 * k} ${top + 6 * k} L${x - 24 * k} ${y} h${5 * k} L${x - 15 * k} ${top + 6 * k} Z M${x + 15 * k} ${top + 6 * k} L${x + 19 * k} ${y} h${5 * k} L${x + 20 * k} ${top + 6 * k} Z`} />
    </g>
  )
}

/** The bedroom as the game draws it, with you in it at the room's size; sitting, on a stand-in stool. */
function RoomWithYou({ pose, x, facing }: { pose: AvatarPose; x: number; facing: 1 | -1 }) {
  return (
    <div className="rm wa-room">
      <RoomScene sky={SKY_NOON} work={{ tone: 'calm', level: 0.3 }} home={{ tone: 'wants', level: 0.7 }} delivery="none" />
      <svg className="wa-over" viewBox="0 0 1440 840" aria-hidden="true">
        {pose === 'sit' && <Stool x={x} y={800} size={AVATAR_SIZE.room} />}
        <Avatar pose={pose} facing={facing} size={AVATAR_SIZE.room} x={x} y={800} pxPerSec={WALK_SPEED * 14.4} />
      </svg>
    </div>
  )
}

const HALL_DOORS = ['dana', 'you', 'walter', 'renata', 'tanner', 'kip', 'dale'] as const
const UNITS: Record<string, string> = { dana: '4D', you: '4E', walter: '5C', renata: '5E', tanner: '6B', kip: '7B', dale: '8C' }
const YOUR_DOOR: Look = { ...lookOf('dale'), door: '#4a3352', decor: 'plain', mat: 'SHIP IT', leak: '#9c7bff' }

/**
 * You on a flight of the stairwell placed at (sx, sy), going round and round: the anchor moves two steps along the
 * flight each cycle from the flight's start, so the feet stay on the treads.
 */
function Climbing({ sx, sy, way }: { sx: number; sy: number; way: 'up' | 'down' }) {
  const f = STAIRWELL_ART[way]
  const step = { x: f.step[0], y: f.step[1] }
  const start = { x: sx + f.start[0], y: sy + f.start[1] }
  const style = { ['--dx' as string]: `${2 * step.x}px`, ['--dy' as string]: `${2 * step.y}px`, ['--t' as string]: `${CLIMB_DEFAULT_CYCLE}s` }
  return (
    <g className="wa-climb" style={style}>
      <Avatar pose="stairs" climb={way} facing={f.facing} size={AVATAR_SIZE.hallway} x={start.x} y={start.y} pxPerSec={Math.abs(2 * step.x) / CLIMB_DEFAULT_CYCLE} />
    </g>
  )
}

/** The hallway's wall and its right-hand doors, the stairwell at the end, and you in front at the hallway's size. */
function HallWithYou({ pose, x, going }: { pose: AvatarPose; x: number; going?: 'up' | 'down' }) {
  const pitch = 150
  const sx = 40 + HALL_DOORS.length * pitch
  return (
    <div className="hs wa-hall">
      <Wall minute={12 * 60} />
      <svg className="wa-over" viewBox="0 0 1440 560" aria-hidden="true">
        {HALL_DOORS.map((id, i) => (
          <svg key={id} x={40 + i * pitch} y={174} width={130} height={330} overflow="visible">
            <DoorArt unit={UNITS[id]!} plate={id === 'you' ? '(YOU)' : id.toUpperCase()} look={id === 'you' ? YOUR_DOOR : lookOf(id)} open={false} mood="neutral" />
          </svg>
        ))}
        <svg x={sx} y={174} width={STAIRWELL_ART.w} height={STAIRWELL_ART.h} overflow="visible">
          <Stairwell going={going} />
        </svg>
        {pose === 'stairs' ? <Climbing sx={sx} sy={174} way={going ?? 'up'} /> : <Avatar pose={pose} facing={1} size={AVATAR_SIZE.hallway} x={x} y={484} pxPerSec={WALK_SPEED * 7} />}
      </svg>
    </div>
  )
}

function Places() {
  return (
    <section className="wa-sec">
      <h2>You, where you already live</h2>
      <div className="wa-places">
        <div className="wa-half wa-half-room">
          <RoomWithYou pose="idle" x={560} facing={1} />
        </div>
        <div className="wa-half wa-half-room">
          <RoomWithYou pose="sit" x={300} facing={1} />
        </div>
        <div className="wa-half wa-half-hall">
          <HallWithYou pose="knock" x={400} />
        </div>
        <div className="wa-half wa-half-hall">
          <HallWithYou pose="stairs" x={0} going="up" />
        </div>
        <div className="wa-half wa-half-hall">
          <HallWithYou pose="stairs" x={0} going="down" />
        </div>
        <div className="wa-half wa-half-room">
          <RoomWithYou pose="walk" x={980} facing={1} />
        </div>
      </div>
    </section>
  )
}

// ---------- the street ----------

/** One street frame: the camera at `at` paces, the clock at `minute`, you walking toward the camera's middle. */
function StreetFrame({ at, minute, talking = false }: { at: number; minute: number; talking?: boolean }) {
  const cam = streetCamera(at)
  const youX = talking ? BODEGA_SILL.x - 90 : Math.min(STREET_LEN, Math.max(0, at - 16)) * PX_PER_PACE
  return (
    <StreetScene minute={minute} cameraX={cam}>
      <Regular who="owner" talking={talking} mood={talking ? 'pleased' : undefined} size={STREET_AVATAR_SIZE} x={BODEGA_SILL.x} y={BODEGA_SILL.y} />
      <Avatar pose={talking ? 'idle' : 'walk'} facing={1} size={STREET_AVATAR_SIZE} x={youX} y={GROUND_Y} pxPerSec={WALK_SPEED * PX_PER_PACE} />
    </StreetScene>
  )
}

const TIMES = [
  { label: 'morning', minute: 9 * 60 + 30 },
  { label: 'dusk', minute: 18 * 60 + 10 },
  { label: 'night', minute: 23 * 60 },
]

function StreetGrid() {
  return (
    <section className="wa-sec">
      <h2>The street</h2>
      {TIMES.map((tm) => (
        <div key={tm.label} className="wa-row">
          <h3>{tm.label}</h3>
          <div className="wa-places">
            <div className="wa-half">
              <StreetFrame at={STREET_SPOTS.entrance} minute={tm.minute} />
            </div>
            <div className="wa-half">
              <StreetFrame at={STREET_SPOTS.bodega} minute={tm.minute} talking={tm.label === 'dusk'} />
            </div>
          </div>
        </div>
      ))}
    </section>
  )
}

function StreetOne() {
  const at = Number(params.get('at') ?? STREET_SPOTS.entrance)
  const minute = Number(params.get('min') ?? 600)
  return <StreetFrame at={at} minute={minute} talking={params.has('talk')} />
}

// ---------- the regulars ----------

/** Stand-in furniture, gallery only: the scenes that seat the regulars draw their own. */
function StandIn({ who, ax, ground, size }: { who: RegularWho; ax: number; ground: number; size: number }) {
  const seat = ground - REGULAR_HEIGHTS.seat * size
  const table = ground - REGULAR_HEIGHTS.table * size
  const k = size / 231
  if (who === 'founder')
    return (
      <g>
        <rect x={ax - 70 * k} y={seat - 86 * k} width={210 * k} height={70 * k} rx={12 * k} fill="#6b5a7a" />
        <rect x={ax - 78 * k} y={seat - 6 * k} width={226 * k} height={ground - seat - 10 * k} rx={6 * k} fill="#5a4a68" />
        <rect x={ax - 70 * k} y={seat - 14 * k} width={104 * k} height={18 * k} rx={8 * k} fill="#7a6a8a" />
        <rect x={ax + 36 * k} y={seat - 14 * k} width={104 * k} height={18 * k} rx={8 * k} fill="#7a6a8a" />
        <rect x={ax - 92 * k} y={seat - 40 * k} width={24 * k} height={ground - seat + 34 * k} rx={8 * k} fill="#4a3c58" />
        <rect x={ax + 138 * k} y={seat - 40 * k} width={24 * k} height={ground - seat + 34 * k} rx={8 * k} fill="#4a3c58" />
      </g>
    )
  if (who === 'cryptographer')
    return (
      <g>
        <rect x={ax - 170 * k} y={table} width={120 * k} height={10 * k} rx={2} fill="#b4ab9c" />
        <rect x={ax - 120 * k} y={table + 10 * k} width={20 * k} height={ground - table - 10 * k} fill="#a59c8c" />
        <rect x={ax - 140 * k} y={ground - 8 * k} width={60 * k} height={8 * k} fill="#9b9488" />
        <rect x={ax - 26 * k} y={seat} width={52 * k} height={ground - seat} rx={4 * k} fill="#9b9488" />
      </g>
    )
  return (
    <g>
      <rect x={ax - 80 * k} y={ground - 150 * k} width={160 * k} height={150 * k} fill="#2a2030" />
      <rect x={ax - 72 * k} y={ground - 142 * k} width={144 * k} height={142 * k} fill="#e8d4a8" />
    </g>
  )
}

function RegularCell({ who, talking, size }: { who: RegularWho; talking: boolean; size: number }) {
  const box = regularBox(who, size)
  const W = Math.round(box.width * 1.3 + 140 * (size / 231))
  const H = Math.round(box.height + 30)
  const ax = W / 2 + (who === 'cryptographer' ? 60 : who === 'founder' ? -30 : 0) * (size / 231)
  const ground = H - 14
  return (
    <figure className="wa-pose">
      <svg width={W} height={H} aria-hidden="true">
        <rect y={ground} width={W} height={H - ground} fill="#2a1b26" />
        <StandIn who={who} ax={ax} ground={ground} size={size} />
        {who === 'owner' && <rect x={ax - 90 * (size / 231)} y={ground} width={180 * (size / 231)} height={10} fill="#8a6a4a" />}
        <Regular who={who} talking={talking} mood={talking ? 'pleased' : undefined} size={size} x={ax} y={ground} />
      </svg>
      <figcaption>
        {who}, {talking ? 'talking' : 'idle'}
      </figcaption>
    </figure>
  )
}

function Regulars() {
  return (
    <section className="wa-sec">
      <h2>The regulars</h2>
      {[AVATAR_SIZE.hallway, AVATAR_SIZE.street].map((size) => (
        <div key={size} className="wa-row">
          <h3>{size} px</h3>
          <div className="wa-poses">
            {REGULARS.flatMap((who) => [false, true].map((talking) => <RegularCell key={`${who}-${talking}`} who={who} talking={talking} size={size} />))}
          </div>
        </div>
      ))}
    </section>
  )
}

// ---------- the run, frozen ----------

/** Freeze every animation under `root` at `phase` of a `cycle`-second loop. */
function freeze(root: HTMLElement, phase: number, cycle: number) {
  for (const a of root.getAnimations({ subtree: true })) {
    a.pause()
    a.currentTime = phase * cycle * 1000
  }
}

/**
 * The run frozen at twelve phases, the ground moving under it as the scene would move it. The red and blue marks
 * are where the near and far foot land; a planted slipper should stay on its mark.
 */
function WalkStrip({ size, pxPerSec, label }: { size: number; pxPerSec: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const cycle = avatarCycleSec(size, pxPerSec)
  const k = size / FIG_H
  const stride = RUN.stride * k
  const land = (RUN.stride * RUN.stance * k) / 2
  const W = Math.round(size * 0.95)
  useEffect(() => {
    ref.current?.querySelectorAll<HTMLElement>('[data-phase]').forEach((cell) => freeze(cell, Number(cell.dataset.phase), cycle))
  })
  return (
    <div className="wa-row">
      <h3>
        {label}
        <br />
        {(2 / cycle).toFixed(1)} steps/s
      </h3>
      <div className="wa-strip" ref={ref}>
        {Array.from({ length: 12 }, (_, i) => {
          const t = i / 12
          const shift = -t * stride
          const marks = [0, 0.5, 1, -0.5].map((n) => ({ x: W / 2 + land + n * stride + shift, c: n % 1 === 0 ? '#ff5d8f' : '#6ccbff' }))
          return (
            <div key={i} className="wa-cell" data-phase={t} style={{ width: W }}>
              <svg className="wa-ground" viewBox={`0 0 ${W} 14`} width={W} height={14}>
                {marks.map((m, n) => (
                  <path key={n} d={`M${m.x - 4} 14 L${m.x} 6 L${m.x + 4} 14 Z`} fill={m.c} />
                ))}
              </svg>
              <Avatar pose="walk" facing={1} size={size} pxPerSec={pxPerSec} />
              <small>{t.toFixed(2)}</small>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Walk() {
  return (
    <section className="wa-sec">
      <h2>The run, frozen</h2>
      <WalkStrip size={AVATAR_SIZE.street} pxPerSec={WALK_SPEED * PX_PER_PACE} label="street" />
      <WalkStrip size={AVATAR_SIZE.hallway} pxPerSec={WALK_SPEED * 7} label="hallway" />
      <WalkStrip size={AVATAR_SIZE.room} pxPerSec={WALK_SPEED * 14.4} label="room" />
    </section>
  )
}

const SECTIONS: Record<string, () => ReactNode> = {
  poses: () => <Poses />,
  places: () => <Places />,
  street: () => <StreetGrid />,
  regulars: () => <Regulars />,
  walk: () => <Walk />,
}

const FRAMES: Record<string, () => ReactNode> = {
  one: () => <One />,
  street1: () => <StreetOne />,
  room1: () => <RoomWithYou pose={(params.get('pose') ?? 'idle') as AvatarPose} x={Number(params.get('x') ?? 560)} facing={1} />,
  hall1: () => <HallWithYou pose={(params.get('pose') ?? 'idle') as AvatarPose} x={Number(params.get('x') ?? 400)} going={params.get('going') === 'down' ? 'down' : params.get('going') === 'up' ? 'up' : undefined} />,
}

export function WorldArtGallery() {
  const show = params.get('show')
  const frame = show ? FRAMES[show] : undefined
  if (frame) return <div className="wa-frame">{frame()}</div>
  return <div className="wa">{show && SECTIONS[show] ? SECTIONS[show]!() : Object.values(SECTIONS).map((s, i) => <div key={i}>{s()}</div>)}</div>
}
