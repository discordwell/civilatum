import { kraft } from '../../things/packing'
import { STUFF } from '../../types'
import { add, atIn, ball, box, cross, hex, mul, Sink, smooth, stamp, sub, turned, unit, within } from '../../../deadwatch/ending/mesh'
import { wagonWheel } from '../../../roll/props'
import { block } from '../../../roll/props/kit'
import { flamingo } from '../../cast'
import { kept } from '../../draw/kept'
import { inHisWay } from '../../draw/way'
import { say } from '../../ride'
import { write } from '../../signs'
import type { Actor, Frame, Site, State, V3 } from '../../types'
import { bear, bearing } from './shape'
import { roadAt } from './strata'
import { onTrack } from './ball'
import { gustOf } from './way/gusts'
import { beside, locate, ROUTE, yawOf } from './way/route'

// One thing in each layer that has noticed him: a carton that looks out, a wheel that keeps his company for a while, a sign that
// points at him, two dozen heads that turn at once, a kicker, a suitcase that thinks it is a small dog.

const LIFE = 'heap.life'
/** Where the wheel stands, in metres up the way (way/route.ts). */
const FOOT = 17
interface Life {
  /** The carton: how far its lid is up. */
  lid: number
  /** The wheel: metres it has rolled beside him, and since when it lies there; it stands again once he is gone. */
  wheel: { far: number; v: number; fell: number }
  /** The birds: 0 they look about, 1 at him. */
  heads: number
  sign: number
  /** The suitcase: where it is, from where it belongs, east and south; its hop, and when it last snapped. */
  dog: { x: number; z: number; hop: number; snap: number; yaw: number }
}

const at = (site: Site, b: number, aside: number, up = 0): V3 => {
  const [r] = roadAt(site, b)!
  const [x, , z] = bear(b, r + aside, 0)
  return [x, site.land(x, z) + up, z]
}
/** The way the road goes there, up it: as a yaw. */
const along = (b: number): number => (b * Math.PI) / 180
const near = (s: State, p: V3, far: number): boolean => Math.hypot(s.ride.at[0] - p[0], s.ride.at[2] - p[2]) < far && Math.abs(s.ride.at[1] - p[1]) < 9
const toward = (from: V3, to: V3): number => Math.atan2(from[2] - to[2], to[0] - from[0])
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

const dark = hex(0x231f3d), white = hex(0xfff5d7), black = hex(0x1b1426), gold = hex(0xffbd17), steel = hex(0x9ab0c9), red = hex(0xef273a), ink = hex(0x302035)
const part = (make: (s: Sink) => void): (() => Sink) => {
  let s: Sink | null = null
  return () => {
    if (!s) make((s = new Sink()))
    return s
  }
}
const spokes = part((s) => wagonWheel(s))

/** Sets them down, and says where: x, z, and how much room each takes. */
export function life(site: Site): [number, number, number][] {
  const box_ = at(site, 27, -8.4, -0.3)
  const sign = at(site, 82, -5.6), goes = beside((locate(sign)?.d ?? 0) + 15, 0)
  const birds = Array.from({ length: 24 }, (_, i) => {
    const b = 101 + (i % 8) * 2.9 + (site.dice() - 0.5) * 1.6
    const row = Math.floor(i / 8)
    return { p: at(site, b, row === 2 ? 6.4 + site.dice() * 1.6 : -6 - row * 3.3 - site.dice() * 1.4), yaw: site.dice() * 6.28, size: 0.95 + site.dice() * 0.35 }
  })
  const dog = at(site, 206, -6)
  // It is waiting where the way up begins, and comes along as far as the first act.
  const lane = (far: number): { o: V3; yaw: number } => {
    const [x, , z] = beside(FOOT + far, -2.7)
    return { o: [x, site.land(x, z), z], yaw: yawOf(onTrack(ROUTE, FOOT + far).go) }
  }

  const stands = turned(box_, along(27) - Math.PI / 2 + 0.35, -0.12, 0.1)
  const actor: Actor<Life> = {
    id: LIFE, at: [0, 25, 0], wakes: 100, seen: 150,
    begin: () => ({ lid: 0, wheel: { far: 0, v: 0, fell: 0 }, heads: 0, sign: 0, dog: { x: 0, z: 0, hop: 0, snap: 0, yaw: 0 } }),
    step(me, s) {
      const p = s.ride.at
      // Up for a look, and down as soon as he is close.
      const d = Math.hypot(p[0] - box_[0], p[2] - box_[2])
      me.lid += ((d < 24 && d > 7.5 ? 1 : 0) - me.lid) * (d <= 7.5 ? 0.3 : 0.1)
      // The wheel falls in with him, as if they knew each other.
      const w = me.wheel
      const { o: here, yaw } = lane(w.far)
      if (!w.fell) {
        const with_ = near(s, here, 6.5) && s.ride.v > 2
        if (with_ && !w.far) say(s, 'wheel', 1, here)
        const ahead = (p[0] - here[0]) * Math.cos(yaw) - (p[2] - here[2]) * Math.sin(yaw)
        w.v += ((with_ ? s.ride.v + ahead * 0.8 : 0) - w.v) * 0.08
        w.far += (Math.max(0, w.v) / 60)
        if (w.far > 20 || (w.far > 3 && w.v < 0.4)) w.fell = s.tick
      } else if (s.tick - w.fell > 1200 && !near(s, lane(0).o, 60)) Object.assign(w, { far: 0, v: 0, fell: 0 })
      const flock = birds[11]!.p
      const seen = near(s, flock, 34)
      if (seen && me.heads < 0.02) say(s, 'heads', 2, flock)
      me.heads += ((seen ? 1 : 0) - me.heads) * (seen ? 0.22 : 0.03)
      if (me.heads < 0.01) me.heads = 0
      const q = me.dog
      const [hx, hz] = [dog[0] + q.x, dog[2] + q.z]
      const [dx, dz] = [p[0] - hx, p[2] - hz]
      const far = Math.hypot(dx, dz)
      const angry = far < 9 && Math.abs(p[1] - dog[1]) < 4
      const [tx, tz] = angry && Math.hypot(q.x, q.z) < 7 ? [dx / far, dz / far] : [-q.x * 0.3, -q.z * 0.3]
      const go = angry ? (far > 1.9 ? 4.4 : 0) : 2
      if (Math.hypot(tx, tz) > 0.05) {
        q.x += (tx * go) / 60
        q.z += (tz * go) / 60
        q.hop += 0.075
        q.yaw += wrap(Math.atan2(-tz, tx) - q.yaw) * 0.2
      }
      if (angry && s.tick - q.snap > 26) {
        q.snap = s.tick
        say(s, 'clack', 1, [hx, dog[1], hz])
      }
    },
    draw(me, sink, s, shot) {
      const p = s.fall ? s.fall.him.at : s.ride.at
      if (!inHisWay(stands, [0, 1.9, 0], [3.2, 1.9, 2.4], shot)) peek(sink, stands, me.lid, p)
      // The wheel: upright as long as it rolls, then over on its side like a coin.
      const { o, yaw } = lane(me.wheel.far)
      const t = me.wheel.fell ? (s.tick - me.wheel.fell) / 60 : 0
      const over = me.wheel.fell ? Math.min(1.5, t * 2.2) : 0.05 * Math.sin(me.wheel.far * 2)
      const spin = turned([0, 0, 0], 0, 0, -me.wheel.far / 1.25)
      const f = within(turned([o[0], o[1] + 1.25 * Math.cos(over) + 0.12, o[2]], yaw, over), spin)
      stamp(sink, spokes(), { ...f, o: add(f.o, f.y, -1.2 * 1.04) }, 1.04)
      // It stood before him for a second, just when he looked where to go (2026-12-31).
      if (!inHisWay(turned(sign, along(82) - Math.PI / 2), [0, 4.6, 0], [2.2, 2.4, 0.3], shot)) points(sink, sign, along(82), goes, p, s.tick)
      const up = s.fall ? s.ride.yaw : along(bearing(p[0], p[2]))
      const go: V3 = [Math.cos(up), 0, -Math.sin(up)]
      for (const [i, bird] of birds.entries()) {
        const away = Math.hypot(bird.p[0] - shot.at[0], bird.p[2] - shot.at[2])
        if (away > 9 && !shot.see([bird.p[0], bird.p[1] + 2, bird.p[2]])) continue
        const idle = Math.sin(s.tick * 0.012 + i * 2.1) * 0.7
        const to = Math.max(-2.2, Math.min(2.2, wrap(toward(bird.p, p) - bird.yaw)))
        // Before a gust they lean into it, the farthest first; then it shakes them. Pink from the beginning: whoever wants to get past watches them.
        const ahead = (bird.p[0] - p[0]) * go[0] + (bird.p[2] - p[2]) * go[2]
        const gust = gustOf(s, 0.45 * (1 - Math.max(0, Math.min(1, ahead / 22))))
        const g = leant(turned(bird.p, bird.yaw), go, -gust.side * (gust.lean * 0.62 - gust.blows * (0.12 + 0.07 * Math.sin(s.tick * 0.9 + i * 2))))
        kept(sink, () => flamingo(sink, { o: g.o, x: mul(g.x, bird.size), y: mul(g.y, bird.size), z: mul(g.z, bird.size) }, { turn: idle * (1 - me.heads) + to * me.heads, nod: -0.1 * me.heads, seed: i, left: Math.max(-1, Math.min(1, (to - idle * (1 - me.heads) - to * me.heads) / 0.6)) }))
      }
      const q = me.dog
      const hop = Math.abs(Math.sin(q.hop * Math.PI)) * 0.3 * Math.min(1, Math.hypot(q.x, q.z) + 0.2)
      const home: V3 = [dog[0] + q.x, 0, dog[2] + q.z]
      snaps(sink, turned([home[0], (site.land(home[0], home[2]) || dog[1]) + hop, home[2]], q.yaw), (s.tick - q.snap) / 60)
    },
  }
  site.actor(actor)

  return [[box_[0], box_[2], 5], [sign[0], sign[2], 3], [dog[0], dog[2], 4], ...birds.map(({ p }): [number, number, number] => [p[0], p[2], 2.4])]
}
/** Tilted about a level line `go`, its top to the right of whoever looks along it. */
function leant(f: Frame, go: V3, a: number): Frame {
  if (!a) return f
  const [c, n] = [Math.cos(a), Math.sin(a)]
  const by = (v: V3): V3 => {
    const k = (v[0] * go[0] + v[1] * go[1] + v[2] * go[2]) * (1 - c)
    const x = cross(go, v)
    return [v[0] * c + x[0] * n + go[0] * k, v[1] * c + x[1] * n + go[1] * k, v[2] * c + x[2] * n + go[2] * k]
  }
  return { o: f.o, x: by(f.x), y: by(f.y), z: by(f.z) }
}

/** A carton that stands on its head. Its lid goes up a hand, and in the dark there are two eyes. */
function peek(s: Sink, f: Frame, lid: number, him: V3): void {
  const K = 2.6
  const p = (x: number, y: number, z: number): V3 => atIn(f, [x * K, y * K, z * K])
  block(s, { ...f, o: p(0, 0.72, 0) }, [1.21 * K, 0.72 * K, 0.92 * K], kraft, 0.1, STUFF.card)
  box(s, { ...f, o: p(0, 1.445, 0) }, [1.1 * K, 0.02, 0.82 * K], dark)
  for (const side of [1]) write(s, { o: p(0, 0.78, 0.925 * side), x: mul(f.x, -1), y: mul(f.y, -1), z: f.z }, 'THIS SIDE UP', { high: 1.1, wide: 5.4, lines: 2, seed: 4 })
  // The lid turns about its far edge.
  const open = lid * 0.62
  const hinge = p(0, 1.46, -0.92)
  const g = within({ ...f, o: hinge }, turned([0, 0, 0], 0, -open))
  block(s, { ...g, o: atIn(g, [0, 0.16 * K, 0.93 * K]) }, [1.26 * K, 0.16 * K, 0.97 * K], hex(0xe8b070), 0.1)
  if (lid < 0.06) return
  for (const x of [-0.36, 0.36]) {
    const e = p(x, 1.42 + 0.2 * lid, 0.55)
    const d = unit(sub([him[0], him[1] + 2, him[2]], e))
    ball(s, { ...f, o: e }, [0.62, 0.7, 0.62], white, 0, 14)
    ball(s, { ...f, o: add(e, d, 0.42) }, [0.27, 0.32, 0.27], black, 1, 10)
  }
}

/** A road sign with one arrow, and that is meant for him. From afar it is a proper one, and says where the road goes on, to `on`: it had pointed at him from the beginning, and somebody new who believed
 * it rolled over the edge (a player, 2026-12-31). */
function points(s: Sink, o: V3, up: number, on: V3, him: V3, tick: number): void {
  // It faces down the road, to whoever comes.
  const f = turned([o[0], o[1] - 0.3, o[2]], up - Math.PI / 2)
  const K = 1.45
  const g: Frame = { ...f, o: atIn(f, [0, 3.5 * K, 0]) }
  box(s, { ...f, o: atIn(f, [0, 1.6 * K, -0.12]) }, [0.13, 1.7 * K, 0.1], steel)
  const d = turned([0, 0, 0], 0, 0, Math.PI / 4)
  const plate = within(g, d)
  block(s, plate, [1.12 * K, 1.12 * K, 0.1], ink, 0.12)
  block(s, { ...plate, o: atIn(g, [0, 0, 0.06]) }, [1.02 * K, 1.02 * K, 0.08], gold, 0.1)
  const v = sub([him[0], him[1] + 1.6, him[2]], g.o), way = sub(on, g.o), k = smooth((13 - Math.hypot(v[0], v[2])) / 6)
  const onto = Math.atan2(v[0] * g.y[0] + v[1] * g.y[1] + v[2] * g.y[2], v[0] * g.x[0] + v[1] * g.x[1] + v[2] * g.x[2])
  // On such a sign up is straight on.
  const road = Math.atan2(Math.max(0.1, -way[0] * g.z[0] - way[2] * g.z[2]), way[0] * g.x[0] + way[2] * g.x[2])
  const a = road + wrap(onto - road) * k + Math.sin(tick * 0.4) * 0.02 * k
  const [c, n] = [Math.cos(a), Math.sin(a)]
  const q = (x: number, y: number): V3 => atIn(g, [(x * c - y * n) * K, (x * n + y * c) * K, 0.17])
  s.quad(q(-0.78, -0.15), q(0.18, -0.15), q(0.18, 0.15), q(-0.78, 0.15), g.z, ink, 3)
  s.room(3)
  for (const t of [q(0.12, -0.46), q(0.84, 0), q(0.12, 0.46)]) s.corner(t[0], t[1], t[2], g.z[0], g.z[1], g.z[2], ink, 3)
}

/** A suitcase that goes clack: its upper half is its jaw. */
function snaps(s: Sink, f: Frame, age: number): void {
  const wide = age < 0.32 ? Math.sin((age / 0.32) * Math.PI) * 0.75 : 0.06
  const K = 1.35
  const low = within(f, turned([0, 0, 0], 0))
  block(s, { ...low, o: atIn(low, [0, 0.3 * K, 0]) }, [0.62 * K, 0.27 * K, 0.85 * K], hex(0x0a9b9a), 0.12)
  box(s, { ...low, o: atIn(low, [0.02, 0.575 * K, 0]) }, [0.54 * K, 0.01, 0.76 * K], red)
  const hinge = within(f, turned([-0.62 * K, 0.58 * K, 0], 0, 0, wide))
  block(s, { ...hinge, o: atIn(hinge, [0.62 * K, 0.27 * K, 0]) }, [0.62 * K, 0.27 * K, 0.85 * K], hex(0x12b3b0), 0.12)
  box(s, { ...hinge, o: atIn(hinge, [0.64 * K, -0.005, 0]) }, [0.54 * K, 0.01, 0.76 * K], red)
  for (const z of [-0.5, 0.5]) {
    box(s, { ...hinge, o: atIn(hinge, [0.62 * K, 0.27 * K, z * K]) }, [0.635 * K, 0.285 * K, 0.07 * K], ink)
    box(s, { ...low, o: atIn(low, [0, 0.3 * K, z * K]) }, [0.635 * K, 0.285 * K, 0.07 * K], ink)
    // Its locks are its teeth, and there are eyes over them as soon as one thinks so.
    box(s, { ...hinge, o: atIn(hinge, [1.27 * K, 0.1 * K, z * K]) }, [0.05, 0.12 * K, 0.12 * K], gold, 1)
    ball(s, { ...hinge, o: atIn(hinge, [1.2 * K, 0.42 * K, z * 0.62 * K]) }, [0.12 * K, 0.13 * K, 0.11 * K], white, 0, 10)
    ball(s, { ...hinge, o: atIn(hinge, [1.3 * K, 0.42 * K, z * 0.62 * K]) }, [0.04 * K, 0.07 * K, 0.055 * K], black, 0, 8)
  }
  box(s, { ...hinge, o: atIn(hinge, [0.4 * K, 0.6 * K, 0]) }, [0.07 * K, 0.07 * K, 0.26 * K], ink)
}
