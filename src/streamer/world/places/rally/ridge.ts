import { add, box, cross, mul, turned, unit, within, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { find } from '../../isle/finds'
import { lineOf, onLine } from '../../ride/rails'
import { mouths } from '../../isle/mouth'
import { pitOf } from './pit'
import { tow } from './tow'
import { sign } from '../../signs'
import { STUFF, type Rail, type Site } from '../../types'
import { FOOT, GIANT, LONG, radiusAt, RUBBER } from './giant'
import { CARPARK } from './land'

// The hard one: up a plank onto the tip of the giant cone, forty metres along its back, which is round under the wheel, a
// jump onto the edge of its black foot, and along that, twenty metres over the road, to the crown. Down goes a slide.
// Whoever would rather hold on to something takes the tow (tow.ts).

const PLANK: readonly RGB[] = [[0.91, 0.6, 0.3], [0.85, 0.53, 0.25], [0.94, 0.67, 0.36]]
const BEAM: RGB = [0.56, 0.29, 0.2], BLUE: RGB = [0.14, 0.45, 0.87], CREAM: RGB = [1, 0.96, 0.843]

/** A point on the back of the cone, `along` metres from its mouth. */
export const ridgeAt = (along: number, over = 0): V3 => add(add(GIANT.o, GIANT.x, along), GIANT.y, radiusAt(along) + RUBBER + over)
/** The top edge of the foot, `side` metres to the right as one drives in: the east end is the left one. */
export const footAt = (side: number, over = 0): V3 => {
  const f = unit([GIANT.x[0], 0, GIANT.x[2]])
  return add(add(add(GIANT.o, GIANT.z, side), f, -FOOT.thick / 2), [0, 1, 0], FOOT.half + over)
}

export function buildRidge(site: Site): void {
  // The plank, from the shoulder of the hill, and a platform on the tip.
  const top = ridgeAt(LONG - 1.9)
  // Level, and flush with the back of the cone where he rolls on.
  const deck = ridgeAt(LONG - 1.9 - DECK)[1] + 0.02
  const from: V3 = [220.5, site.land(220.5, 82) - 0.05, 82]
  const to: V3 = [top[0] - 3.4, deck, top[2]]
  const way = Math.atan2(from[2] - to[2], to[0] - from[0])
  const long = Math.hypot(to[0] - from[0], to[2] - from[2]), rise = Math.atan2(to[1] - from[1], long)
  site.draw((s) => {
    const n = 16
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const p: V3 = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u - 0.1, from[2] + (to[2] - from[2]) * u]
      box(s, turned(p, way, 0, rise), [Math.hypot(long, to[1] - from[1]) / n / 2 - 0.02, 0.1, 1.2 + (i % 3) * 0.04], PLANK[i % 3], STUFF.wood)
    }
    // It rests on the cone: a platform as wide as a wheel can turn on.
    // Longer to the west, where he comes from: he has to turn on it.
    box(s, turned([top[0] - 0.9, deck - 0.07, top[2]], GIANT_YAW), [DECK, 0.07, 2.7], PLANK[2], STUFF.wood)
    // Two short legs on the round of the cone, to both sides.
    const low = ridgeAt(LONG - 1.9 + DECK - 0.3)
    for (const z of [-1.7, 1.7]) box(s, turned([low[0] + GIANT.z[0] * z, (low[1] - 0.3 + deck) / 2, low[2] + GIANT.z[2] * z], GIANT_YAW), [0.12, (deck - low[1] + 0.3) / 2, 0.12], BEAM, STUFF.wood)
  }, { solid: true, floor: 'wood', seen: 260 })
  site.draw((s) => {
    for (let i = 1; i < 4; i++) {
      const u = i / 4
      const p: V3 = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u]
      const low = site.land(p[0], p[2])
      if (p[1] - low > 0.5) box(s, turned([p[0], (p[1] + low) / 2 - 0.3, p[2]], way), [0.14, (p[1] - low) / 2 + 0.1, 0.7], BEAM, STUFF.wood)
    }
  }, { solid: true, floor: 'wood', seen: 260 })

  foot(site, from, way, rise)
  mouths(site, 'rally.ridge.mouths', [{ at: from, yaw: way, seen: [from[0] + 3 * Math.cos(way), from[1], from[2] - 3 * Math.sin(way)], deep: 27, run: 5, most: 7 }, { at: [from[0] + 6 * Math.cos(way), from[1] + 2, from[2] - 6 * Math.sin(way)], yaw: way, seen: [from[0] + 3 * Math.cos(way), from[1], from[2] - 3 * Math.sin(way)], deep: 27, run: 4.5, most: 7 }],
    // It lies right behind the box, and whoever is on his way there means that.
    (s) => { const left = pitOf(s)?.to ?? null; return left === null || left <= 0 })
  site.way({ id: 'up', pull: 3.4, points: [[from[0] - 2 * Math.cos(way), from[1], from[2] + 2 * Math.sin(way)], from, to, [top[0], deck, top[2]]] })

  // Where he comes down on the edge of the foot there is a shelf with a board before it, over the road: he has to stop and turn.
  site.draw((s) => {
    const f = turned(footAt(0), GIANT_YAW)
    box(s, within(f, turned([-1.35, -0.04, -1.5], 0)), [2.15, 0.07, 3.6], PLANK[2], STUFF.wood)
    box(s, within(f, turned([-3.45, 0.62, -1.5], 0)), [0.07, 0.42, 3.6], PLANK[0], STUFF.wood)
    for (const z of [-4.9, -1.7, 1.7]) {
      box(s, within(f, turned([-3.4, 0.4, z], 0)), [0.1, 0.62, 0.1], BEAM, STUFF.wood)
      box(s, within(f, turned([-2, -0.9, z], 0, 0, -0.7)), [1.5, 0.09, 0.09], BEAM, STUFF.wood)
    }
  }, { solid: true, floor: 'wood', seen: 260 })

  const c = footAt(-9.6)
  find(site, 'crown', c[0], c[2], { y: c[1], abs: true })

  const out = mul(GIANT.z, -1)
  const e = footAt(-FOOT.half - 0.1, 0.02)
  const at = (d: number, y: number, south = 0): V3 => [e[0] + out[0] * d, y, e[2] + out[2] * d + south]
  const rail: Rail = {
    id: 'rally.slide', kind: 'slide', reach: 2.1, wide: 0.7,
    points: [e, at(2.2, e[1] - 0.7), at(7, e[1] - 5.4), at(12.5, e[1] - 11.8), at(17.5, e[1] - 17.6, 0.6), at(21.6, e[1] - 21.6, 3), at(23.6, CARPARK.y + 0.4, 6.5), at(23.8, CARPARK.y + 0.1, 10)],
  }
  site.rail(rail)
  // Up there without falling off it once: from the platform along the back of the cone to the shelf, then on one's own feet along the edge, past the crown, and down.
  const back = (along: number, y: number): V3 => { const p = ridgeAt(along); return [p[0], p[1] + y, p[2]] }
  tow(site, [from, to], [[to[0], deck + 0.03, to[2] - 0.2], [top[0] - 0.3, deck + 0.4, top[2] - 1.9], back(33, 0.35), back(24, 0.5), back(15, 0.7), [248.4, 31.7, 59.5], [248.2, 34.7, 53.8], [249.5, 35.2, 51.3], [252.4, 34.9, 51]], rail)
  site.way({ id: 'edge', pull: 2.6, points: [[250.4, 34.8, 50.8], footAt(-4), footAt(-FOOT.half), at(3, e[1] - 0.8)] })
  const line = lineOf(rail)
  site.draw((s) => {
    const cut = (d: number): V3[] => {
      const { at: p, go } = onLine(line, d)
      const r = unit(cross(go, [0, 1, 0])), up = cross(r, go)
      return [[-1.5, 0.75], [-1.35, 0.72], [-0.95, 0.08], [0, -0.04], [0.95, 0.08], [1.35, 0.72], [1.5, 0.75]].map(([x, y]) => add(add(p, r, x), up, y))
    }
    const n = Math.round(line.long / 1.1)
    let a = cut(0)
    for (let i = 1; i <= n; i++) {
      const b = cut((line.long * i) / n)
      for (let k = 0; k < 6; k++) {
        const m = unit(cross([b[k][0] - a[k][0], b[k][1] - a[k][1], b[k][2] - a[k][2]], [a[k + 1][0] - a[k][0], a[k + 1][1] - a[k][1], a[k + 1][2] - a[k][2]]))
        const nrm = m[1] < 0 ? mul(m, -1) : m
        s.quad(a[k], a[k + 1], b[k + 1], b[k], nrm, k === 0 || k === 5 ? CREAM : BLUE, STUFF.gloss)
      }
      a = b
    }
    legs(s, site, line)
  }, { seen: 500 })
}
/** A wide foot: it takes whoever comes from either side, and a board says what there is up there. */
function foot(site: Site, from: V3, way: number, rise: number): void {
  const [c, n] = [Math.cos(way), -Math.sin(way)], long = 7, out = 3.4
  const at = (d: number, side: number, up: number): V3 => { const x = from[0] + c * d - n * side, z = from[2] + n * d + c * side; return [x, up, z] }
  site.draw((s) => {
    const N = 7, high = (d: number): number => from[1] + Math.tan(rise) * d
    for (let i = 0; i < N; i++) for (const k of [-1, 1]) {
      const [a, b] = [(long * i) / N, (long * (i + 1)) / N], w = (d: number): number => 1.15 + out * (1 - 0.35 * (d / long))
      const low = (d: number): number => { const p = at(d, k * w(d), 0); return site.land(p[0], p[2]) - 0.04 }
      const [p, q, r, t] = [at(a, k * 1.1, high(a)), at(b, k * 1.1, high(b)), at(b, k * w(b), low(b)), at(a, k * w(a), low(a))]
      const up = unit(cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [t[0] - p[0], t[1] - p[1], t[2] - p[2]])), nrm = up[1] < 0 ? mul(up, -1) : up
      s.quad(p, q, r, t, nrm, PLANK[(i + 1) % 3]!, STUFF.wood)
      if (i === N - 1) s.quad(q, r, [r[0], r[1] - 0.6, r[2]], [q[0], r[1] - 0.6, q[2]], [c, 0, n], BEAM, STUFF.wood)
    }
  }, { solid: true, floor: 'wood', seen: 260 })
  const post = at(-1.2, 5.6, 0)
  sign(site, 'slide', 'arrow', post[0], post[2], { yaw: way + Math.PI - 0.5, high: 0.8 })
}

/** Half the length of the platform. */
const DECK = 1.7
const GIANT_YAW = Math.atan2(-GIANT.x[2], GIANT.x[0])

function legs(s: Sink, site: Site, line: ReturnType<typeof lineOf>): void {
  for (let d = 6; d < line.long - 5; d += 6.5) {
    const { at, go } = onLine(line, d)
    const low = site.land(at[0], at[2])
    if (at[1] - low < 1) continue
    const f: Frame = turned([at[0], (at[1] + low) / 2 - 0.3, at[2]], Math.atan2(-go[2], go[0]))
    for (const k of [-1, 1]) box(s, { ...f, o: add(f.o, f.z, k * 0.9) }, [0.09, (at[1] - low) / 2 + 0.2, 0.09], [0.6, 0.69, 0.79], STUFF.metal)
    box(s, { ...f, o: [at[0], at[1] - 0.35, at[2]] }, [0.09, 0.09, 1], [0.6, 0.69, 0.79], STUFF.metal)
  }
}
