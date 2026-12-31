import { smallStorm } from '../../../cast/figures'
import { drip, smoke } from '../../../isle/pocket/smoke'
import { add, cross, hex, mix3, mul, type Sink, sub, turned, unit } from '../../../../deadwatch/ending/mesh'
import { knock, say } from '../../../ride'
import { wrap } from '../../../ride/tuning'
import { STUFF, type Actor, type Site, type State, type V3 } from '../../../types'
import { ACTS, hard, lively, pace, refereeOf, spared } from './acts'
import { beside, locate } from './route'

// The last bit of the storm lives up here. It is glad that somebody has come, and keeps right over him. Where it has rained the road is like ice: he slides where
// he leans, and goes on sliding. And it has a cold, as the big one has (places/exit): it swells, ah, ah, and what comes then takes him along to the other side.

const K = ACTS.findIndex((a) => a.id === 'cloud')
const HOME = beside(ACTS[K]!.from + 9, -4.6, 1.6)
const T = { ahead: 3, aside: 1.9, high: 6.3, grip: 0.1, slides: 7, carries: 0.13, wet: 1.7, every: 12 }
/** Its sneeze, in seconds: from when he comes into the act; how long it swells; how long until it does so again. What it does to him: aside, and over. */
const COLD = { first: 0.1, swells: 0.95, calm: 1, blows: 4.2, tips: 2.4 }
interface Me { at: V3; v: V3; yaw: number; glad: number; since: number; flash: number }
/** How far it has swollen, 0 to 1, and how long ago it sneezed. */
export function cold(s: State): { ah: number; since: number } {
  const me = refereeOf(s)
  if (me?.act !== K || me.off) return { ah: 0, since: 9 }
  const age = (s.tick - me.since) / 60 - COLD.first
  const each = COLD.swells + COLD.calm / pace(s) ** 2
  if (age < 0) return { ah: 0, since: 9 }
  const t = age % each
  return { ah: t < COLD.swells ? (t / COLD.swells) ** 0.7 : 0, since: t >= COLD.swells ? t - COLD.swells : age < each ? 9 : t + each - COLD.swells }
}
const cloud: Actor<Me> = {
  id: 'heap.way.cloud', at: [-14, 38, -36], wakes: 80, seen: 170, begin: () => ({ at: HOME, v: [0, 0, 0], yaw: 0.6, glad: 0, since: 0, flash: -99 }),
  step(me, s) {
    const r = s.ride
    const here = r.kind === 'wheel' ? locate(r.at) : null
    const comes = !!here && !s.held && here.d > ACTS[K]!.from - 8 && here.d < ACTS[K]!.to + 1
    if (comes && !me.since) say(s, 'purr', 2, me.at)
    me.since = comes ? me.since || s.tick : 0
    me.glad += ((comes ? 1 : 0) - me.glad) * (comes ? 0.06 : 0.02)
    // Before him and over him, its face to him, and it hops along on a spring.
    const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
    const by: V3 = comes ? [c * r.v, 0, -n * r.v] : [0, 0, 0]
    // For a sneeze it comes down beside his head, on the mountain's side.
    const { ah, since } = cold(s)
    const [aside, high] = [T.aside + 2.2 * ah, T.high - 2.4 * ah]
    const to: V3 = comes ? [r.at[0] + c * T.ahead - n * aside, r.at[1] + high, r.at[2] - n * T.ahead - c * aside] : HOME
    const [stiff, damp] = comes ? [46, 9.5] : [3, 3]
    me.v = [0, 1, 2].map((k) => me.v[k]! + ((to[k]! - me.at[k]!) * stiff - (me.v[k]! - by[k]!) * damp) / 60) as unknown as V3
    me.at = add(me.at, me.v, 1 / 60)
    const face = comes ? Math.atan2(me.at[2] - r.at[2], r.at[0] - me.at[0]) : 0.6
    me.yaw += wrap(face - me.yaw) * 0.1
    if (comes && since < 0.5 / 60) {
      me.flash = s.tick
      say(s, 'sneeze', 2, me.at, 0.6)
      say(s, 'act', 2, me.at, 1, 'sneeze')
    }
    if (!comes || !here || here.d < ACTS[K]!.from || r.kind !== 'wheel' || r.air || s.fall) return
    // It rains on him.
    if (s.tick % T.every === 0 && Math.abs(here.aside) < 3.4) {
      const at = add(r.at, by, 0.12)
      s.slick = [...(s.slick ?? []), { at, r: T.wet, grip: T.grip + 0.5 * Math.max(0, 1 - hard(s, K)), till: s.tick + 540 }]
    }
    const out = Math.sign(Math.cos(r.yaw - here.yaw) || 1)
    if (since < 0.5 / 60 && !spared(s)) {
      // In 1.0 it comes sooner and is no stronger: slow hands had fallen here four times.
      const much = hard(s, K) / pace(s)
      r.side += out * COLD.blows * much
      knock(s, r, out * COLD.tips * much)
      r.help = 0
    }
    // On ice a lean is a slide: it shows at once, and there he goes.
    lively(s, r, 3)
    r.side += (Math.sin(r.lean) * T.slides) / 60
    // And the bend of the road carries him out.
    r.side += (T.carries * hard(s, K) * Math.max(0, r.v - 2)) / 60
  },
  draw(me, sink, s) {
    const t = s.tick / 60
    const him: V3 = s.fall ? s.fall.him.at : add(s.ride.at, [0, 2.6, 0])
    for (const p of s.slick ?? []) if (p.till > s.tick) puddle(sink, p.at, p.r, Math.min(1, (p.till - s.tick) / 90))
    const f = turned(me.at, me.yaw)
    const { ah, since } = cold(s)
    const choo = Math.max(0, 1 - since / 0.4)
    const size = 1.35 * (1 + 0.24 * ah * (1 + 0.12 * Math.sin(t * 40) * ah) - 0.1 * choo)
    smallStorm(sink, { o: f.o, x: mul(f.x, size), y: mul(f.y, size), z: mul(f.z, size) }, {
      t, target: me.glad > 0.1 ? him : undefined, glad: me.glad, sleeps: Math.max(0, 1 - me.glad * 6),
      flash: Math.max(0, 1 - (s.tick - me.flash) / 14), ah, choo,
    })
    if (since < 0.6) spray(me, him, since)
    if (me.glad < 0.2) return
    for (let i = 0; i < 46; i++) {
      const u = (i * 0.618 + s.tick * 0.03) % 1
      const a = i * 2.4, q = Math.sqrt((i * 0.37) % 1) * 1.9
      const mid = mix3(me.at, s.ride.at, u * 0.8)
      const y = me.at[1] - 0.8 - u * (me.at[1] - s.ride.at[1] - 0.7)
      drip([mid[0] + Math.cos(a) * q, y, mid[2] + Math.sin(a) * q], [0.12, -1, 0.07], 0.34 + (i % 4) * 0.07, me.glad)
    }
  },
}
/** What it sneezes: out of its mouth and past him. */
function spray({ at, yaw }: Me, him: V3, t: number): void {
  const mouth = add(at, [Math.cos(yaw), -0.3, -Math.sin(yaw)], 1.6)
  const way = unit(sub(him, mouth)), side = unit(cross(way, [0, 1, 0])), up = cross(side, way)
  // A cloud of it first, as at anybody's nose on a cold day; and out of that the drops, for one sees them only when they are apart.
  for (let i = 0; i < 16; i++) {
    const u = t / 0.6, a = i * 2.4, wide = Math.sqrt((i * 0.618) % 1), d = (0.25 + 7.5 * ((i + 0.5) / 16)) * (1 - (1 - u) ** 2.2), r = wide * (0.12 + d * 0.24)
    smoke(add(add(add(mouth, way, d), side, Math.cos(a) * r), up, Math.sin(a) * r - 0.6 * t * t), 0.26 + 0.75 * u, MIST, 0.5 * (1 - u) ** 1.3, i)
  }
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4 + 1, wide = Math.sqrt((i * 0.618) % 1), v = 13 + 7 * ((i * 0.37) % 1), born = 0.06 + 0.12 * ((i * 0.29) % 1), age = t - born, u = age / (0.6 - born)
    if (u <= 0) continue
    const d = v * age * (1 - 0.35 * age), r = wide * (0.25 + d * 0.34)
    const p = add(add(add(mouth, way, d), side, Math.cos(a) * r), up, Math.sin(a) * r - 3 * age * age)
    drip(p, add(add(mul(way, v), side, Math.cos(a) * wide * 4), up, Math.sin(a) * wide * 4 - 6 * age), 0.26 + 0.2 * ((i * 0.53) % 1), (1 - u) ** 0.6, 0.05)
  }
}
const MIST = hex(0xe6eefc), wet = hex(0x56688f), ice = hex(0x8fa6cf), shine = hex(0xd9e8fb)
let land: Site['land'] = () => 0
/** A puddle that lies as the ground lies. */
function puddle(s: Sink, at: V3, r: number, u: number): void {
  const y = (x: number, z: number, up: number): V3 => [at[0] + x, land(at[0] + x, at[2] + z) + up, at[2] + z]
  const n = 22, edge = (a: number): number => 0.94 + 0.09 * Math.sin(a * 2 + at[0]) + 0.05 * Math.sin(a * 3 + at[2])
  for (const [k, c, up, z0] of [[1, wet, 0.06, 0], [0.9, ice, 0.075, 0], [0.42, shine, 0.09, -0.3]] as const) for (let i = 0; i < n; i++) {
    const p = (j: number): V3 => {
      const a = ((j % n) / n) * 2 * Math.PI, q = r * k * u * edge(a)
      return y(Math.cos(a) * q + (k < 0.5 ? -0.25 * r : 0), Math.sin(a) * q * (k < 0.5 ? 0.34 : 0.86) + z0 * r, up)
    }
    s.room(3)
    for (const v of [y(k < 0.5 ? -0.25 * r : 0, z0 * r, up), p(i + 1), p(i)]) s.corner(v[0], v[1], v[2], 0, 1, 0, c, STUFF.gloss)
  }
}
/** Where it is now and how large, ears and all, as long as it is glad of somebody. */
export function faceOf(s: State): { at: V3; r: number } | null {
  const me = s.cast['heap.way.cloud'] as Me | undefined
  return me?.since ? { at: me.at, r: 2.8 } : null
}
export function raining(site: Site): void {
  land = site.land
  site.actor(cloud)
}
