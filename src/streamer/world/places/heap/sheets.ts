import { add, box, cross, hex, mul, Sink, stamp, turned, unit } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { carton, cartonSolid } from '../../../roll/props'
import { find } from '../../isle/finds'
import { say } from '../../ride'
import { RED, write } from '../../signs'
import { STUFF, type Actor, type Frame, type Site, type V3 } from '../../types'
import { crumpled } from './ball'
import { bear } from './shape'
import { beds } from './tape'

// Paper on the terrace. What one rolls into springs open, and one can read what was thrown away; after a minute it crumples up
// again. And a yellow note as large as a room, for whoever sits up there and throws.

const LINES = [['make it fun', 146, 28.6], ['make it more fun', 172, 27.4], ['undo undo', 196, 28.8], ['ok good. now delete it', 332, 29], ['make it fun', 44, 28.6]] as const
/** Ticks it lies open. */
const OPEN = 60 * 60, SPRINGS = 16
const WIDE = 4.4, LONG = 3.4
const white = hex(0xfaf7ee), blue = hex(0x9ab0c9), red = hex(0xf0a0a8), shade = hex(0xdedbe8), yellow = hex(0xffd94a), folded = hex(0xe8bb1e)

export interface Sheets { open: number[] }

/** Sets them down, and says where: x, z, and how much room each takes. */
export function sheets(site: Site): [number, number, number][] {
  const spots = LINES.map(([text, b, r]) => {
    const [x, , z] = bear(b, r, 0)
    return { text, at: [x, site.land(x, z), z] as V3, yaw: ((b + 200) * Math.PI) / 180 }
  })
  const made: Sink[] = []
  const sheet = (i: number): Sink => {
    if (!made[i]) draw((made[i] = new Sink()), spots[i]!.text, i)
    return made[i]!
  }
  const actor: Actor<Sheets> = {
    id: 'heap.sheets', at: [0, 40, 0], wakes: 70, seen: 130,
    begin: () => ({ open: LINES.map(() => 0) }),
    step(me, s) {
      const r = s.ride
      spots.forEach(({ at }, i) => {
        if (me.open[i]) {
          if (s.tick - me.open[i]! > OPEN) {
            me.open[i] = 0
            say(s, 'crrk', 1, at)
          }
          return
        }
        if (Math.abs(r.at[1] - at[1]) > 2 || s.held || s.fall) return
        const [dx, dz] = [r.at[0] - at[0], r.at[2] - at[2]]
        const far = Math.hypot(dx, dz)
        if (far > 2.2) return
        if (Math.abs(r.v) > 1.8) {
          me.open[i] = s.tick
          say(s, 'fwip', 2, at)
        } else if (far > 0.1) r.at = [at[0] + (dx / far) * 2.2, r.at[1], at[2] + (dz / far) * 2.2]
      })
    },
    draw(me, sink, s) {
      spots.forEach(({ at, yaw }, i) => {
        const age = me.open[i] ? s.tick - me.open[i]! : 0
        // It is drawn from farther off than `step` is asked: ridden away from, one lay open for ever and its ball grew over the whole sky.
        const u = !age ? 0 : clamp(Math.min(age / SPRINGS, (OPEN - age) / 12))
        if (u < 1) crumpled(sink, turned([at[0], at[1] + 1.25 * (1 - u), at[2]], yaw), 0.62 * (1 - u))
        if (u <= 0) return
        // Open, a little too far, and back.
        const k = u * (1 + 0.14 * Math.sin(u * Math.PI))
        stamp(sink, sheet(i), turned([at[0], at[1] + 0.03 + (1 - u) * 1.2, at[2]], yaw), [k, 1 + (1 - u) * 9, k])
      })
    },
  }
  site.actor(actor)

  // `aim better`, stuck to the basket's foot, so that one can read it from the clouds.
  const [x, , z] = bear(212, 27.6, 0)
  const f = turned([x, 40.05, z], (212 * Math.PI) / 180)
  site.draw((s) => {
    const p = (a: number, b: number, y: number): V3 => add(add(add(f.o, f.x, a), f.z, b), f.y, y)
    for (let i = 0; i < 6; i++) {
      // Its lower edge curls up.
      const [a, b] = [-3 + i, -2 + i]
      const [ya, yb] = [Math.max(0, i - 3) ** 2 * 0.09, Math.max(0, i - 2) ** 2 * 0.09]
      const n = unit([0, 1, 0])
      s.quad(p(-3, a, ya + 0.03), p(-3, b, yb + 0.03), p(3, b, yb + 0.03), p(3, a, ya + 0.03), n, i ? yellow : folded, STUFF.paper)
      s.quad(p(-3, a, ya), p(3, a, ya), p(3, b, yb), p(-3, b, yb), mul(n, -1), folded, STUFF.paper)
    }
    write(s, { o: p(0, -0.6, 0.06), x: f.x, y: mul(f.z, -1), z: f.y }, 'aim better', { high: 1.5, wide: 5.2, lines: 2, seed: 6, colour: RED })
  }, { seen: 200 })

  // Behind the folder's left eye: a carton, and on it somebody's tea.
  const boxAt = turned([-15, 16.9, 78], 0.2)
  site.draw(s => cartonSolid(s, boxAt), { solid: 'only', floor: 'card' })
  site.draw(s => carton(s, boxAt), { seen: 160 })
  find(site, 'teapot', -15, 78, { y: 16.9 + 1.9, abs: true })

  // The shelf beside the wide way: whoever is shot up here from the lot comes down on nine mattresses.
  // Three of them, those beside the road, have whoever is blown off it there (way/catchers.ts).
  beds(site, 63, -22.8, [[2, -5.6, 0, 0.2], [6.4, -3.6, 0, -0.1], [2.6, -0.6, 0.1, 0.1], [6.6, 0.8, 0, 0.2], [5.4, 4.6, 0, 0.05], [2.6, -1, 1.2, 0.7]])
  return [[x, z, 5], ...spots.map(({ at }): [number, number, number] => [at[0], at[2], 5])]
}

/** The three mattresses of the shelf that lie beside the road: east and south of its middle, how high, how turned. */
export const NEXT: readonly (readonly [number, number, number, number])[] = [[-3, -6.4, 0, 0.7], [-2, -1.6, 0, 0.3], [1.2, 3.6, 0, -0.2]]

/** 8.8 by 6.8 metres of squared paper on the ground, still full of creases. x to the right as one reads, z down. */
function draw(s: Sink, text: string, seed: number): void {
  const [nx, nz] = [7, 6]
  const dice = (i: number): number => {
    const v = Math.sin((i + seed * 57) * 91.7) * 43758.5
    return v - Math.floor(v)
  }
  const at = (i: number, j: number): V3 => [-WIDE + (2 * WIDE * i) / nx, 0.05 + 0.34 * dice(i * 9 + j) * (i === 0 || i === nx || j === 0 || j === nz ? 1.5 : 0.55), -LONG + (2 * LONG * j) / nz]
  const tri = (a: V3, b: V3, c: V3): void => {
    let n = unit(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]))
    if (n[1] < 0) n = mul(n, -1)
    s.room(3)
    for (const p of [a, b, c]) s.corner(p[0], p[1], p[2], n[0], n[1], n[2], (n[1] > 0.985 ? white : shade), STUFF.paper)
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
    if (dice(i * 31 + j * 7) > 0.5) {
      tri(a, d, c)
      tri(a, c, b)
    } else {
      tri(a, d, b)
      tri(b, d, c)
    }
  }
  const flat: Frame = { o: [0, 0.62, 0], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }
  for (let j = 0; j < 8; j++) box(s, turned([0, 0.5, -LONG + 0.9 + j * 0.8], 0),
    [WIDE - 0.25, 0.012, 0.022], blue, STUFF.paper)
  box(s, turned([-WIDE + 1, 0.5, 0], 0), [0.022, 0.012, LONG - 0.2], red, STUFF.paper)
  write(s, { ...flat, o: [0.35, 0.56, 0] }, text, { high: 1.9, wide: 6.9, tall: 5, lines: 3, seed: seed + 2, fat: 0.6 })
}
