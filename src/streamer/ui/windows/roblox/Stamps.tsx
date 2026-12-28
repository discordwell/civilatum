// A playtest is over: its last picture stays, and what came through it is stamped on that, one slam after the other, while
// the count goes up; the bugs he caught get red ones; then one line says it (sim/systems/build/arrival.ts has the times).
import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { BUGS, FEATURES, buildOfTier } from '../../../builds'
import { PLAYTEST_TEXT as T } from '../../../content/screens'
import { stampAt, stampsOf } from '../../../sim/systems/build'
import type { TestResult } from '../../../sim/systems/build/types'
import type { GameState } from '../../../sim/types'
import { cue } from '../../audio/engine'
import { faceOver, slots } from '../../desk/stream'
import { resultLine } from './result'

interface Stamp {
  word: string
  name: string
  bug: boolean
}

const stampsFor = (r: TestResult): Stamp[] => [
  ...r.stamped.map((f) => ({ word: T.tested, name: FEATURES[f].name, bug: false })),
  ...r.found.map((b) => ({ word: r.back.includes(b) ? T.back : T.bug, name: BUGS[b].name, bug: true })),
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
  const [size, off] = n <= 4 ? [Math.min(cw / 5.6, ch / 2.6, room.h * 0.2), 1] : [Math.min(cw / 6, ch / 3), 0.5]
  return {
    left: room.x + (room.w - here * cw) / 2 + (i - row * cols + 0.5 + dx * off) * cw,
    top: room.y + (row + 0.5 + dy * off) * ch,
    '--size': `${size.toFixed(1)}px`,
    '--turn': `${turn * (n <= 4 ? 1 : 0.6)}deg`,
  } as CSSProperties
}

/** The slam's own time, from high over the picture to down on it (roblox.css rb-slam; ui/audio/sounds.ts stamp). */
const FALL_MS = 100

/** The whole stream jumps: the picture, its marks and your face. */
function shake(el: Element | null | undefined, i: number): void {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const side = i % 2 ? 1 : -1
  const at = (x: number, y: number, turn: number): Keyframe => ({ transform: `translate(${x * side}px, ${y}px) rotate(${turn * side}deg)` })
  el.animate([at(0, 0, 0), at(5, 9, 0.35), at(-4, -5, -0.25), at(3, 3, 0.12), at(-1, -1, 0), at(0, 0, 0)], { delay: FALL_MS, duration: 260, easing: 'ease-out' })
}

export function Stamps({ s, r }: { s: GameState; r: TestResult }) {
  const ref = useRef<HTMLDivElement>(null)
  const age = s.clock.sec - r.at
  const all = stampsFor(r)
  const down = all.filter((_, i) => age >= stampAt(i))
  const heard = useRef(down.length)
  useEffect(() => {
    for (; heard.current < down.length; heard.current++) {
      cue('stamp', { n: heard.current, v: down[heard.current]!.bug ? 1 : 0 })
      shake(ref.current?.closest('.sm-stream'), heard.current)
    }
  })
  const { features } = buildOfTier(r.tier)
  const falling = all.length - down.length - r.found.length // of the features: the bugs come last
  const tested = features.filter((f) => s.build.features[f].stamped).length - Math.max(0, falling)
  const room = roomFor(s)
  return (
    <div className="rb-stamps" ref={ref} role="status">
      {features.length > 0 && (
        <p className="rb-count">
          <b key={tested}>{tested}</b> of {features.length} <small>tested</small>
        </p>
      )}
      {down.map((x, i) => (
        <div key={i} className={`rb-stamp${x.bug ? ' bug' : ''}${x.name.length > 24 ? ' long' : ''}`} style={placeOf(i, all.length, room)}>
          <div className="ink">
            <b>{x.word}</b>
            <span>{x.name}</span>
          </div>
        </div>
      ))}
      {age >= stampAt(stampsOf(r)) && <p className="rb-result">{resultLine(r, s)}</p>}
    </div>
  )
}
