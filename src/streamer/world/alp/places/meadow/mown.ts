import { add, clamp, dice, mix3, sub, unit, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Site } from '../../../types'
import { between, each, GREY, hewn, HONEY, once, pole, SILVER } from '../hut/timber'
import { chute, cock, rack, row, stands } from './hay'
import { CHUTE, COCK, PLANK, RACKS } from './plan'

// The mown side: hay in rows and on racks, and the ride over the highest of them: up a plank from the hill, along its ridge, down the hay and out onto the round where it falls away to the mill.

/** How the rows lie: along the hill, as somebody has gone to and fro with a scythe; they bend round what stands there. */
const ROWS: readonly (readonly (readonly [x: number, z: number])[])[] = [
  [[42, -178], [54, -176.5], [66, -178], [78, -176], [89, -177]],
  [[74, -147], [80, -143.5], [89, -145]],
  [[34, -158], [40, -155.5], [46, -156.5]],
  [[36, -149], [39, -144], [37, -140]],
  [[64, -150], [70, -147], [72, -141]],
  [[8, -196.8], [6, -205], [9, -213], [15, -219], [16, -228]],
  [[50, -228], [57, -222], [62, -212], [63, -203]],
  [[56, -236], [48, -241], [38, -243.5], [26, -243]],
  [[-1, -204], [1, -212], [3, -222], [8, -232]],
  [[78, -200], [82, -208], [84, -219], [82, -231], [78, -240]],
]
/** How high the hay of the rows lies at a point, for whoever rolls through it (answers.ts). */
export function hayAt(x: number, z: number): number {
  let near = Infinity
  for (const line of ROWS) for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1]!, line[i]!], [dx, dz] = [bx - ax, bz - az], u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))
    near = Math.min(near, Math.hypot(ax + dx * u - x, az + dz * u - z))
  }
  return near > 1.9 ? 0 : 0.95 * (1 - (near / 1.9) ** 2)
}
const OF_HIGH = RACKS.find((r) => r.id === 'high')!

export function* mownSide(site: Site): Generator<void> {
  for (const [i, r] of RACKS.entries()) {
    rack(site, r, i + 3)
    yield
  }
  for (const [i, line] of ROWS.entries()) {
    row(site, String(i), line, i + 20)
    yield
  }
  cock(site, 'greg', COCK[0], COCK[1], 5.2, 4.6, 5)
  cock(site, 'low', 44, -168, 4.2, 3.7, 9)
  yield
  over(site)
}

/** Up, along and down. */
function over(site: Site): void {
  const { ridge: [north, south] } = stands(site, OF_HIGH), along = unit(sub(south, north)), top = 1.55
  const [x, z] = PLANK.from, foot: V3 = [x, site.land(x, z) - 0.42, z], head = add(add(north, along, -0.7), [0, top - 0.15, 0]), { f, half, yaw, roll } = between(foot, head)
  // Two boards beside each other, one a little longer than the other, with slats nailed across; under their middle a trestle.
  const boards = (s: Sink): void => { for (const k of [-1, 1]) hewn(s, { ...f, o: add(add(f.o, f.z, k * (PLANK.wide / 2 + 0.03)), f.x, k * 0.5) }, { half: [half, 0.2, PLANK.wide / 2], c: each(k > 0 ? SILVER : GREY, 7 + k, 0.1), seed: 31 + k, e: 0.08, bow: -0.55, every: 2.6, rough: 0.03 }) }
  once(site, 'plank', f.o, yaw, roll, (s) => {
    boards(s)
    for (let d = -half + 4.4, i = 0; d < half - 1; d += 2.1 + 0.5 * dice(i), i++) hewn(s, { o: add(add(f.o, f.x, d), f.y, 0.24 - 0.55 * (1 - (d / half) ** 2)), x: f.z, y: f.y, z: [-f.x[0], -f.x[1], -f.x[2]] }, { half: [PLANK.wide * (0.86 + 0.1 * dice(i + 3)), 0.07, 0.17], c: each(HONEY, i + 40), seed: i + 50, e: 0.03, rough: 0.02, every: 9 })
  }, { floor: 'wood', solid: (s) => { boards(s); s.room(6); const g = (x: number, k: number): V3 => add(add(add(f.o, f.x, x), f.z, k * 0.2), f.y, 0.19 - 0.55 * (1 - (x / half) ** 2)); for (let i = 0; i < 10; i++) { const [a, b] = [(i / 5 - 1) * half, ((i + 1) / 5 - 1) * half]; s.quad(g(a, 1), g(b, 1), g(b, -1), g(a, -1), f.y, GREY, 0) } }, seen: 520 })
  const mid = mix3(foot, head, 0.55), low = site.land(mid[0], mid[2]), side = f.z
  once(site, 'trestle', [mid[0], low, mid[2]], yaw, 0, (s) => {
    for (const k of [-1, 1]) for (const e of [-1, 1]) { const g = between(add(add([mid[0], low - 0.5, mid[2]], side, k * 2.5), along, e * 1.5), add(add(mid, side, k * 1.1), [0, -0.9, 0])); pole(s, g.f, { half: g.half, r: [0.34, 0.26], c: each(GREY, k * 3 + e), seed: 60 + k * 3 + e, sides: 7, crook: 0.2, knots: 2 }) }
    const g = between(add(add(mid, side, -2.1), [0, -0.85, 0]), add(add(mid, side, 2.1), [0, -0.85, 0]))
    pole(s, g.f, { half: g.half, r: [0.36, 0.34], c: each(HONEY, 3), seed: 71, sides: 8, crook: 0.1, knots: 1 })
  }, { floor: 'wood', solid: true, seen: 420 })
  const crest: V3[] = [0, 0.25, 0.5, 0.75, 1].map((u) => add(mix3(north, south, u), [0, top, 0]))
  site.way({ id: 'rack', pull: 3.2, points: [add([x, site.land(x, z), z], unit(sub(head, foot)), -2.4), mix3(foot, head, 0.5), ...crest] })
  const line = CHUTE.map(([a, up, b], i): V3 => i < 2 ? add(add(south, along, i * 2.6 - 1.4), [0, top - 0.12 - i * i * 1.1, 0]) : [a, site.land(a, b) + up, b])
  chute(site, line, 77)
  site.rail({ id: 'meadow.hay', kind: 'slide', reach: 2.6, keen: 0, wide: 0.9, floor: 'cloth', points: line.map((p) => add(p, [0, 0.12, 0])) })
  site.spot('plank', x - 4.6, z - 3.6, -0.66)
  site.spot('ridge', north[0], north[2], OF_HIGH.yaw, north[1] + top)
}
