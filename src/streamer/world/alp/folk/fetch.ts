import { add, clamp, len, smooth, sub, type Sink } from '../../../deadwatch/ending/mesh'
import { liftsOf, meOf } from '../../isle/lift'
import { netOf } from '../../isle/route'
import { topOf } from '../../isle/tower'
import { say } from '../../ride/moments'
import { newWheel } from '../../ride/state'
import type { Eye, Site, State, V3, World } from '../../types'
import { edge } from '../height'
import { BEAK, jackdaw, standing } from './jackdaw'

// The jackdaw stands at the edge and sees to it that nobody is lost. Whoever has gone over it and is gone in the clouds hangs from her bill a moment later: she brings him back to a path, sets him down, looks at him
// as one looks at children, says one word, and flies back to where she was.

const DAW = 'jackdaw'
/** Below this he is in the clouds; so long nothing happens at all, and that is the joke; she comes up through them; she carries him so fast, and so long at least and at most. */
const T = { clouds: -7, gone: 0.75, up: 1.15, fast: 34, least: 1.5, most: 3.4, down: 0.45, looks: 3.1, home: 30 } as const
/** Where she stands when nobody needs her: at the end of the path to the edge. */
const POST: V3 = [9, 0, 209]
type Does = 'stands' | 'gone' | 'brings' | 'looks' | 'leaves'
export interface DawMe { does: Does; since: number; at: V3; yaw: number; /** Where she takes him, and which way he looks there. */ to: V3; way: number; /** Where this began, and how many seconds it takes. */ from: V3; long: number; /** How often she has had to. */ times: number }

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const mix = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const him = (s: State): V3 => s.fall?.him.at ?? s.ride.at
/** So near to where he fell a place may say itself where he tries again: with a spot called `again`. */
const AGAIN = 90
/** So far from where he comes down, and so far to his right of the way he looks, she stands afterwards. */
const BESIDE = { far: 7.6, right: 0.3 } as const
const beside = (w: World, at: V3, way: number): V3 => { const a = way - BESIDE.right, x = at[0] + Math.cos(a) * BESIDE.far, z = at[2] - Math.sin(a) * BESIDE.far; return [x, w.solid.under(x, at[1] + 3, z)?.y ?? at[1], z] }
/** Room for both of them, and for whoever looks at them from behind him: nothing built stands round him, and she is on the ground and in sight. */
function roomy(w: World, at: V3, way: number): boolean {
  const o: V3 = [at[0], at[1] + 1.6, at[2]], her = beside(w, at, way)
  if (Math.abs(her[1] - at[1]) > 1.6 || edge(her[0], her[2]) < 6 || w.solid.ray(o, [her[0], her[1] + 2.4, her[2]])) return false
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = Math.cos(a) < -0.2 ? 11 : 5, x = Math.cos(way + a) * r, z = -Math.sin(way + a) * r; if (w.solid.ray(o, [o[0] + x, o[1] + 1.2, o[2] + z])) return false }
  return true
}
/** The nearest piece of path with room on it that is well away from the edge, and the way it goes there: away from the edge. */
function path(w: World, from: V3): { at: V3; yaw: number } {
  const [again] = Object.entries(w.spots).filter(([n, { at }]) => n.endsWith('.again') && flat(at, from) < AGAIN).map(([, o]) => o).sort((a, b) => flat(a.at, from) - flat(b.at, from))
  if (again) return again
  const net = netOf(w), all: { i: number; d: number }[] = []
  for (let i = 0; i < net.n; i++) if (edge(net.x[i]!, net.z[i]!) > 16 && net.from[i + 1]! > net.from[i]!) all.push({ i, d: Math.hypot(net.x[i]! - from[0], net.z[i]! - from[2]) })
  let first: { at: V3; yaw: number } | null = null
  for (const { i } of all.sort((a, b) => a.d - b.d).slice(0, 90)) {
    const at: V3 = [net.x[i]!, net.y[i]!, net.z[i]!]
    let [yaw, most] = [0, -Infinity]
    for (let k = net.from[i]!; k < net.from[i + 1]!; k++) {
      const j = net.to[k]!, far = edge(net.x[j]!, net.z[j]!)
      if (far > most) [yaw, most] = [Math.atan2(at[2] - net.z[j]!, net.x[j]! - at[0]), far]
    }
    const one = { at: [at[0], w.solid.under(at[0], at[1] + 2, at[2])?.y ?? at[1], at[2]] as V3, yaw }
    if (roomy(w, one.at, yaw)) return one
    first ??= one
  }
  return first ?? { at: w.spots.start!.at, yaw: w.spots.start!.yaw }
}
/** Where she is when he hangs from her: her bill holds whatever is on top. */
const over = (s: State, yaw: number): V3 => {
  const top = topOf(s).o, c = Math.cos(yaw), z = Math.sin(yaw)
  return [top[0] - BEAK[0] * c, top[1] - BEAK[1] + 0.1, top[2] + BEAK[0] * z]
}
const go = (me: DawMe, s: State, does: Does): void => { me.does = does; me.since = s.tick; me.from = me.at }

function step(me: DawMe, s: State, w: World): void {
  const t = (s.tick - me.since) / 60, r = s.ride
  switch (me.does) {
    case 'stands': case 'looks': case 'leaves': {
      const p = him(s)
      // Down in the clouds, and not to be seen any more: over the edge, or in a gap that goes into it. Nothing on the alp lies so low.
      if (p[1] < T.clouds && r.kind === 'wheel' && !s.held && !s.rail) {
        s.held = DAW
        const to = path(w, p)
        Object.assign(me, { to: to.at, way: to.yaw, times: me.times + 1, long: T.up + clamp(flat(to.at, p) / T.fast + (to.at[1] - T.clouds) / 60, T.least, T.most) })
        s.fall = null
        s.act = { kind: 'hang', tick: s.tick }
        s.ride = { ...newWheel({ at: [p[0], T.clouds - 14, p[2]], yaw: Math.atan2(p[2] - to.at[2], to.at[0] - p[0]) }), radius: r.radius }
        return go(me, s, 'gone')
      }
      if (me.does === 'looks' && t > T.looks) return go(me, s, 'leaves')
      if (me.does === 'leaves') {
        const far = len(sub(POST, me.from)), u = clamp(t / clamp(far / T.home, 1.2, 9)), k = smooth(u), to: V3 = [POST[0], w.solid.under(POST[0], 60, POST[2])?.y ?? 20, POST[2]], q = mix(me.from, to, k)
        me.at = [q[0], q[1] + Math.min(14, 3 + far * 0.12) * Math.sin(Math.PI * u), q[2]]
        if (u < 0.96) me.yaw += turn(Math.atan2(me.from[2] - to[2], to[0] - me.from[0]) - me.yaw) * 0.1
        if (u >= 1) go(me, s, 'stands')
        return
      }
      if (me.does !== 'stands') return
      me.at = [POST[0], w.solid.under(POST[0], 60, POST[2])?.y ?? 20, POST[2]]
      // She turns so that one of her eyes is on him; the other one is on the clouds.
      if (flat(p, me.at) < 40) me.yaw += turn(Math.atan2(me.at[2] - p[2], p[0] - me.at[0]) - 1.15 - me.yaw) * 0.03
      return
    }
    case 'gone': {
      if (t < T.gone) return
      say(s, 'jackdaw-wings', 2, him(s), 1, DAW)
      go(me, s, 'brings')
      me.from = r.at
      return
    }
    case 'brings': {
      if (s.held !== DAW || r.kind !== 'wheel') return go(me, s, 'leaves')
      // Up through the clouds first, then high over the edge, and down to the path: the last of it slowly.
      const u = clamp(t / me.long), up = smooth(t / T.up), k = smooth(clamp((t - 0.35) / (me.long - 0.35 - T.down))), sinks = smooth((t - me.long + T.down + 0.5) / (T.down + 0.5))
      const high = Math.max(me.to[1] + 7, 6), y = me.from[1] + (high - me.from[1]) * up
      r.at = [me.from[0] + (me.to[0] - me.from[0]) * k, y + (me.to[1] - y) * sinks, me.from[2] + (me.to[2] - me.from[2]) * k]
      // He swings under her as she goes.
      r.lean = 0.3 * Math.sin(t * 5.2) * (1 - 0.7 * u)
      if (u > 0.6) r.yaw += turn(me.way - r.yaw) * 0.08
      me.yaw = r.yaw
      me.at = over(s, me.yaw)
      if (u < 1) return
      s.held = null
      if (s.act?.kind === 'hang') s.act = null
      s.ride = { ...newWheel({ at: me.to, yaw: me.way }), radius: r.radius, body: r.body, turn: r.turn, help: 60 }
      s.safe = { at: me.to, yaw: me.way }
      // Whoever sat on him and went down with him is there too.
      liftsOf(w).forEach(({ id }, i) => { const o = meOf(s, id); if (o && o.at[1] > -900 && (o.at[1] < 2 || edge(o.at[0], o.at[2]) < 0) && o.does !== 'rides') Object.assign(o, { at: add(me.to, [Math.cos(i * 2.4 + me.way) * 2.6, 0.1, Math.sin(i * 2.4) * 2.6]), v: [0, 0, 0], does: 'sits', since: s.tick }) })
      say(s, 'jackdaw-sets-down', 2, me.to, 1, DAW)
      // She comes down before him on the path, a little to his right: whoever plays sees both of them there, and nothing grows on it that would hide her.
      const o = beside(w, me.to, me.way)
      go(me, s, 'looks')
      me.to = o
      me.way = Math.atan2(o[2] - r.at[2], r.at[0] - o[0])
      return
    }
  }
}
/** When she says it, in seconds, and how she holds her head: with one eye, with the other, and then she has seen enough. */
const WORD = 1.35
function draw(me: DawMe, sink: Sink, s: State): void {
  const t = (s.tick - me.since) / 60, now = s.tick / 60, stroke = now * 2.3
  if (me.does === 'gone') return
  const base = { me, now, gape: 0, shut: blinks(now), step: undefined }
  if (me.does === 'brings') {
    return jackdaw(sink, { ...base, frame: standing(me.at, me.yaw), flies: 1, flap: stroke * 1.25, works: 1, look: [0, 0, 0], reach: 1, gape: 0.12 })
  }
  if (me.does === 'leaves') return jackdaw(sink, { ...base, frame: standing(me.at, me.yaw), flies: t > 0.12 ? 1 : 0, flap: stroke, works: t < 1.6 ? 1 : 0.45 + 0.4 * Math.sin(now * 0.9), look: [0, 0, 0], reach: 0 })
  if (me.does === 'looks') {
    const u = clamp(t / 0.55), k = smooth(u), at: V3 = add(mix(me.from, me.to, k), [0, 1, 0], 2.2 * Math.sin(Math.PI * u) * (1 - 0.4 * u)), yaw = me.yaw + turn(me.way - 0.9 - me.yaw) * k
    const says = t > WORD && t < WORD + 0.32 ? Math.sin(((t - WORD) / 0.32) * Math.PI) : 0, other = smooth((t - 1.9) / 0.16), on = smooth((t - 0.6) / 0.2)
    return jackdaw(sink, { ...base, frame: standing(at, yaw), flies: u < 0.9 ? 1 : 0, flap: stroke * 1.4, works: 1, gape: says, reach: 0, shut: t > 2.55 && t < 2.8 ? 1 : 0,
      // First one eye from quite near, then the word, then the other eye, and a shake of the head.
      look: [(-0.4 + 2.05 * other + 0.22 * Math.sin((t - 2.6) * 26) * +(t > 2.6 && t < 3)) * on, -0.3 * on - 0.12 * says, (0.5 - 0.95 * other) * on] })
  }
  const p = him(s), d = sub(add(p, [0, 1, 0], 2), add(me.at, [0, 1, 0], 3.6)), near = flat(p, me.at) < 40, slot = Math.floor(now / 1.4), w = turn(Math.atan2(-d[2], d[0]) - me.yaw), idle = [0.7, -0.9, 0.2, -0.3, 1.1][slot % 5]!
  // Near by she looks at him with the one eye that is on his side.
  jackdaw(sink, { ...base, frame: standing(me.at, me.yaw), flies: 0, flap: 0, works: 0, reach: 0, look: near ? [clamp(w - 1.05, -1.3, 1.3), clamp(Math.atan2(d[1], Math.hypot(d[0], d[2])), -0.6, 0.4), 0.3 * Math.sin(slot * 2.1)] : [idle, 0.05, 0.2 * Math.sin(slot * 1.7)] })
}
const blinks = (now: number): number => (now % 2.7 < 0.1 || now % 4.3 < 0.09 ? 1 : 0)
/** The picture of it: from in front of them and to one side, low. So her wings are behind him and never before his face, and behind the two of them is what he has fallen into. */
function eye(s: State, own: Eye): Eye | null {
  const me = s.cast[DAW] as DawMe | undefined
  if (!me || s.held !== DAW) return null
  const { at, yaw } = s.ride, t = (s.tick - me.since) / 60
  // Until she comes one looks at where he has gone in.
  if (me.does === 'gone') return { ...own, aim: [at[0], T.clouds + 1, at[2]], up: [0, 1, 0] }
  const mid: V3 = [at[0], at[1] + 4.2, at[2]], out = yaw - 0.95, far = 19 - 3 * smooth(t)
  return { ...own, at: [mid[0] + Math.cos(out) * far, Math.max(mid[1] - 0.6, T.clouds + 4), mid[2] - Math.sin(out) * far], aim: mid, up: [0, 1, 0], wide: 0.86 }
}
export function fetcher(site: Site): void {
  site.actor<DawMe>({
    id: DAW, at: POST, wakes: 1e5, seen: 900, roams: true,
    begin: () => ({ does: 'stands', since: 0, at: POST, yaw: Math.PI / 2, to: POST, way: 0, from: POST, long: 1, times: 0 }),
    step, draw: (me, sink, s) => draw(me, sink, s), where: (me) => me.at,
    body: (me) => (me.does === 'stands' ? [{ shape: 'post', f: standing(add(me.at, [0, 1, 0], 2.2), me.yaw), half: [1, 2.2, 1], floor: 'cloth' }] : []),
    // From her bill to the end of her tail: the eye goes round all of her, and not through her feathers.
    hides: (me) => (me.does === 'stands' ? [{ shape: 'box', f: standing(add(me.at, [0, 1, 0], 2.2), me.yaw), half: [2.9, 2.2, 1.1], floor: 'cloth' }] : []),
    heard(me, s) { if (me.does === 'stands') say(s, 'jackdaw', 2, me.at, 1, DAW) },
  })
  site.lens({ id: DAW, at: [0, 60, 0], half: [900, 300, 900], blend: 0.35, eye: (s, _shape, own) => eye(s, own) })
}
