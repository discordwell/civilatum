import { TUNE, UP } from '../../../roll/music'
import { rise } from '../../land/noise'
import type { Site, State, V3 } from '../../types'
import { say } from '../../ride/moments'
import { roll } from '../../ride/dice'
import { TALL } from '../../cast/figures/flamingo'
import { DOCK, ON, WAY, dockY } from './plan'

// The row: 272 flamingos like dominoes. Every second one is an eighth of the tune, the lowest note the largest bird, so one
// sees the tune before one hears it. What falls is one number: how far the front has come. It waits for him and never for long.

export const MANY = 272
/** Birds that stand where nothing sounds. */
const SMALL = 0.45
const tune: readonly (number | null)[] = [...TUNE, ...TUNE, UP].flat()
/** The note each bird knocks, or null. */
const noteOf = (i: number): number | null => (i % 2 ? null : (tune[i / 2] ?? null))
const sizeOf = (i: number): number => {
  const m = noteOf(i)
  return i === MANY - 1 ? 1.8 : m === null ? SMALL : 1.15 - ((m - 71) / 13) * 0.55
}

/** The second time there is another file, of the large ones only, on the other side of him: which bird of the first each falls with. */
export interface Twin extends Post { with: number }
export function twins(site: Pick<Site, 'land'>, first: readonly Post[]): readonly Twin[] {
  const out: Twin[] = []
  first.forEach((q, i) => {
    if (i % 2 || q.note === null || q.s > ON.foot - 6 || q.s < ON.boards + 9) return
    const p = WAY.at(q.s)
    const off = -2.3 - 0.5 * rise(ON.sand - 2, ON.sand + 8, q.s)
    const [x, z] = [p.x + Math.sin(p.yaw) * off, p.z + Math.cos(p.yaw) * off]
    out.push({ ...q, at: [x, Math.max(-0.25, site.land(x, z)), z], yaw: p.yaw, size: q.size * 0.95, with: i })
  })
  return out
}

export interface Post { at: V3; yaw: number; size: number; note: number | null; /** How far along his way it stands. */ s: number }

/** Where each one stands: at first in the middle of the boards, then along their right, on the land side of the water, on the pier's rail. */
export function posts(site: Pick<Site, 'land'>): readonly Post[] {
  const from = ON.boards + 2.4, end = WAY.long + 1.5
  const beside = (s: number): number =>
    2.2 * rise(from + 1, from + 9, s) + 0.75 * rise(ON.sand - 2, ON.sand + 8, s) * (1 - rise(ON.foot - 14, ON.foot - 2, s)) - 0.2 * rise(ON.foot - 6, ON.foot + 1, s)
      // Round the platform by its edge: the middle belongs to somebody larger.
      + 2 * rise(ON.platform - 0.5, ON.platform + 3.5, s) - 4 * rise(WAY.long - 3.6, WAY.long + 1.2, s)
  // First a fine line, then marks on it at even steps.
  const line: { x: number; z: number; s: number; far: number }[] = []
  for (let s = from; s <= end; s += 0.1) {
    const p = WAY.at(Math.min(s, WAY.long))
    const off = beside(s), over = Math.max(0, s - WAY.long)
    const [x, z] = [p.x + Math.sin(p.yaw) * off, p.z + Math.cos(p.yaw) * off - over]
    const last = line.at(-1)
    line.push({ x, z, s, far: last ? last.far + Math.hypot(x - last.x, z - last.z) : 0 })
  }
  const long = line.at(-1)!.far
  const out: { x: number; z: number; s: number }[] = []
  for (let i = 0, k = 0; i < MANY; i++) {
    const want = (i / (MANY - 1)) * long
    while (k < line.length - 2 && line[k + 1]!.far < want) k++
    out.push(line[k]!)
  }
  return out.map(({ x, z, s }, i): Post => {
    const [a, b] = [out[Math.max(0, i - 1)]!, out[Math.min(MANY - 1, i + 1)]!]
    const dock = dockY(z)
    const onRail = dock !== null && s < ON.platform + 1.5 && z < DOCK.rails
    const size = sizeOf(i) * (onRail ? 0.72 : 1)
    const y = dock === null || s < ON.foot - 1 ? site.land(x, z) + (Math.abs(WAY.near(x, z).off) < 1.6 && s < ON.sand ? 0.1 : 0) : dock + (onRail ? DOCK.rail + 0.06 : 0)
    return { at: [x, y, z], yaw: Math.atan2(a.z - b.z, b.x - a.x), size: Math.max(0.4, size), note: noteOf(i), s }
  })
}

/** Some of them are down, from bird `from` on, and the last of these is falling. */
interface Run { from: number; at: number; live: boolean; /** When the latest began to fall, the last one last. */ began: number[] }
export interface Row {
  /** The how many-eth row it is, and which kind: 1 the plain one, 2 with a second file, 3 they ran out of flamingos, 4 too hard. */
  time: number
  kind: number
  /** The third kind: the tick at which the fall came to the ox, and at which he sneezed. */
  waits: number
  sneeze: number
  runs: Run[]
  /** The tick at which the last one knocked; and at which they began to stand up again. 0: not yet. */
  tock: number
  up: number
}
export const newRow = (): Row => ({ time: 1, kind: 1, waits: 0, sneeze: 0, runs: [], tock: 0, up: 0 })

/** The place in the row where he stands: at the foot of the pier. */
export const OX = 194
const PACE = { front: 7.2, pull: 0.25, lead: 8, slow: 3.5, fast: 7.8, alone: 30, /** Up the pier it runs away from him, to be there first. */ rush: 34, rushed: 17 }
/** Degrees it comes to lie at, and how long it takes to get there: seconds for one of a metre. */
const FLAT = (67 * Math.PI) / 180
/** Its head comes up again when it lies there: they look where they looked before. */
const HEAD = (50 * Math.PI) / 180
const FALLS = 0.3
/** So many are remembered one by one. */
const FRESH = 20
const RISES = 4

/** How much further along his way one stands than the last, taken over all of them. */
const stepOf = (p: readonly Post[]): number => (p[MANY - 1]!.s - p[0]!.s) / (MANY - 1)
/** The first that stands and that he touches, or none. Asked of each by its own place: in a bend it is far from where one would count it to be. */
function touched(r: Row, p: readonly Post[], second: readonly Twin[], s: State, [x, y, z]: V3): number {
  // Those on the rail of the pier fall as soon as somebody rolls by: the planks shake.
  const near = ({ at, size }: Post): number => (at[1] > DOCK.y && Math.abs(s.ride.v) > 2 ? 2.4 : 0.85 + size * 0.25)
  const hits = (q: Post): boolean => Math.hypot(q.at[0] - x, q.at[2] - z) < near(q) && y < q.at[1] + q.size * TALL && y > q.at[1] - 2.2
  const i = p.findIndex((q, k) => hits(q) && !down(r, k))
  const j = r.kind === 2 ? second.find((q) => hits(q) && !down(r, q.with))?.with ?? -1 : -1
  return i < 0 ? j : j < 0 ? i : Math.min(i, j)
}

export function stepRow(r: Row, p: readonly Post[], second: readonly Twin[], s: State): void {
  const [x, y, z] = s.fall ? s.fall.thing.at : s.ride.at
  const here = WAY.near(x, z)
  const gone = Math.hypot(x - (-28), z - (-262)) - 70
  if (r.up) return stand(r, p, s)
  const last = r.runs.at(-1)
  if (last && !last.live && last.at >= MANY - 1 && r.tock && (gone > 60 || (Math.abs(here.off) > 12 && s.tick - r.tock > 40 * 60))) {
    r.up = s.tick
    return
  }
  const gap = stepOf(p)
  const first = touched(r, p, second, s, [x, y, z])
  if (first >= 0) {
    r.runs.push({ from: first, at: first - 1, live: true, began: [] })
    r.runs.sort((a, b) => a.from - b.from)
  }
  for (const [n, run] of r.runs.entries()) {
    if (!run.live) continue
    const front = p[Math.max(0, Math.floor(run.at))]!.s
    const rush = rise(ON.foot - 12, ON.foot + 10, front)
    const pace = Math.abs(here.off) > PACE.alone ? PACE.front + 3 * rush
      : Math.max(PACE.slow, Math.min(PACE.fast + (PACE.rushed - PACE.fast) * rush, PACE.front + PACE.pull * (here.s + PACE.lead + PACE.rush * rush - front)))
    const before = Math.floor(run.at)
    run.at = Math.min(MANY - 1, run.began.length ? run.at + pace / gap / 60 : run.from)
    if (r.kind === 3 && !(r.sneeze && s.tick - r.sneeze > 50) && before < OX + 3 && run.at >= OX - 3) {
      // It comes to the ox, and there it stays until he sneezes.
      run.at = OX - 3
      if (!r.waits) say(s, 'moo', 3, p[OX]!.at)
      r.waits ||= s.tick
      if (!r.sneeze && Math.hypot(p[OX]!.at[0] - x, p[OX]!.at[2] - z) < 3) sneeze(r, s, p)
    }
    let next = r.runs[n + 1]
    for (let k = before + 1; k <= Math.floor(run.at); k++) {
      if (next && k >= next.from) {
        r.runs.splice(n + 1, 1)
        if (next.began.length) {
          // It meets those that lie already.
          Object.assign(run, { live: next.live, at: next.at, began: next.began })
          break
        }
        // He has only just touched the one before its front: that one falls with it.
        next = r.runs[n + 1]
      }
      run.began.push(s.tick)
      if (run.began.length > FRESH) run.began.shift()
      const { at, size, note } = p[k]!
      say(s, 'plastic', 1, [at[0], at[1] + size, at[2]], size, note === null ? undefined : String(note))
      if (k < MANY - 1) continue
      run.live = false
    }
    if (n >= r.runs.length - 1) break
  }
  const end = r.runs.at(-1)
  if (end && !r.tock && end.at >= MANY - 1 && s.tick - end.began.at(-1)! === Math.round(fallsIn(p[MANY - 1]!.size) * 60)) {
    r.tock = s.tick
    say(s, 'tock', 4, p[MANY - 1]!.at)
  }
}

/** Pop, pop, pop, from the first to the last: the next row. */
function stand(r: Row, p: readonly Post[], s: State): void {
  const [was, now] = [s.tick - 1, s.tick].map((t) => Math.floor(((t - r.up) / (RISES * 60)) * MANY))
  for (let k = was! + 1; k <= now! && k < MANY; k += 3) say(s, 'pop', 1, p[k]!.at, p[k]!.size)
  if (now! < MANY + 12) return
  const time = r.time + 1
  Object.assign(r, { runs: [], tock: 0, up: 0, waits: 0, sneeze: 0, time, kind: time <= 4 ? time : 2 + Math.floor(roll(s) * 3) })
}
export function sneeze(r: Row, s: State, p: readonly Post[]): void {
  if (!r.waits || r.sneeze) return
  r.sneeze = s.tick
  say(s, 'sneeze', 4, p[OX]!.at)
}

export const down = (r: Row, i: number): boolean => r.runs.some((run) => i >= run.from && i <= run.at)
const fallsIn = (size: number): number => FALLS * Math.sqrt(size * TALL)

/** How far over bird `i` is, in radians, how far its head has come up again, and how much of its height it has got back (1, but while it stands up). */
export function poseOf(r: Row, i: number, size: number, tick: number): { tip: number; nod: number; tall: number } {
  if (r.up) {
    const t = (tick - r.up) / 60 - (i / MANY) * RISES
    if (t >= 0) return { tip: 0, nod: 0, tall: t > 0.4 ? 1 : 1 - Math.cos(t * 22) * Math.exp(-t * 9) }
  }
  const run = r.runs.find((q) => i >= q.from && i <= q.at)
  if (!run) return { tip: 0, nod: 0, tall: 1 }
  const began = run.began[run.began.length - 1 - (Math.floor(run.at) - i)]
  if (began === undefined) return { tip: FLAT, nod: HEAD, tall: 1 }
  const u = (tick - began) / 60 / fallsIn(size)
  // It throws its head back as it goes over.
  if (u < 1) return { tip: FLAT * u * u * (0.35 + 0.65 * u), nod: 0.35 * Math.sin(u * Math.PI), tall: 1 }
  const t = u - 1
  // It bounces twice, less each time, and the head goes down on the sand and up again.
  return { tip: FLAT - Math.abs(Math.sin(t * 4.2)) * 0.2 * Math.exp(-t * 2.6), nod: HEAD * (1 - Math.cos(t * 7) * Math.exp(-t * 1.9)), tall: 1 }
}
