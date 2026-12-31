import { add, atIn, hex, mul, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, line } from '../../../roll/props/kit'
import { sized } from '../../cast/paint'
import { say } from '../../ride'
import { STUFF, type Actor, type Site, type State } from '../../types'

// Eleven seconds of road at the foot of the mountain, between the bottle and the box, on which nothing happened (a stranger, 2026-12-31). Somebody has thrown away his mousetraps there, and they are still
// set. Each of them hears him come and cannot wait: it goes off too early, every time by a little less; and the last one, the largest, has rusted. (Behind him nobody would see it: the
// eye is only six metres back.) They lean on the bank on the sunny side, where he is never in front of them: on the mountain's side a stranger had taken them for crates. Nobody is ever caught.

/** Round the middle of the map, as the road goes there: so far out, in degrees from east to south, from the bottle on. */
const OUT = 104.6, FROM = 146, STEP = -6.3, MANY = 7
/** Metres he has still to go when each of them snaps, the first and the last but one, and the rusty one; and how far off the road's middle he may be. */
const EARLY = [19, 13, 24] as const, ASIDE = 9
/** Of the one that has rusted: how much larger, and seconds in which its bar gets up, stands, and falls back. */
const OLD = 2.3, SLOW = [1.5, 0.55, 0.22] as const
/** They lean towards the road at least so far, in radians. */
const LEANS = 0.45
/** Up it goes, m/s, and is pulled down again. */
const HOP = 7.4, G = 17

const wood = hex(0xf0bf7c), steel = hex(0xb9c4d2), rust = hex(0x9a4a22), cheese = hex(0xffc62b), dark = hex(0x3a2a26), red = hex(0xd8202f)

interface TrapsMe {
  /** The ticks at which each went off, 0 for not yet; and how far he was from each a tick ago. */
  off: number[]
  far: number[]
}
interface Trap { f: Frame; size: number; at: V3; angle: number }

function draw(s: Sink, f: Frame, bar: number, old: boolean): void {
  const metal = old ? rust : steel
  block(s, { ...f, o: atIn(f, [0, 0.05, 0]) }, [0.85, 0.05, 0.42], old ? mul(wood, 0.62) : wood, 0.02, STUFF.wood)
  // Two rings of red, as they all have them.
  for (const x of [-0.62, -0.5]) block(s, { ...f, o: atIn(f, [x, 0.102, 0]) }, [0.02, 0.003, 0.34], red, 0, STUFF.flat)
  // The spring, wound round its axle.
  line(s, f, [0, 0.16, -0.4], [0, 0.16, 0.4], 0.035, metal, 6, STUFF.metal)
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) { const z = side * (0.12 + i * 0.05); line(s, f, [0, 0.16, z - 0.017], [0, 0.16, z + 0.017], 0.09, i % 2 ? mul(metal, 0.7) : metal, 8, STUFF.metal) }
  // What it is all about.
  block(s, { ...f, o: atIn(f, [0.42, 0.115, 0]) }, [0.15, 0.012, 0.13], dark, 0, STUFF.metal)
  block(s, { ...f, o: atIn(f, [0.42, 0.21, 0]) }, [0.11, 0.085, 0.1], old ? mul(cheese, 0.6) : cheese, 0.03, STUFF.gloss)
  // The bar: `bar` 1 is set and lies back, 0 has struck.
  const a = bar * Math.PI, p = (r: number, z: number): V3 => [Math.cos(a) * r, 0.16 + Math.sin(a) * r, z]
  for (const z of [-0.34, 0.34]) line(s, f, p(0, z), p(0.74, z), 0.032, metal, 6, STUFF.metal)
  line(s, f, p(0.74, -0.36), p(0.74, 0.36), 0.036, metal, 6, STUFF.metal)
}

/** How far back its bar is, `t` seconds after it went off. */
function barOf(t: number, old: boolean): number {
  if (t < 0) return 1
  if (!old) return Math.max(0, 1 - t / 0.05)
  const [ups, stands, falls] = SLOW
  if (t < ups) return 1 - 0.46 * (t / ups) + 0.012 * Math.sin(t * 40)
  if (t < ups + stands) return 0.54 + 0.02 * Math.sin(t * 26)
  const u = (t - ups - stands) / falls
  return u < 1 ? 0.54 + 0.46 * u * u : 1
}
/** How high it is thrown by itself, and how far it has turned over. */
function hop(t: number, i: number): { up: number; turn: number } {
  const v = HOP * (0.7 + 0.08 * i), long = (2 * v) / G, again = long * 0.34
  if (t < 0 || t > long + again) return { up: 0, turn: t < 0 ? 0 : 1 }
  if (t > long) { const u = t - long; return { up: Math.max(0, v * 0.34 * u - (G * u * u) / 2), turn: 1 } }
  return { up: v * t - (G * t * t) / 2, turn: t / long }
}

export function traps(site: Site): void {
  const all: Trap[] = Array.from({ length: MANY }, (_, i) => {
    const angle = ((FROM + STEP * i) * Math.PI) / 180, old = i === MANY - 1, out = OUT + (old ? 0.6 : i % 2 ? 0.1 : -0.15), [c, n] = [Math.cos(angle), Math.sin(angle)]
    const size = old ? OLD : 1.35, x = c * out, z = n * out, yaw = Math.PI - angle + 0.85 + ((i % 3) - 1) * 0.15, [cx, cz] = [Math.cos(yaw), -Math.sin(yaw)], half = 0.85 * size
    // Its cheese towards whoever comes, its other end up the slope: lying flat it is a plank, and nobody sees what it is.
    const foot = site.land(x + cx * half, z + cz * half), back = site.land(x - cx * half, z - cz * half), tilt = Math.min(0.75, Math.max(LEANS, Math.atan2(back - foot, half * 2))), [ct, st] = [Math.cos(tilt), Math.sin(tilt)]
    const at: V3 = [x, foot + st * half, z], f: Frame = { o: at, x: [cx * ct, -st, cz * ct], y: [cx * st, ct, cz * st], z: [-cz, 0, cx] }
    return { angle, at, size, f }
  })
  const mid = all[MANY >> 1]!.at
  site.actor<TrapsMe>({
    id: 'ring.traps', at: mid, wakes: 95, sudden: true,
    begin: () => ({ off: all.map(() => 0), far: all.map(() => 0) }),
    step(me, s) {
      const [x, , z] = s.fall?.him.at ?? s.ride.at, his = Math.atan2(z, x), far = Math.hypot(x, z)
      all.forEach((t, i) => {
        const along = Math.abs(t.angle - his) * OUT, old = i === MANY - 1, was = me.far[i]!
        me.far[i] = along
        // Set again as soon as nobody can see who does it.
        if (me.off[i] && s.tick - me.off[i]! > 300 && Math.hypot(x - t.at[0], z - t.at[2]) > 60) me.off[i] = 0
        const early = old ? EARLY[2] : EARLY[0] + ((EARLY[1] - EARLY[0]) * i) / (MANY - 2)
        if (me.off[i] || along > early || along >= was || Math.abs(far - OUT) > ASIDE) return
        me.off[i] = s.tick
        if (old) say(s, 'tugs', 1, t.at, 0.9, 'trap')
        else { say(s, 'snap', 1, t.at, 0.7 + i * 0.05, 'trap'); say(s, 'sproing', 1, t.at, 0.5, 'trap') }
      })
      const last = me.off[MANY - 1]!
      if (last && s.tick === last + Math.round((SLOW[0] + SLOW[1] + SLOW[2]) * 60)) say(s, 'tack', 1, all[MANY - 1]!.at, 0.7, 'trap')
    },
    draw(me, sink, s: State) {
      all.forEach(({ f, size }, i) => {
        const t = me.off[i] ? (s.tick - me.off[i]!) / 60 : -1, old = i === MANY - 1
        if (old) return draw(sink, sized(f, size), barOf(t, true), true)
        const { up, turn } = hop(t, i), a = turn * Math.PI * 2, [c, n] = [Math.cos(a), Math.sin(a)]
        // Over backwards, about its own middle.
        const g: Frame = turn > 0 && turn < 1 ? { o: [f.o[0], f.o[1] + up, f.o[2]], x: add(mul(f.x, c), f.y, n), y: add(mul(f.y, c), f.x, -n), z: f.z } : up ? { ...f, o: [f.o[0], f.o[1] + up, f.o[2]] } : f
        draw(sink, sized(g, size), barOf(t, false), false)
      })
    },
  } satisfies Actor<TrapsMe>)
}
