// A playtest is over: its last picture stays, and what came through it is stamped on that, one slam after the other, while
// the count goes up; the bugs he caught get red ones, and the last there was to test in the whole game a gold one over them
// all; then one line says it (sim/systems/build/arrival.ts has the times).
import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { BUGS, FEATURES, buildOfTier } from '../../../builds'
import { PLAYTEST_TEXT as T } from '../../../content/screens'
import { lineAt, onlyWon, stampTimes } from '../../../sim/systems/build'
import type { Playtest, TestResult } from '../../../sim/systems/build/types'
import type { GameState } from '../../../sim/types'
import { cue } from '../../audio/engine'
import { faceOver, slots } from '../../desk/stream'
import { awayNames, resultLine } from './result'

interface Stamp {
  word: string
  name: string
  ink: 'good' | 'bug' | 'gold'
}

const stampsFor = (r: TestResult): Stamp[] => [
  ...r.stamped.map((f) => ({ word: T.tested, name: FEATURES[f].name, ink: 'good' as const })),
  ...r.found.map((b) => ({ word: r.back.includes(b) ? T.back : T.bug, name: BUGS[b].name, ink: 'bug' as const })),
  ...(onlyWon(r) ? [{ word: T.won, name: buildOfTier(r.tier).title, ink: 'good' as const }] : []),
  ...(r.ships ? [{ word: T.ships, name: buildOfTier(r.tier).title, ink: 'gold' as const }] : []),
]

/** Nobody stamps straight: degrees, and how far off its place, in parts of the place. */
const CROOKED = [
  [-10, 0.03, 0.02],
  [7, 0.03, 0.05],
  [5, 0.05, -0.02],
  [-7, -0.02, -0.04],
  [11, 0.02, 0.03],
  [-5, -0.05, 0.05],
  [-12, 0.04, -0.03],
  [6, -0.03, 0.02],
] as const

interface Room {
  x: number
  y: number
  w: number
  h: number
}

const EDGE = 14

/** The part of the picture the stamps have: under the count, over the line, beside your face or over it. */
function roomFor(s: GameState): Room {
  const slot = slots(s).find((x) => x.pane === 'roblox')
  if (!slot) return { x: 0, y: 0, w: 800, h: 500 }
  const face = faceOver(s, slot)
  const top = slot.h * 0.2
  const foot = slot.h * 0.84
  if (!face) return { x: EDGE, y: top, w: slot.w - 2 * EDGE, h: foot - top }
  const beside = slot.w - face.w
  if (beside < slot.w * 0.55) return { x: EDGE, y: top, w: slot.w - 2 * EDGE, h: Math.min(foot, face.y) - top }
  return { x: (face.x === 0 ? face.w : 0) + EDGE, y: top, w: beside - 2 * EDGE, h: foot - top }
}

/** Where the i-th of n goes, and how big its letters are: rows of up to three, a short last row in the middle. */
function placeOf(i: number, n: number, room: Room): CSSProperties {
  const cols = n === 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4
  const rows = Math.ceil(n / cols)
  const row = Math.floor(i / cols)
  const here = row === rows - 1 ? n - row * cols : cols
  const cw = room.w / cols
  const ch = room.h / rows
  const [turn, dx, dy] = CROOKED[i % CROOKED.length]!
  // A few lap over each other a little; many keep to their places, so that every name can be read.
  // In two rows a bug's name of three lines would lie under the next stamp.
  const [size, off] = n <= 4 ? [Math.min(cw / 5.8, ch / (rows > 1 ? 5.4 : 2.6), room.h * 0.2), rows > 1 ? 0.5 : 1] : [Math.min(cw / 6, ch / 3), 0.5]
  return {
    left: room.x + (room.w - here * cw) / 2 + (i - row * cols + 0.5 + dx * off) * cw,
    top: room.y + (row + 0.5 + dy * off) * ch,
    '--size': `${size.toFixed(1)}px`,
    '--turn': `${turn * (n <= 4 ? 1 : 0.6)}deg`,
  } as CSSProperties
}

/** The gold one, across all of it. */
const goldPlace = (room: Room): CSSProperties =>
  ({
    left: room.x + room.w / 2,
    top: room.y + room.h / 2,
    '--size': `${Math.min(room.w / 5.8, room.h * 0.36).toFixed(1)}px`,
    '--turn': '-8deg',
  }) as CSSProperties

/** The slam's own time, from high over the picture to down on it (roblox.css rb-slam; ui/audio/sounds.ts stamp). */
const FALL_MS = 100

/** The whole stream jumps: the picture, its marks and your face. */
function shake(el: Element | null | undefined, i: number, hard = 1): void {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const side = i % 2 ? 1 : -1
  const at = (x: number, y: number, turn: number): Keyframe => ({ transform: `translate(${x * side * hard}px, ${y * hard}px) rotate(${turn * side * hard}deg)` })
  el.animate([at(0, 0, 0), at(5, 9, 0.35), at(-4, -5, -0.25), at(3, 3, 0.12), at(-1, -1, 0), at(0, 0, 0)], { delay: FALL_MS, duration: 260 * hard, easing: 'ease-out' })
}

/** Seconds that one stays which comes down while he plays on. */
const STAYS = 3.4
/** He has got somewhere on the island, and that has tested something: its stamp with the count, up beside him, and he plays on. */
export function Passing({ s, pt }: { s: GameState; pt: Playtest }) {
  const ref = useRef<HTMLDivElement>(null)
  const n = pt.passed?.length ?? 0
  const heard = useRef(n)
  useEffect(() => {
    if (n > heard.current) {
      cue('stamp', { n: n - 1, v: 0 })
      shake(ref.current?.closest('.sm-stream'), n, 0.6)
    }
    heard.current = n
  }, [n])
  const last = pt.passed?.at(-1)
  if (!last || s.clock.sec - last.at > STAYS) return null
  const { features } = buildOfTier(pt.tier)
  const tested = features.filter((f) => s.build.features[f].stamped).length
  const room = roomFor(s), size = Math.min(room.w / 11, room.h * 0.13), { name } = FEATURES[last.feature]
  const [x, y] = [room.x + room.w - size * 3.3, room.y + size * 1.7]
  return (
    <div className="rb-stamps passing" ref={ref} role="status" key={n}>
      {/* Under it, for up on the left the card says where he has got to. */}
      <p className="rb-count" style={{ left: x, top: y + size * 1.75, fontSize: size * 0.85 }}>
        <b>{tested}</b> of {features.length}
      </p>
      <div className={`rb-stamp good${name.length > 24 ? ' long' : ''}`} style={{ left: x, top: y, '--size': `${size.toFixed(1)}px`, '--turn': `${n % 2 ? 7 : -8}deg` } as CSSProperties}>
        <div className="ink">
          <b>{T.tested}</b>
          <span>{name}</span>
        </div>
      </div>
    </div>
  )
}

/** `off`: Publish has come up over the picture, and they fly off it. */
export function Stamps({ s, r, off }: { s: GameState; r: TestResult; off: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const age = s.clock.sec - r.at
  const all = stampsFor(r)
  const times = stampTimes(r)
  const down = all.filter((_, i) => age >= times[i]!)
  const heard = useRef(down.length)
  useEffect(() => {
    for (; heard.current < down.length; heard.current++) {
      const { ink } = down[heard.current]!
      cue(ink === 'gold' ? 'shipIt' : 'stamp', { n: heard.current, v: ink === 'bug' ? 1 : 0 })
      shake(ref.current?.closest('.sm-stream'), heard.current, ink === 'gold' ? 1.8 : 1)
    }
  })
  const { features } = buildOfTier(r.tier)
  const falling = Math.max(0, r.stamped.length - down.filter((x) => x.ink === 'good').length)
  const tested = features.filter((f) => s.build.features[f].stamped).length - falling
  const room = roomFor(s)
  const places = Math.max(1, r.stamped.length + r.found.length), names = awayNames(r, s)
  return (
    <div className={`rb-stamps${off ? ' off' : ''}`} ref={ref} role="status">
      {features.length > 0 && (
        <p className="rb-count">
          <b key={tested}>{tested}</b> of {features.length} <small>working</small>
        </p>
      )}
      {down.map((x, i) => (
        <div key={i} className={`rb-stamp ${x.ink}${x.name.length > 24 ? ' long' : ''}`} style={x.ink === 'gold' ? goldPlace(room) : placeOf(i, places, room)}>
          <div className="ink">
            <b>{x.word}</b>
            <span>{x.name}</span>
          </div>
        </div>
      ))}
      {age >= lineAt(r) && !off && (
        <p className="rb-result">
          {resultLine(r, s)}
          {names && <small>{names}</small>}
        </p>
      )}
    </div>
  )
}
