import { stamp, turned, Sink as Part, type Frame } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { JETTY, plank, plankAt, PLANKS } from '../../places/rally/jetty'
import { POND } from '../../places/rally/land'
import { trackAt } from '../../places/rally/line'
import { board } from '../../signs'
import { say } from '../../ride/moments'
import type { Actor, Body, Car, Site, State, V3, World } from '../../types'
import { RACE_CONE } from './cones'
import { SHORT } from './cups'
import { fieldOf } from './field'
import type { Rally } from './state'

// The short cut across the pond. It is closed: seven cones and a sign. Whoever goes through them has opened it, for the ducks
// too, from their next lap on. Every vehicle that crosses costs it a plank in the middle, and one has to hop.

const MID = Math.floor(PLANKS / 2)
const HALF = 2
/** So many planks can be missing, at most. */
const MOST = 8
/** The first metres of it before the planks, where the cones stand. */
const ROW = 3.4

export interface Planks {
  /** How many are missing, and the tick at which each of them fell. */
  fell: number[]
  open: boolean
  /** Who is on it, and what he has cost already. */
  on: Record<string, boolean>
}
export const JETTY_ID = 'race.jetty'
export const jettyOf = (s: State): Planks | undefined => s.cast[JETTY_ID] as Planks | undefined

/** From the middle outwards. */
const nth = (k: number) => MID + (k % 2 ? 1 : -1) * Math.ceil(k / 2)
const missing = (n: number): [from: number, to: number] => (n ? [Math.min(...Array.from({ length: n }, (_, k) => nth(k))), Math.max(...Array.from({ length: n }, (_, k) => nth(k)))] : [MID, MID - 1])

const [FX, FZ] = [Math.cos(JETTY.yaw), -Math.sin(JETTY.yaw)]
/** How far along it a point is, and how far to the right of its middle; in metres from where the planks begin. */
export const onJetty = (at: V3): { along: number; off: number } => {
  const dx = at[0] - JETTY.from[0], dz = at[2] - JETTY.from[2]
  return { along: dx * FX + dz * FZ, off: -dx * FZ + dz * FX }
}
/** He is on it, or in the water where it is broken. */
export const byJetty = (at: V3, wide = HALF + 1.4): number | null => {
  const { along, off } = onJetty(at)
  return along > -3 && along < JETTY.long + 3 && Math.abs(off) < wide ? along : null
}
/** The hole: how far along it begins, and how wide it is; null as long as it is whole. */
export function holeOf(s: State): { at: number; wide: number } | null {
  const n = jettyOf(s)?.fell.length ?? 0, [a, b] = missing(n)
  return n ? { at: a * JETTY.step, wide: (b - a + 1) * JETTY.step } : null
}
/** Over the hole, for whoever has no Space bar: as high as it takes. */
export function hopHole(c: Car, s: State): void {
  const along = byJetty(c.at), hole = holeOf(s)
  if (along === null || !hole || c.air || c.v < 5 || along < hole.at - 3.4 || along > hole.at - 0.8) return
  c.vy = Math.max(3.4, (16 * (hole.wide + 3.6)) / c.v / 2)
  c.air = 1
}
const DROP = Math.atan2(JETTY.to[1] - JETTY.from[1], JETTY.long)

/** The cones before it, by their numbers in the world. */
const rows = new WeakMap<World, number[]>()
export function setJetty(site: Site, cup: number): void {
  if (cup === 2) {
    // In the rain it is the road, and the cones stand on the other one.
    for (let i = 0; i < 9; i++) {
      const [x, , z] = trackAt(SHORT.from + 26 + (i % 2), (i - 4) * 1.45).at
      site.loose(RACE_CONE, x, z, { yaw: site.dice() * 6 })
    }
    const at = trackAt(SHORT.from + 28)
    return site.loose(board('CLOSED', 'card', { high: 0.62 }).loose, at.at[0], at.at[2], { yaw: at.yaw + Math.PI })
  }
  for (let i = 0; i < 7; i++) {
    const side = (i - 3) * 1.15, [x, z] = [JETTY.from[0] - FX * ROW - FZ * side, JETTY.from[2] - FZ * ROW + FX * side]
    site.loose(CLOSER, x, z, { yaw: site.dice() * 6 })
  }
  site.loose(board('CLOSED', 'card', { high: 0.62 }).loose, JETTY.from[0] - FX * (ROW + 1.4), JETTY.from[2] - FZ * (ROW + 1.4), { yaw: JETTY.yaw + Math.PI })
}
const CLOSER = { ...RACE_CONE, id: 'race.closer' }
const closers = (w: World): number[] => {
  let r = rows.get(w)
  if (!r) rows.set(w, (r = w.loose.flatMap((l, i) => (l.kind === CLOSER ? [i] : []))))
  return r
}

const made = new Map<number, Part>()
export const jetty = (cup: number): Actor<Planks> => ({
  id: JETTY_ID, at: [275, 5, 135], wakes: 1e4, seen: 190,
  begin: () => ({ fell: cup === 2 ? [0, 0, 0, 0] : [], open: cup === 2, on: {} }),
  step(me, s, w) {
    const r = s.game as Rally | null
    if (!r?.go) return
    if (!me.open) {
      const row = closers(w), over = s.loose.filter((l) => row.includes(l.i)).length
      if (over >= 2) {
        me.open = true
        say(s, 'opened', 3, JETTY.from)
      }
    }
    const all: [string, Car][] = fieldOf(s).ducks.map((d) => [d.who, d.car])
    if (s.ride.kind === 'car') all.push(['him', s.ride])
    for (const [who, c] of all) {
      const { along, off } = onJetty(c.at)
      const on = along > 1 && along < JETTY.long && Math.abs(off) < HALF + 1 && c.at[1] > POND.y + 0.2
      // It goes as he leaves it: whoever comes next has the hole.
      if (me.on[who] && !on && along >= JETTY.long && me.fell.length < MOST) {
        me.fell.push(s.tick)
        say(s, 'plank', 2, plankAt(nth(me.fell.length - 1)))
      }
      me.on[who] = on
    }
  },
  body(me) {
    const [a, b] = missing(me.fell.length)
    const part = (from: number, to: number): Body => {
      const mid = plankAt((from + to) / 2), half = ((to - from + 1) * JETTY.step) / 2
      const f = turned([mid[0], mid[1] - 0.09, mid[2]], JETTY.yaw, 0, DROP)
      return { shape: 'box', f, half: [half, 0.09, HALF], floor: 'wood' }
    }
    return a > b ? [part(0, PLANKS - 1)] : [part(0, a - 1), part(b + 1, PLANKS - 1)]
  },
  draw(me, sink, s, shot) {
    const gone = new Map(me.fell.map((tick, k) => [nth(k), tick]))
    for (let i = 0; i < PLANKS; i++) {
      let part = made.get(i % 3)
      if (!part) plank(HALF, i).draw((made.set(i % 3, (part = new Part())), part))
      const at = plankAt(i), fell = gone.get(i)
      if (Math.hypot(at[0] - shot.at[0], at[2] - shot.at[2]) > 130) continue
      stamp(sink, part, fell === undefined ? turned(at, JETTY.yaw, 0, DROP) : afloat(at, i, (s.tick - fell) / 60))
    }
  },
})
/** A plank that has fallen: down, and then it floats about. */
function afloat(at: V3, i: number, t: number): Frame {
  const down = Math.max(POND.y + 0.05, at[1] - 8 * t * t), wet = down <= POND.y + 0.06
  const drift = wet ? Math.min(3, t * 0.5) : 0, a = i * 2.3
  return turned([at[0] + Math.cos(a) * drift, down + (wet ? Math.sin(t * 2 + i) * 0.06 : 0), at[2] + Math.sin(a) * drift], JETTY.yaw + a * clamp(t / 3) * 0.4, wet ? Math.sin(t * 1.7 + i) * 0.08 : t * 2, 0)
}
