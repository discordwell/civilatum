import { courseOf, nextGap, width } from './course'
import { clamp, TAU } from './math'
import { has } from './state'
import { PACE, T } from './tuning'
import type { Course, Input, State } from './types'

// The autopilot: it plays from the state alone. It is on the screen for hours, so it has moods: careful, or lucky, when it
// answers late, leans much too far and jumps short. Both come from the seed and the clock, and no two climbs are the same.

/** A place to jump: at full speed Space comes up best at `to`, never after `edge`, with this much crouch. */
export interface Leap { from: number; to: number; edge: number; need: number; gap: boolean; /** The way runs down to it, and he comes as fast as he can go (tuning.ts `run`). */ runs?: true }
/** Slower, one jumps nearer to it. */
export const jumpAt = (l: Leap, speed: number) => l.gap ? l.to : l.edge - (l.edge - l.to) * clamp(speed / PACE)

/** Crouch enough to go this far, from a lip to the far side. */
function crouchFor(far: number, up: number, speed: number) {
  const t = (far + 0.35) / speed
  return clamp((up / t + (T.gravity * t) / 2 - T.hop) / (T.full - T.hop) + 0.1)
}

const known = new Map<Course, readonly Leap[]>()
export function leapsOf(c: Course): readonly Leap[] {
  let list = known.get(c)
  if (list) return list
  const { gravity } = T
  list = [
    ...c.gaps.map((g) => {
      const canvas = c.things.find((t) => t.kind === 'canvas' && t.x > g.from && t.x < g.to)
      const runs = c.tilts.length > 0 && g.fall !== 'slip', speed = runs ? 4.4 : 3.8
      return { from: g.from - 1.6, to: g.from - 0.25, edge: g.from, need: canvas ? 0.1 : crouchFor(g.to - g.from + 0.25, 0, speed), gap: true, ...(runs ? { runs } : null) }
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
/**
 * How often, of each mood's 5 s or of each place: it is lucky, it looks away till it falls, it jumps short, it takes the rail,
 * it stops before a lip and rolls back for a run-up, it jumps for joy on a thunk, it dawdles, and it slips at the very end
 * of the tower. Its once-a-climb rest falls into one of the slots from `rest` on.
 */
const MOOD = { ticks: 300, lucky: 0.75, away: 0.085, short: 0.16, rail: 0.45, shy: 0.16, joy: 0.22, slow: 0.35, end: 0.11, rest: 4 }

export function bot(s: State): Input {
  if (s.fall || s.goal) return {}
  const c = courseOf(s)
  const { seed } = s
  const slot = Math.floor(s.tick / MOOD.ticks)
  const into = (s.tick % MOOD.ticks) / 60
  const trip = s.falls.length
  const gap = nextGap(c, s.x)
  const near = gap ? gap.from - s.x : 99
  const fast = Math.max(1.5, s.speed)
  const free = !s.air && s.on < 0

  // It looks round before it starts, sometimes for longer; and once a climb it stands and looks about.
  if (s.tick < 60 * 1.6 * (hash(seed, 21) - 0.35)) return {}
  if (slot === MOOD.rest + Math.floor(hash(seed, 77) * 5) && into < 4.6 && free && (near > 8 || Math.abs(s.speed) < 0.2)) {
    return { lean: Math.abs(s.lean) > 0.3 ? -Math.sign(s.lean) : 0 }
  }
  const odd = tease(s, slot, into, near)
  if (odd) return odd
  // Before a lip it sometimes thinks better of it, rolls back and comes again.
  if (near > 2.2 && near < 9 && free && into < 1.4 && hash(seed, slot, 23) < MOOD.shy) return { drive: -1, lean: Math.abs(s.lean) > 0.2 ? -Math.sign(s.lean) : 0 }

  // The balance. Lucky, it leans out on purpose and has to save it; now and then it looks away for good. Where the way is wide
  // it wanders from side to side.
  const luck = hash(seed, slot)
  const wary = near < 6 || s.x > 214 || nextCase(s) < 7
  const lucky = luck < MOOD.lucky && !wary
  const end = s.x > 252 && hash(seed, trip, 31) < MOOD.end
  const away = end || (hash(seed, slot, 4) < MOOD.away && !wary && s.x > 34 && into > 0.6)
  const out = hash(seed, slot, 6) < 0.5 ? 1 : -1
  const against = s.gust ? s.gust.side * 0.22 : 0
  const wide = width(c, s.x)
  const line = wide > 2 && near > 7 ? (wide - 1.1) * Math.sin(s.x * 0.21 + seed * 1.7) * (0.3 + 0.7 * hash(seed, 41)) : 0
  const risk = s.lean + against + (lucky ? 0.05 : 0.16) * s.omega + 0.14 * (s.z - line)
  const late = lucky ? 0.6 + 0.24 * hash(seed, slot, 2) : 0.36
  let lean = Math.abs(risk) > late || (s.peril && Math.abs(s.lean) > 0.2) ? -Math.sign(risk) : 0
  if (has(s, 'cannotFall')) lean = flops(s, slot, into)
  else if (away) lean = end ? 1 : out
  else if (lucky && into > 1 && into < 1.8 && !s.peril) lean = out

  // The jumps: at every second lip it waits for the thunk.
  const leap = nextLeap(s)
  let jump = false
  if (leap && !s.jumping) {
    const n = leapsOf(c).indexOf(leap)
    // Where there is a rail the thunk takes it up there, and it never falls short.
    const railed = c.things.some((t) => t.kind === 'rail' && t.x > leap.edge && t.x < leap.edge + 5)
    const rail = railed && hash(seed, trip, 17) < MOOD.rail
    const short = leap.gap && !rail && hash(seed, n, trip, 9) < MOOD.short
    const thunk = rail || (leap.gap && !railed && !short && hash(seed, n, trip, 5) < 0.5)
    const at = short ? leap.to : thunk ? leap.from + 0.2 : leap.gap ? leap.to - 0.1 - 0.35 * hash(seed, n, trip) : jumpAt(leap, s.speed)
    // A slower wheel, or a lower jump, asks for more of it.
    const more = Math.max(1, PACE / s.feel.speed) ** 2 * Math.max(1, 2.2 / s.feel.jump) ** 0.7 - 1
    const need = short ? 0 : rail ? 1 : clamp((thunk ? Math.max(0.35, leap.need - 0.3) : leap.need) + more * 0.6)
    jump = s.x < at && (at - s.x) / fast < Math.max(0.05, need) * s.feel.crouch
  }
  // For the joy of it, when nothing is in the way: down a while before a thunk, and up on it.
  const turn = Math.floor((s.x + T.phase) / TAU + 1)
  const thunkAt = turn * TAU - T.phase
  const joy = 0.4 + 0.6 * hash(seed, turn, 13)
  if (!jump && hash(seed, turn, trip, 11) < MOOD.joy && !s.jumping && near > 9 && s.on < 0 && s.speed > 3 && s.x < 214
    && (!leap || leap.edge - thunkAt > 6 || leap.edge < thunkAt - 3) && nextCase(s) > 14) {
    jump = s.x < thunkAt - 0.25 && (thunkAt - 0.25 - s.x) / fast < joy * s.feel.crouch
  }
  const off = nextCase(s)
  if (!jump && off < 6.4 && !(leap && leap.edge - s.x < 3)) jump = off > (hash(seed, slot, 3) < 0.1 ? 0.9 : 2.35) && off < 4.6
  // Now and then it takes its time.
  const slow = hash(seed, slot, 51) < MOOD.slow && near > 10 && s.x < 210 && !leap?.gap
  return { drive: slow && s.speed > s.feel.speed * (0.5 + 0.3 * hash(seed, slot, 52)) ? 0 : 1, lean, jump }
}

/** cannotFall: nothing can happen to it, so it lets it lie, and now and then has it flop over to the other side. */
const flops = (s: State, slot: number, into: number) => has(s, 'cannotFall') && into < 0.8 && slot % 2 ? -Math.sign(s.lean) : 0

/** With some of the bugs on it does what shows them off. */
function tease(s: State, slot: number, into: number, near: number): Input | null {
  const safe = near > 7 && !s.air
  // It stands, to be bumped into, or to keel over.
  if ((has(s, 'mouseWalks') || has(s, 'tipsAlone')) && safe && slot % 2 && into < 2 && s.odd.faint === null) return { lean: flops(s, slot, into) }
  // It tries to jump, again and again.
  if (has(s, 'jumpGone') && into > 1 && into < 1.6) return { drive: 1, lean: Math.abs(s.lean) > 0.35 ? -Math.sign(s.lean) : 0, jump: true }
  return null
}
