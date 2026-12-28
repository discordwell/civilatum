import { courseOf, nextGap } from './course'
import { clamp } from './math'
import { T } from './tuning'
import type { Course, Input, State } from './types'

// The autopilot: it plays from the state alone. It is on the screen for hours, so it has moods: careful, or lucky, when it
// answers late, leans much too far and jumps short. Both come from the seed and the clock, and no two climbs are the same.

/** A place to jump: at full speed Space comes up best at `to`, never after `edge`, with this much crouch. */
export interface Leap { from: number; to: number; edge: number; need: number; gap: boolean }
/** Slower, one jumps nearer to it. */
export const jumpAt = (l: Leap, speed: number) => l.gap ? l.to : l.edge - (l.edge - l.to) * clamp(speed / PACE)

/** Crouch enough to go this far, from a lip to the far side. */
function crouchFor(far: number, up: number, speed: number) {
  const t = (far + 0.35) / speed
  return clamp((up / t + (T.gravity * t) / 2 - T.hop) / (T.full - T.hop) + 0.1)
}

/** The speed the leaps are reckoned for. */
const PACE = 3.94
const known = new Map<Course, readonly Leap[]>()
export function leapsOf(c: Course): readonly Leap[] {
  let list = known.get(c)
  if (list) return list
  const { gravity } = T
  list = [
    ...c.gaps.map((g) => {
      const canvas = c.things.find((t) => t.kind === 'canvas' && t.x > g.from && t.x < g.to)
      const speed = c.tilts.length && g.fall !== 'slip' ? 4.4 : 3.8
      return { from: g.from - 1.6, to: g.from - 0.25, edge: g.from, need: canvas ? 0.1 : crouchFor(g.to - g.from + 0.25, 0, speed), gap: true }
    }),
    ...c.things.filter((t) => t.kind === 'bar' || t.kind === 'car').map((t) => {
      const [reach, high] = [t.kind === 'car' ? 1.9 : 1.3, t.tops![0][1]]
      const time = (reach - 0.2) / 3.6
      const vy = high / time + (gravity * time) / 2
      return { from: t.x - reach - 0.6, to: t.x - reach, edge: t.x - T.front - 0.15,
        need: clamp((vy - T.hop) / (T.full - T.hop) + 0.2, 0.05), gap: false }
    }),
    ...c.steps.map(([x]) => ({ from: x - 1.9, to: x - 1.3, edge: x - T.front - 0.15, need: 0.12, gap: false })),
  ].sort((a, b) => a.to - b.to)
  known.set(c, list)
  return list
}
export const nextLeap = (s: State) => leapsOf(courseOf(s)).find((l) => s.x < l.edge)

/** The nearest case still coming at him, and how far off it is. */
export function nextCase(s: State) {
  let best = Infinity
  courseOf(s).things.forEach((t, i) => {
    const l = s.things[i]
    const d = t.x + l.x - s.x
    if (t.kind === 'suitcase' && !l.gone && l.hit < 0 && d > 0.3 && Math.abs(l.z - s.z) < 1.15) best = Math.min(best, d)
  })
  return best
}

const hash = (...n: number[]) => {
  const x = Math.sin(n.reduce((a, b) => a * 57.31 + b * 12.9898, 1.7)) * 43758.5453
  return x - Math.floor(x)
}
/** How often, of each mood's 5 s or of each place: it is lucky, it looks away till it falls, it jumps short, and it slips at
 * the very end of the tower. Its once-a-climb rest falls into one of the slots from `rest` on. */
const MOOD = { ticks: 300, lucky: 0.5, away: 0.12, short: 0.17, end: 0.13, rest: 5 }

export function bot(s: State): Input {
  if (s.fall || s.goal) return {}
  const c = courseOf(s)
  const slot = Math.floor(s.tick / MOOD.ticks)
  const into = (s.tick % MOOD.ticks) / 60
  const trip = s.falls.length
  const gap = nextGap(c, s.x)
  const near = gap ? gap.from - s.x : 99

  // Once a climb it stands and looks about.
  if (slot === MOOD.rest + Math.floor(hash(s.seed, 77) * 5) && into < 4.6 && !s.air && s.on < 0 && (near > 8 || Math.abs(s.speed) < 0.2)) {
    return { lean: Math.abs(s.lean) > 0.3 ? -Math.sign(s.lean) : 0 }
  }

  // The balance. Lucky, it leans out on purpose and has to save it; now and then it looks away for good.
  const luck = hash(s.seed, slot)
  const wary = near < 6 || s.x > 214 || nextCase(s) < 7
  const lucky = luck < MOOD.lucky && !wary
  const end = s.x > 252 && hash(s.seed, trip, 31) < MOOD.end
  const away = end || (hash(s.seed, slot, 4) < MOOD.away && !wary && s.x > 34 && into > 0.6)
  const out = hash(s.seed, slot, 6) < 0.5 ? 1 : -1
  const against = s.gust ? s.gust.side * 0.22 : 0
  const risk = s.lean + against + (lucky ? 0.05 : 0.16) * s.omega + 0.14 * s.z
  const late = lucky ? 0.6 + 0.24 * hash(s.seed, slot, 2) : 0.36
  let lean = Math.abs(risk) > late || (s.peril && Math.abs(s.lean) > 0.2) ? -Math.sign(risk) : 0
  if (away) lean = end ? 1 : out
  else if (lucky && into > 1 && into < 1.8 && !s.peril) lean = out

  // The jumps: at every second lip it waits for the thunk.
  const leap = nextLeap(s)
  const pace = Math.max(1.5, s.speed)
  let jump = false
  if (leap && !s.jumping) {
    const n = leapsOf(c).indexOf(leap)
    const thunk = leap.gap && hash(s.seed, n, trip, 5) < 0.5
    const short = leap.gap && hash(s.seed, n, trip, 9) < MOOD.short
    const at = short ? leap.to : thunk ? leap.from + 0.2 : leap.gap ? leap.to - 0.1 - 0.35 * hash(s.seed, n, trip) : jumpAt(leap, s.speed)
    const need = short ? 0 : thunk ? Math.max(0.35, leap.need - 0.3) : leap.need
    jump = s.x < at && (at - s.x) / pace < Math.max(0.05, need) * s.feel.crouch
  }
  const off = nextCase(s)
  if (!jump && off < 6.4 && !(leap && leap.edge - s.x < 3)) jump = off > (hash(s.seed, slot, 3) < 0.1 ? 0.9 : 2.35) && off < 4.6
  return { drive: 1, lean, jump }
}
