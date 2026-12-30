import { along, dice, hex, tube, turned, WORLD, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { puff, sides } from '../../../roll/props/kit'
import { say } from '../../ride'
import { smalls } from '../../things/small'
import { STUFF, type Actor, type Many, type Prop, type Site } from '../../types'
import { at, part, put } from './bake'
import { down } from './ground'
import { gustAt } from './wind'

// What rolls through every street in the west, when somebody has not swept for a while: a dust bunny. Hair, lint, a paper clip. The wind
// drives them from the west to the east; whoever runs into one gives it a push.

const lint = [0xb7a79c, 0xa18f8c, 0xc9b9a4, 0x8f7f86].map(hex)
const R = 0.62
const BUNNY: Prop = {
  id: 'dust bunny', seen: 190, plain: 34,
  draw(s) {
    for (let i = 0; i < 30; i++) {
      // Each hair goes most of the way round, on a circle of its own.
      const [a, b, r] = [dice(i) * 6.28, dice(i + 0.3) * 3.14, R * (0.72 + dice(i + 0.6) * 0.42)]
      const x: V3 = [Math.cos(a), 0, Math.sin(a)], y: V3 = [-Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]
      const from = dice(i + 0.8) * 6.28, long = 2.6 + dice(i + 0.9) * 2.4
      const all = Array.from({ length: 9 }, (_, k): V3 => { const t = from + (k / 8) * long, w = r * (1 + 0.1 * Math.sin(k * 2.1 + i)); return [0, 1, 2].map((q) => (x[q]! * Math.cos(t) + y[q]! * Math.sin(t)) * w) as unknown as V3 })
      tube(s, along(all, () => 0.012 + dice(i + 0.2) * 0.012, [0.3, 1, 0.2]), { c: lint[i % 4]!, segs: 3 })
    }
    body(s, 12)
    put(s, part('clip', (q) => smalls.paperClip!.draw(q)), at(WORLD, [0.1, R * 0.86, 0.12], 0.8, 0.5, 0.3))
  },
  far: (s) => body(s, 7),
}
/** It is called a bunny, and so it has ears. */
function body(s: Sink, n: number): void {
  puff(s, WORLD, [R * 0.8, R * 0.76, R * 0.82], lint[1]!, n, STUFF.fur)
  for (let i = 0; i < 5; i++) { const a = i * 2.4; puff(s, at(WORLD, [Math.cos(a) * R * 0.5, Math.sin(i * 1.7) * R * 0.5, Math.sin(a) * R * 0.5]), [R * 0.42, R * 0.4, R * 0.42], lint[i % 4]!, Math.max(5, n - 4), STUFF.fur) }
  for (const k of sides) puff(s, at(WORLD, [0, R * 1.02, k * 0.2], 0, k * 0.24), [0.07, 0.34, 0.1], lint[2]!, Math.max(5, n - 4), STUFF.fur)
}

interface Bunny { /** Metres down its way, how far beside it, and up. */ u: number; v: number; y: number; vu: number; vv: number; vy: number; roll: number; hit: number }
interface LintMe { all: Bunny[] }
/** Through the street, and over the prairie to the south of it: where each way lies, from its east end. */
const WAYS: readonly { long: number; at: (u: number, v: number) => { x: number; z: number; yaw: number } }[] = [
  // Out of the west through the gate and the shed with the hats, up the street and away through the folder.
  { long: 66, at: (u, v) => down(u, v + (u > 44 ? -3 : u > 30 ? -5.1 : u > 18 ? -5.1 + ((30 - u) / 12) * 4 : -1.1)) },
  { long: 70, at: (u, v) => ({ x: -146 - u, z: 122 + Math.sin(u * 0.09) * 4 + v, yaw: Math.PI }) },
  { long: 84, at: (u, v) => ({ x: -140 - u, z: 140 + Math.sin(u * 0.07 + 2) * 6 + v, yaw: Math.PI }) },
]
const EACH = [0, 0, 1, 1, 2] as const

export function lints(site: Site): void {
  const place = new Float32Array(EACH.length * 12)
  const lie = (b: Bunny, i: number): { p: V3; yaw: number } => {
    const { x, z, yaw } = WAYS[EACH[i]!]!.at(b.u, b.v)
    return { p: [x, (site.land(x, z) || 0) + R * 0.92 + b.y, z], yaw }
  }
  const actor: Actor<LintMe> = {
    id: 'trail.lint', at: [-190, 8, 104], wakes: 130, seen: 200,
    begin: () => ({ all: EACH.map((w, i) => ({ u: (WAYS[w]!.long * ((i * 0.37 + 0.55) % 1)), v: 0, y: 0, vu: -2, vv: 0, vy: 0, roll: i, hit: -1e6 })) }),
    step(me, s) {
      const t = s.tick / 60
      me.all.forEach((b, i) => {
        const { p, yaw } = lie(b, i)
        const wind = gustAt(t, s.seed, p[0])[0]
        // The wind goes towards the way's beginning.
        const want = -1.7 - Math.sin(t * 0.7 + i * 2) * 0.9 - wind * 1.1
        b.vu += (want - b.vu) * (wind ? 0.08 : 0.018)
        b.vv += (-b.v * 0.7 - b.vv * 0.9) / 60
        b.vy -= 9 / 60
        b.u += b.vu / 60
        b.v += b.vv / 60
        b.y += b.vy / 60
        b.roll += b.vu / R / 60
        if (b.y < 0) {
          b.y = 0
          // It is as light as nothing, and hops over every stone.
          b.vy = b.vy < -1 ? -b.vy * 0.55 : Math.abs(b.vu) > 2.2 && (s.tick + i * 13) % 41 === 0 ? 1.6 + wind * 0.35 : 0
        }
        if (b.u < -3) Object.assign(b, { u: WAYS[EACH[i]!]!.long, v: 0, vv: 0 })
        if (b.u > WAYS[EACH[i]!]!.long + 6) b.u = WAYS[EACH[i]!]!.long + 6
        const r = s.ride, [dx, dz] = [p[0] - r.at[0], p[2] - r.at[2]]
        if (s.fall || s.tick - b.hit < 24 || Math.hypot(dx, dz) > 1.5 || Math.abs(p[1] - r.at[1] - 0.6) > 1.6) return
        b.hit = s.tick
        const fast = Math.abs(r.v) + 1.5, way = Math.cos(r.yaw) * Math.sign(r.v), across = -Math.sin(r.yaw) * Math.sign(r.v)
        const [c, n] = [Math.cos(yaw), -Math.sin(yaw)]
        b.vu = (way * c + across * n) * fast * 1.25
        b.vv = (across * c - way * n) * -fast * 0.9 + (dz * c - dx * n) * -1.5
        b.vy = 3 + fast * 0.35
        say(s, 'sack', 1, p, 0.5, 'lint')
      })
    },
    copies(me): readonly Many[] {
      me.all.forEach((b, i) => {
        const { p, yaw } = lie(b, i), g = at(turned(p, yaw), [0, 0, 0], i * 0.8, 0, -b.roll)
        place.set([...g.o, ...g.x, ...g.y, ...g.z], i * 12)
      })
      return [{ prop: BUNNY, at: place, n: EACH.length }]
    },
    draw() {},
  }
  site.actor(actor)
}
