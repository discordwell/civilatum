import { add, atIn, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, line, oak, red } from '../../../roll/props/kit'
import { hatAt } from '../../ride/hats'
import { unseen } from '../../places/rally/seven'
import { STUFF, type Actor, type Site, type State, type World } from '../../types'
import type { LiftMe } from '../lift'
import { onTheWay } from '../route'
import { feastOf } from '../feasts'
import { outNow } from './out'
import { clamp, wrap } from './sums'

// The pigeon who did not dare to come down from its wire walks now, everywhere, slowly and very sure. It walks ahead of him to the nearest hat he has not found; when he does not follow it stands
// still and looks round. What it leaves in the dust are arrows.

const WALKS = 2.3 / 60
/** Metres: so near he follows; from farther than this it waits; and from so far it is somewhere else, for it was there first. */
const NEAR = 11.5, WAITS = 15, LOST = 64
/** So far before a hat one meets it, and so far from it it stops. */
const MEETS = 24, SHOWS = 3.6
/** What it does not go up or down. */
const STEP = 0.55, DROP = 1.6

export interface Guide { hat: string; /** Since when it has not got on. */ stands: number; feet: [x: number, y: number, z: number, yaw: number][]; gone: number }
const own = (me: LiftMe): Guide => { const o = (me.own ??= {}) as Guide; o.hat ??= ''; o.stands ??= 0; o.feet ??= []; o.gone ??= 0; return o }
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** The nearest one he has not got, that lies where somebody can walk to it or look up at it from below. */
function nearest(s: State, w: World): { hat: string; at: V3 } | null {
  let [best, d]: [{ hat: string; at: V3 } | null, number] = [null, Infinity]
  for (const h of w.hats) {
    if (h.given || s.found.includes(h.hat)) continue
    const at = hatAt(w, s, h)
    if (!at || at[1] < 0.5 || at[1] > 300) continue
    const ground = w.solid.under(at[0], at[1] + 0.5, at[2])?.y
    if (ground === undefined || at[1] - ground > 14 || ground < 0.3) continue
    const far = flat(at, s.ride.at) + Math.abs(at[1] - s.ride.at[1]) * 2
    if (far < d) [best, d] = [{ hat: h.hat, at }, far]
  }
  return best
}

export function leads(me: LiftMe, s: State, w: World): boolean {
  const o = own(me), him = s.ride.at
  // The ground. It has waited for that for so long.
  if (feastOf(me, s) !== null) {
    me.v = [0, 0, 0]
    return true
  }
  if (s.fall || s.held || outNow(s, 'pigeon')) return !!o.hat
  if (s.tick % 30 === 0) {
    const to = nearest(s, w), far = flat(me.at, him)
    if (!to) return !!o.hat
    if (to.hat !== o.hat || far > LOST) {
      // Where he will come by: on the way to it, before he sees it.
      const p = meets(w, him, to.at)
      if (p && (far > LOST || unseen(s, w, me.at)) && (flat(p, him) > 40 || unseen(s, w, p))) Object.assign(o, { hat: to.hat, stands: 0, feet: [], gone: 0 }) && Object.assign(me, { at: p, yaw: Math.atan2(p[2] - him[2], him[0] - p[0]), v: [0, 0, 0] })
    }
  }
  if (!o.hat) return false
  const spot = w.hats.find((h) => h.hat === o.hat), hat = spot && hatAt(w, s, spot), d = flat(me.at, him)
  const look = (p: V3, k: number): void => { me.yaw = wrap(me.yaw + wrap(Math.atan2(me.at[2] - p[2], p[0] - me.at[0]) - me.yaw) * k) }
  me.v = [0, 0, 0]
  if (!hat || s.found.includes(o.hat)) return (look(him, 0.06), true)
  if (flat(me.at, hat) < SHOWS || o.stands < -1) {
    // Here. It looks up at it, and at him, and up at it.
    look(s.tick % 200 < 120 ? hat : him, 0.1)
    return true
  }
  if (d > (o.stands ? NEAR : WAITS)) {
    o.stands = o.stands || s.tick
    // It stands, and after a while it looks round where he is.
    if (s.tick - o.stands > 40) look(him, 0.09)
    return true
  }
  o.stands = 0
  const p = onTheWay(w, me.at, hat, 5), l = flat(p, me.at) || 1, [x, z] = [me.at[0] + ((p[0] - me.at[0]) / l) * WALKS, me.at[2] + ((p[2] - me.at[2]) / l) * WALKS]
  const y = w.solid.under(x, me.at[1] + STEP, z)?.y
  // Up there it does not go: it has had enough of that.
  if (y === undefined || me.at[1] - y > DROP || y < 0.15) {
    o.stands = -9
    return true
  }
  look([x + (x - me.at[0]) * 40, 0, z + (z - me.at[2]) * 40], 0.12)
  me.v = [(x - me.at[0]) * 60, 0, (z - me.at[2]) * 60]
  me.at = [x, me.at[1] + clamp(y - me.at[1], -0.12, 0.12), z]
  o.gone += WALKS
  if (o.gone > 1.15) {
    o.gone = 0
    o.feet = [...o.feet, [x, y, z, me.yaw].map((v) => Math.round(v * 100) / 100) as Guide['feet'][number]].slice(-26)
  }
  return true
}
/** The point of the way from him to it at which it waits for him. */
function meets(w: World, him: V3, hat: V3): V3 | null {
  let p = him, gone = 0
  for (let i = 0; i < 16 && flat(p, hat) > MEETS && gone < 74; i++) {
    const q = onTheWay(w, p, hat, 9), l = flat(q, p)
    if (l < 0.5) break
    const k = Math.min(1, 9 / l)
    gone += l * k
    p = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]
  }
  const y = w.solid.under(p[0], p[1] + 2, p[2])?.y
  return y === undefined || y < 0.3 || flat(p, him) < 9 ? null : [p[0], y, p[2]]
}

/** On its back a stick with a pennant, as whoever goes ahead of others has one: seen from behind, and over the grass. */
export function flag(s: Sink, f: Frame, now: number, walks: boolean): void {
  const g = at(f, [-0.25, 0.95, 0], 0, walks ? 0.07 * Math.sin(now * 12) : 0.02 * Math.sin(now * 1.7), 0.08), top = 2.15, blows = 0.1 * Math.sin(now * 7)
  line(s, g, [0, -0.2, 0], [0, top + 0.08, 0], 0.035, oak, 5)
  for (const side of [1, -1]) {
    s.room(3)
    const p = [[0, top, 0], [blows, top - 0.31, 1.02], [0, top - 0.62, 0]].map((q) => atIn(g, q as unknown as V3))
    for (const q of side > 0 ? p : p.reverse()) s.corner(q[0], q[1], q[2], g.x[0] * side, g.x[1] * side, g.x[2] * side, red, STUFF.cloth)
  }
}
/** What it leaves behind it. */
export function prints(site: Site): void {
  site.actor({
    id: 'home.prints', at: [0, 0, 0], wakes: 1, seen: 1e5, begin: () => 0, step() {},
    draw(_me, sink, s, shot) {
      const me = s.cast.pigeon as LiftMe | undefined
      if (me?.does !== 'there' || outNow(s, 'pigeon')) return
      const feet = (me.own as Partial<Guide> | undefined)?.feet
      if (!feet?.length || Math.hypot(feet[0]![0] - shot.at[0], feet[0]![2] - shot.at[2]) > 90) return
      feet.forEach(([x, y, z, yaw], i) => foot(sink, [x + Math.sin(yaw) * (i % 2 ? 0.24 : -0.24), y + 0.035, z + Math.cos(yaw) * (i % 2 ? 0.24 : -0.24)], yaw, Math.min(1, (i + 1) / 6)))
    },
  } satisfies Actor<number>)
}
function foot(s: Sink, o: V3, yaw: number, k: number): void {
  const f = turned(o, yaw), c = [0.97, 0.94, 0.86] as const
  const bar = (a: V3, b: V3, w: number): void => {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(dx, dz) || 1, n: V3 = [(-dz / l) * w, 0, (dx / l) * w]
    const q = (p: V3, side: number): V3 => add(add(add(f.o, f.x, (p[0] + n[0] * side) * k), f.z, (p[2] + n[2] * side) * k), f.y, 0)
    s.quad(q(a, 1), q(b, 1), q(b, -1), q(a, -1), [0, 1, 0], c, STUFF.flat)
  }
  bar([-0.42, 0, 0], [0.42, 0, 0], 0.06)
  for (const side of [-1, 1]) bar([0.02, 0, side * 0.34], [0.44, 0, 0], 0.06)
}
