import { atIn, Sink, stamp, turned } from '../../../deadwatch/ending/mesh'
import { tri } from '../../../roll/props/kit'
import { INK, write } from '../../signs'
import { blank } from '../../cast/figures/cone'
import { box, sized } from '../../cast/paint'
import { roll } from '../../ride/dice'
import { say } from '../../ride/moments'
import type { Actor, State, V3, World } from '../../types'
import { STUFF } from '../../types'
import { LAP, highAt, trackAt, trackNear } from './line'
import { LINE } from './gate'

// Number 7 is a cone. DO NOT MOVE, it says on it. Nobody has ever seen it move. Once it has stood behind him it stands behind
// him wherever he stops, on the beach, in the river town, on the Heap.

export interface Seven {
  at: V3
  yaw: number
  /** Knocked over: the tick, 0 for upright; and which way it lies. */
  down: number
  /** How often somebody has moved it. */
  moved?: number
  /** Where it stood when it was. */
  from?: V3
  /** It has stood behind him: from now on it comes along. */
  comes: boolean
  /** Ticks he has stood still, and ticks nobody has seen it. */
  still: number
  hidden: number
}
export const SEVEN = 'rally.seven'

/** Somewhere the eye behind him cannot see: the eye stands 12 m back and looks where he goes. */
export function unseen(s: State, w: World, p: V3): boolean {
  const { at, yaw } = s.ride
  const [fx, fz] = [Math.cos(yaw), -Math.sin(yaw)]
  const eye: V3 = [at[0] - fx * 11.5, at[1] + 4, at[2] - fz * 11.5]
  const [dx, dz] = [p[0] - eye[0], p[2] - eye[2]]
  const far = Math.hypot(dx, dz)
  if (far > 170) return true
  if ((dx * fx + dz * fz) / (far || 1) < Math.cos(1.13)) return true
  return far > 14 && !!w.solid.ray(eye, [p[0], p[1] + 1, p[2]])
}

/** Ground it can stand on there, or null. */
function stands(w: World, x: number, from: number, z: number): V3 | null {
  const g = w.solid.under(x, from, z)
  return !g || g.n[1] < 0.8 || g.y < (w.map.sea ?? -99) + 0.4 ? null : [x, g.y, z]
}

/** Beside the grid, for on its own square whoever came in over the zebra had rolled into it before he could read it. */
const HOME = LINE - 15, first = trackAt(HOME, -6.2)
/** Whoever rolls into it knocks it over, and it slides out of his way: it was a wall that lay down when it had stopped him, and then he rolled through it (2026-12-30). */
function bowled(me: Seven, s: State): void {
  const r = s.ride, [dx, dz] = [me.at[0] - r.at[0], me.at[2] - r.at[2]], [fx, fz] = [Math.cos(r.yaw) * Math.sign(r.v), -Math.sin(r.yaw) * Math.sign(r.v)]
  if (me.down || s.fall || s.held || Math.abs(r.v) < 2.5 || Math.abs(me.at[1] - r.at[1]) > 1.8 || Math.hypot(dx, dz) > 2.1 + Math.abs(r.v) / 40 || dx * fx + dz * fz < 0) return
  // To the side on which it stands, a little on.
  const side = dz * fx - dx * fz > 0 ? 1 : -1
  Object.assign(me, { down: s.tick, from: me.at, at: [me.at[0] + fx * 1.6 - fz * side * 2.3, me.at[1], me.at[2] + fz * 1.6 + fx * side * 2.3], yaw: Math.atan2(-(fx * side), -(fz * side)) })
  r.v -= Math.sign(r.v)
  moved(me, s)
}

/** It has moved. Everybody has seen it: the whole stand draws in its breath, and from now on it says so. */
function moved(me: Seven, s: State): void {
  me.moved = (me.moved ?? 0) + 1
  say(s, 'cone', 2, me.at, 0.8)
  say(s, 'ooh', 2, me.at, 1)
}

export const seven: Actor<Seven> = {
  id: SEVEN, at: first.at, wakes: 1e4, seen: 1e4,
  begin: () => ({ at: [first.at[0], highAt(HOME), first.at[2]], yaw: first.yaw + Math.PI, down: 0, comes: false, still: 0, hidden: 0 }),
  step(me, s, w) {
    const r = s.ride, crash = !!s.fall || !!s.held || !!s.rail
    me.still = Math.abs(r.v) < 0.35 && !r.air && !crash ? me.still + 1 : 0
    me.hidden = unseen(s, w, me.at) && !crash ? me.hidden + 1 : 0
    bowled(me, s)
    if (me.hidden < 20) return
    const far = Math.hypot(me.at[0] - r.at[0], me.at[2] - r.at[2])
    const here = s.place === 'rally'
    const [fx, fz] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
    const go = (p: V3 | null) => {
      if (!p || !unseen(s, w, p)) return
      Object.assign(me, { at: p, yaw: Math.atan2(p[2] - r.at[2], r.at[0] - p[0]), down: 0, hidden: 0 })
    }
    // He stands and waits: it is behind him. Behind the eye too, or one would see it come.
    if (me.still > (me.comes ? 110 : 240) && (here || me.comes)) {
      if (far < 17 && !me.down) return void (me.comes = true)
      const p = stands(w, r.at[0] - fx * 14.5 + fz * 1.5, r.at[1] + 3, r.at[2] - fz * 14.5 - fx * 1.5)
      if (!p) return
      go(p)
      if (!me.comes) say(s, 'seven', 1, p, 1)
      me.comes = true
      return
    }
    // In its own place it stands round the next bend.
    if (here && !me.still && (far > 45 || me.down) && me.hidden > 60) {
      const on = trackNear(r.at[0], r.at[2], r.at[1])
      const way = Math.cos(r.yaw - trackAt(on.s).yaw) < 0 ? -1 : 1
      const t = trackAt(on.s + way * (55 + roll(s) * 45) + LAP, (roll(s) < 0.5 ? -1 : 1) * (4.2 + roll(s) * 2.4))
      go(stands(w, t.at[0], highAt(trackNear(t.at[0], t.at[2], t.at[1]).s) + 1.5, t.at[2]))
    }
  },
  body: (me) => (me.down ? [] : [{ shape: 'post', f: turned([me.at[0], me.at[1] + 1.25, me.at[2]], me.yaw), half: [0.8, 1.25, 0.8], floor: 'rubber', bounce: 0.3 }]),
  hit(me, _i, hard, s) {
    if (hard < 1.2 || me.down) return
    me.down = s.tick
    moved(me, s)
  },
  draw(me, sink, s, shot) {
    const far = Math.hypot(me.at[0] - shot.at[0], me.at[2] - shot.at[2])
    if (far > 200) return
    const part = saying(me.moved ?? 0)
    const t = me.down ? Math.min(1, (s.tick - me.down) / 16) : 0
    const k = 1 - (1 - t) ** 2, o = me.down && me.from ? me.from.map((v, i) => v + (me.at[i] - v) * k) as unknown as V3 : me.at
    const f = turned([o[0], o[1] + 0.8 * t, o[2]], me.yaw, 0, 1.45 * t * t)
    blank(sink, sized(f, K))
    stamp(sink, part, f)
  },
}
const parts: Sink[] = [], SAYS = ['DO NOT MOVE', 'I SAID NOT', 'you again', 'FINE.'] as const
function saying(moved: number): Sink {
  const i = Math.min(moved, SAYS.length - 1)
  if (!parts[i]) paint((parts[i] = new Sink()), SAYS[i]!)
  return parts[i]!
}
/** Twice as large as the others: whoever turns round has to see at once who stands there. */
const K = 1.95
/** What is stuck on it. */
function paint(s: Sink, says: string): void {
  // On a round of white tape, as a racing car has it: half on orange and half on white it was gone at night.
  const on = slant(0.7 * K, 0.33 * K)
  for (let i = 0; i < 20; i++) tri(s, on.o, ...([i, i + 1].map((k) => atIn(on, [Math.cos(k * Math.PI / 10) * 0.64, Math.sin(k * Math.PI / 10) * 0.64, 0])) as [V3, V3]), on.z, [0.98, 0.95, 0.88], STUFF.paper)
  write(s, on, '7', { high: 0.98, seed: 7, colour: INK, fat: 0.72 })
  // The strip of tape round its foot.
  const g = slant(0.3 * K, 0.435 * K)
  box(s, { ...g, o: g.o }, [0.95, 0.17, 0.012], [0.96, 0.89, 0.67], STUFF.paper)
  write(s, { ...g, o: [g.o[0] + 0.02, g.o[1] + 0.005, g.o[2]] }, says, { high: 0.19, seed: 3, colour: INK, fat: 0.66 })
}
/** On the side it shows to him, as steep as the cone is. */
const slant = (y: number, r: number) => ({ o: [r, y, 0] as V3, x: [0, 0, -1] as V3, y: [-0.26, 0.965, 0] as V3, z: [0.965, 0.26, 0] as V3 })
