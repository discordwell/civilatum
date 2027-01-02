import { add, clamp, len, smooth, sub, type Sink } from '../../../deadwatch/ending/mesh'
import { liftsOf, meOf } from '../../isle/lift'
import { netOf } from '../../isle/route'
import { topOf } from '../../isle/tower'
import { lastSaid, say } from '../../ride/moments'
import { newWheel } from '../../ride/state'
import type { Eye, Shot, Site, State, V3, World } from '../../types'
import { waterAt } from '../../ride/water'
import { heightAt } from '../../solid'
import { tallAt } from '../flora/grows'
import { edge } from '../height'
import { rang, told, type Plays } from '../now'
import { BEAK, jackdaw, standing } from './jackdaw'
import { learns } from './perches'
import { guides, shows, showsHer, wishOf } from './shows'
import { holds, staged } from './staged'

// The jackdaw stands at the edge and sees to it that nobody is lost. Whoever has gone over it and is gone in the clouds hangs from her bill a moment later: she brings him back to where he was before, sets him down the way he was going, looks at him
// as one looks at children, says one word, and flies back to where she was.
// And she is his guide (the lead, 2027-01-01). When no bell has rung for half a minute she sits on the nearest he has not rung and calls; is he far off, or stands still, she comes, lands before him, looks, and flies ahead along a way he can ride, never faster than he. Which
// bell that is and how one gets there the game says (`told(s).guide`, games/alp/guide.ts); whoever goes elsewhere is left in peace for a while.

const DAW = 'jackdaw'
/** Below this he is in the clouds; so long nothing happens at all, and that is the joke; she comes up through them; she carries him so fast, and so long at least and at most. */
const T = { clouds: -7, gone: 0.75, up: 1.15, fast: 34, least: 1.5, most: 3.4, down: 0.45, looks: 3.1, home: 30 } as const
/** Where she stands when nobody needs her: at the end of the path to the edge. */
const POST: V3 = [9, 0, 209]
type Does = 'stands' | 'gone' | 'brings' | 'looks' | 'leaves' | 'perches' | 'comes' | 'waits' | 'leads'
export interface DawMe { does: Does; since: number; at: V3; yaw: number; /** Where she takes him, and which way he looks there. */ to: V3; way: number; /** Where this began, and how many seconds it takes. */ from: V3; long: number; /** How often she has had to. */ times: number;
  /** As a guide: how fast she flies; she sits, or stands there; for how many ticks he has stood; how far it was for him to the bell when she last looked whether he comes along, and when that was; until when she leaves him in peace, and how often he has not come. */ v?: V3; sat?: true; idle?: number; left?: number; asked?: number; peace?: number; not?: number; /** Since when she is about him, and whether she stands ahead on the way just now or before him; and whether he was high over the ground. */ came?: number; on?: boolean; high?: boolean;
  /** While she fetches him: where one looks from until she is up out of the clouds, and from which side of him after that. */ see?: V3; out?: number }

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const mix = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const him = (s: State): V3 => s.fall?.him.at ?? s.ride.at
/** So near to where he fell a place may say itself where he tries again, with a spot called `again`: as long as he has not rung its bell. After that he had been carried back 75 metres, away from where he was going (a stranger with the link, 2027-01-01). */
const AGAIN = 90
/** So far from where he comes down, and so far to his right of the way he looks, she stands afterwards. */
const BESIDE = { far: 7.6, right: 0.3 } as const
const beside = (w: World, at: V3, way: number): V3 => { const a = way - BESIDE.right, x = at[0] + Math.cos(a) * BESIDE.far, z = at[2] - Math.sin(a) * BESIDE.far; return [x, w.solid.under(x, at[1] + 3, z)?.y ?? at[1], z] }
/** And all round him, if she hides him there or the edge of the picture cuts her. */
const around = (w: World, s: State, first: V3): V3[] => [first, ...[-0.3, 0.55, -0.55, 0.85, -0.85].flatMap((a) => [BESIDE.far, 10.5].map((far): V3 => { const { at, yaw } = s.ride, x = at[0] + Math.cos(yaw - a) * far, z = at[2] - Math.sin(yaw - a) * far; return [x, w.solid.under(x, at[1] + 3, z)?.y ?? at[1], z] }))]
/** Room for both of them, and for whoever looks at them from behind him: nothing built stands round him, and she is on the ground and in sight. */
function roomy(w: World, at: V3, way: number): boolean {
  const o: V3 = [at[0], at[1] + 1.6, at[2]], her = beside(w, at, way)
  if (Math.abs(her[1] - at[1]) > 1.6 || edge(her[0], her[2]) < 6 || w.solid.ray(o, [her[0], her[1] + 2.4, her[2]])) return false
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = Math.cos(a) < -0.2 ? 11 : 5, x = Math.cos(way + a) * r, z = -Math.sin(way + a) * r; if (w.solid.ray(o, [o[0] + x, o[1] + 1.2, o[2] + z])) return false }
  return true
}
/** The nearest piece of path with room on it that is well away from the edge, and the way it goes there: away from the edge. */
function path(w: World, from: V3): { at: V3; yaw: number } {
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
/** The way out over the edge, there. */
const outwards = (x: number, z: number): readonly [number, number] => { const a = edge(x - 4, z) - edge(x + 4, z), b = edge(x, z - 4) - edge(x, z + 4), l = Math.hypot(a, b) || 1; return [a / l, b / l] }
/** Where she sets him down: where he still stood well, or near there; on open, level ground with short grass, away from the edge. And the way he was going: over the edge nobody wants to go, so that is along it. */
function back(w: World, s: State, p: V3): { at: V3; yaw: number } {
  const off = lastSaid(s, 'off')
  // Off the wire he comes back to where it begins, and faces it.
  if (off && s.tick - off.tick < 1200 && w.rails.find((a) => a.id === off.what)?.kind === 'wire') return path(w, p)
  const [again] = Object.entries(w.spots).filter(([n, { at }]) => n.endsWith('.again') && flat(at, p) < AGAIN && !rang(s, n.split('.')[0]!)).map(([, o]) => o).sort((a, b) => flat(a.at, p) - flat(b.at, p))
  const from = flat(s.safe.at, p) < 70 ? s.safe.at : p, went = s.fall?.from.yaw ?? s.ride.yaw, to = told(s).guide?.way.at(-1)
  if (again) return again
  for (let r = 0; r <= 44; r += 4) for (let k = 0; k < (r ? 12 : 1); k++) {
    const x = from[0] + Math.cos(k * 0.5236) * r, z = from[2] + Math.sin(k * 0.5236) * r, land = heightAt(w.land, x, z), g = edge(x, z) > 13 ? w.solid.under(x, land + 3, z) : null
    if (!g || Math.abs(g.y - land) > 0.3 || g.n[1] < 0.95 || tallAt(w, x, z) > 1.4 || waterAt(w, x, z) !== null || w.solid.touch([x, g.y + 1.3, z], 1.15).length) continue
    const at: V3 = [x, g.y, z], [ox, oz] = outwards(x, z), c = Math.cos(went), n = -Math.sin(went), over = edge(x, z) < 45 ? c * ox + n * oz : -1
    // Straight out he went: to the side on which the next bell is, or the path goes.
    const side = -oz * c + ox * n, towards = Math.abs(side) > 0.25 || !to ? side : (to[0] - x) * -oz + (to[2] - z) * ox, k1 = towards < 0 ? -1 : 1
    const yaw = over > -0.1 ? Math.atan2(-(ox * k1 * 0.95 - oz * 0.3), -oz * k1 * 0.95 - ox * 0.3) : went
    const behind = (d: number): number => tallAt(w, x - Math.cos(yaw) * d, z + Math.sin(yaw) * d)
    if (behind(3.5) > 1.6 || behind(6.5) > 1.6 || !roomy(w, at, yaw)) continue
    return { at, yaw }
  }
  return path(w, p)
}
/** Where one looks from while he is in the clouds and she goes after him: from above the edge, over which he went, down to where that was. */
function above(w: World, p: V3): V3 {
  const [ox, oz] = outwards(p[0], p[2])
  let [x, z] = [p[0], p[2]]
  for (let i = 0; i < 60 && edge(x, z) < 1.5; i++) { x -= ox; z -= oz }
  for (const [more, up] of [[0, 5], [2, 6], [-3, 7], [0, 10], [4, 12], [-6, 14]] as const) {
    const ex = x - ox * more, ez = z - oz * more, o: V3 = [ex, (w.solid.under(ex, 200, ez)?.y ?? 20) + up, ez]
    if (!w.solid.touch(o, 0.8).length && !w.solid.ray(o, [p[0], T.clouds + 1, p[2]])) return o
  }
  return [x, (w.solid.under(x, 200, z)?.y ?? 20) + 16, z]
}
/** From which side one sees the two of them best on their way, as far round from the way he looks: nothing in between, and no ground. */
function sideOf(w: World, me: DawMe, yaw: number): number {
  let [best, least] = [SIDES[0] as number, Infinity]
  for (const out of SIDES) {
    let bad = 0
    for (let i = 1; i <= 8; i++) {
      const u = i / 8, at = along(me, u), e = eyeAt(at, yaw + (me.way - yaw) * Math.min(1, u * 1.4), out, u)
      if (w.solid.ray(add(at, [0, 1, 0], 3), e) || w.solid.touch(e, 0.8).length || (w.solid.under(e[0], 300, e[2])?.y ?? -1e3) > e[1] - 1) bad++
    }
    if (bad < least) [best, least] = [out, bad]
  }
  return best
}
const SIDES = [-0.95, 0.95, -1.7, 1.7, -2.5, 2.5] as const
/** Where he is, so far on his way home. */
function along(me: DawMe, u: number): V3 {
  const t = u * me.long, up = smooth(t / T.up), k = smooth(clamp((t - 0.35) / (me.long - 0.35 - T.down))), sinks = smooth((t - me.long + T.down + 0.5) / (T.down + 0.5)), high = Math.max(me.to[1] + 7, 6), y = me.from[1] + (high - me.from[1]) * up
  return [me.from[0] + (me.to[0] - me.from[0]) * k, y + (me.to[1] - y) * sinks, me.from[2] + (me.to[2] - me.from[2]) * k]
}
/** And where one sees that from; at last from behind him, where his own eye takes over. */
function eyeAt(at: V3, yaw: number, out: number, u: number): V3 {
  const ends = smooth((u - 0.62) / 0.38), a = yaw + out + (Math.sign(out) * Math.PI - out) * ends, far = 16 - 9.5 * ends
  return [at[0] + Math.cos(a) * far, Math.max(at[1] + 3.6 - 1.2 * ends, T.clouds + 4), at[2] - Math.sin(a) * far]
}
/** Where she is when he hangs from her: her bill holds whatever is on top. */
const over = (s: State, yaw: number): V3 => {
  const top = topOf(s).o, c = Math.cos(yaw), z = Math.sin(yaw)
  return [top[0] - BEAK[0] * c, top[1] - BEAK[1] + 0.1, top[2] + BEAK[0] * z]
}
const go = (me: DawMe, s: State, does: Does): void => { me.does = does; me.since = s.tick; me.from = me.at }

const partOf = (s: State): Plays | null => { const p = told(s).plays; return p && s.tick - p.tick <= 1 ? p : null }

function step(me: DawMe, s: State, w: World): void {
  const t = (s.tick - me.since) / 60, r = s.ride, p = him(s), g = told(s).guide
  // Down in the clouds, and not to be seen any more: over the edge, or in a gap that goes into it. Nothing on the alp lies so low.
  if (me.does !== 'gone' && me.does !== 'brings' && p[1] < T.clouds && r.kind === 'wheel' && !s.held && !s.rail) {
    s.held = DAW
    const to = back(w, s, p)
    Object.assign(me, { to: to.at, way: to.yaw, times: me.times + 1, long: T.up + clamp(flat(to.at, p) / T.fast + (to.at[1] - T.clouds) / 60, T.least, T.most), see: above(w, p) } satisfies Partial<DawMe>)
    s.fall = null
    s.act = { kind: 'hang', tick: s.tick }
    s.ride = { ...newWheel({ at: [p[0], T.clouds - 14, p[2]], yaw: Math.atan2(p[2] - to.at[2], to.at[0] - p[0]) }), radius: r.radius }
    return go(me, s, 'gone')
  }
  // She has a part in a picture: there she is, and goes on from there.
  const part = partOf(s)
  if (part && me.does !== 'gone' && me.does !== 'brings' && me.does !== 'looks') {
    if (me.does === 'stands' || me.does === 'leaves') go(me, s, 'leaves')
    me.at = me.from = part.at
    return
  }
  if (shows(me)) return g ? guides(me, s, w, g) : go(me, s, 'leaves')
  switch (me.does) {
    case 'stands': case 'looks': case 'leaves': {
      // Somebody who does not know where to go any more.
      if (g && me.does !== 'looks') return go(me, s, 'perches')
      if (me.does === 'looks' && g && t > T.looks) { go(me, s, 'waits'); me.at = me.to; me.sat = true; me.came = s.tick; me.on = false; return }
      if (me.does === 'looks' && t > T.looks) return go(me, s, 'leaves')
      if (me.does === 'leaves') {
        const far = len(sub(POST, me.from)), u = clamp(t / clamp(far / T.home, 1.2, 9)), k = smooth(u), to: V3 = [POST[0], w.solid.under(POST[0], 60, POST[2])?.y ?? 20, POST[2]], q = mix(me.from, to, k)
        // Up and away first of all: where she leaves somebody one looks at him, and she had been in that picture for two seconds.
        me.at = [q[0], q[1] + Math.max(Math.min(14, 3 + far * 0.12) * Math.sin(Math.PI * u), UPS * smooth(t / 0.55) * (1 - smooth((u - 0.6) / 0.4))), q[2]]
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
      me.out = sideOf(w, me, r.yaw)
      return
    }
    case 'brings': {
      if (s.held !== DAW || r.kind !== 'wheel') return go(me, s, 'leaves')
      // Up through the clouds first, then high over the edge, and down to the path: the last of it slowly.
      const u = clamp(t / me.long)
      r.at = along(me, u)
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
/** So many metres she is up within half a second when she leaves, and stays so high until she is far off. */
const UPS = 40
/** When she says it, in seconds, and how she holds her head: with one eye, with the other, and then she has seen enough. */
const WORD = 1.35
function draw(me: DawMe, sink: Sink, s: State, shot: Shot, w: World): void {
  const t = (s.tick - me.since) / 60, now = s.tick / 60, stroke = now * 2.3
  learns(w, s.tick)
  if (me.does === 'gone') return
  const base = { me, now, gape: 0, shut: blinks(now), step: undefined }
  const part = partOf(s)
  if (shows(me) || me.does === 'leaves') {
    const seen = staged(s, w, shot, part ? { is: 'plays', at: part.at, side: part.side, since: part.since } : wishOf(me, s, w))
    if (seen) showsHer(me, sink, s, seen, base.shut)
    return
  }
  // With him in her bill, and where she stands for herself, she is where she is, whoever looks: and from there she goes on.
  if (me.does !== 'looks') holds(s, shot, me.at, me.yaw)
  if (me.does === 'brings') {
    return jackdaw(sink, { ...base, frame: standing(me.at, me.yaw), flies: 1, flap: stroke * 1.25, works: 1, look: [0, 0, 0], reach: 1, gape: 0.12 })
  }
  if (me.does === 'looks') {
    // She comes down beside him, where the picture has room for the two of them.
    const seen = staged(s, w, shot, { is: 'waits', on: around(w, s, me.to), down: t < 0.6 })
    if (!seen) return
    const says = t > WORD && t < WORD + 0.32 ? Math.sin(((t - WORD) / 0.32) * Math.PI) : 0, other = smooth((t - 1.9) / 0.16), on = smooth((t - 0.6) / 0.2), { frame } = seen, p = him(s), to = turn(Math.atan2(frame.o[2] - p[2], p[0] - frame.o[0]) - Math.atan2(-frame.x[2], frame.x[0]))
    return jackdaw(sink, { ...base, frame, flies: seen.flies, flap: stroke * 1.2, works: 1, tuck: seen.tuck, feet: 1, gape: says, reach: 0, shut: t > 2.55 && t < 2.8 ? 1 : 0,
      // First one eye from quite near, then the word, then the other eye, and a shake of the head.
      look: [(clamp(to - 0.95 + 1.9 * other, -1.9, 1.9) + 0.22 * Math.sin((t - 2.6) * 26) * +(t > 2.6 && t < 3)) * on, -0.3 * on - 0.12 * says, (0.5 - 0.95 * other) * on] })
  }
  const p = him(s), d = sub(add(p, [0, 1, 0], 2), add(me.at, [0, 1, 0], 3.6)), near = flat(p, me.at) < 40, slot = Math.floor(now / 1.4), off = turn(Math.atan2(-d[2], d[0]) - me.yaw), idle = [0.7, -0.9, 0.2, -0.3, 1.1][slot % 5]!
  // Near by she looks at him with the one eye that is on his side.
  jackdaw(sink, { ...base, frame: standing(me.at, me.yaw), flies: 0, flap: 0, works: 0, reach: 0, look: near ? [clamp(off - 1.05, -1.3, 1.3), clamp(Math.atan2(d[1], Math.hypot(d[0], d[2])), -0.6, 0.4), 0.3 * Math.sin(slot * 2.1)] : [idle, 0.05, 0.2 * Math.sin(slot * 1.7)] })
}
const blinks = (now: number): number => (now % 2.7 < 0.1 || now % 4.3 < 0.09 ? 1 : 0)
/** The picture of it: from in front of them and to one side, low. So her wings are behind him and never before his face, and behind the two of them is what he has fallen into. */
function eye(s: State, own: Eye): Eye | null {
  const me = s.cast[DAW] as DawMe | undefined
  if (!me || s.held !== DAW) return null
  const { at, yaw } = s.ride, t = (s.tick - me.since) / 60, over_ = me.see ?? own.at
  // Until she comes one looks down at where he has gone in, from above the edge: the eye had gone after him, and through the ground (a stranger with the link, 2027-01-01).
  if (me.does === 'gone') return { ...own, at: over_, aim: [at[0], T.clouds + 1, at[2]], up: [0, 1, 0], wide: 0.86 }
  // It waits there until the two of them are up out of the clouds, and then goes along with them; and at last it stands behind him, where his own takes over.
  const u = clamp(t / me.long), up = smooth((t - 0.45) / 0.75), mid: V3 = [at[0], Math.max(at[1], T.clouds) + 4.2 - 1.7 * smooth((u - 0.7) / 0.3), at[2]], e = eyeAt(at, yaw, me.out ?? SIDES[0], u)
  return { ...own, at: mix(over_, e, up), aim: mid, up: [0, 1, 0], wide: 0.86 + (own.wide - 0.86) * smooth((u - 0.7) / 0.3) }
}
export function fetcher(site: Site): void {
  site.actor<DawMe>({
    id: DAW, at: POST, wakes: 1e5, seen: 900, roams: true,
    begin: () => ({ does: 'stands', since: 0, at: POST, yaw: Math.PI / 2, to: POST, way: 0, from: POST, long: 1, times: 0 }),
    step, draw, where: (me) => me.at,
    body: (me) => (me.does === 'stands' ? [{ shape: 'post', f: standing(add(me.at, [0, 1, 0], 2.2), me.yaw), half: [1, 2.2, 1], floor: 'cloth' }] : []),
    // From her bill to the end of her tail: the eye goes round all of her, and not through her feathers.
    hides: (me) => (me.does === 'stands' ? [{ shape: 'box', f: standing(add(me.at, [0, 1, 0], 2.2), me.yaw), half: [2.9, 2.2, 1.1], floor: 'cloth' }] : []),
    heard(me, s) { if (me.does === 'stands') say(s, 'jackdaw', 2, me.at, 1, DAW) },
  })
  site.lens({ id: DAW, at: [0, 60, 0], half: [900, 300, 900], blend: 0.35, eye: (s, _shape, own) => eye(s, own) })
}
