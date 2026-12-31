import { box, dice, tube, turned, type RGB, type Ring, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { smoke } from '../../isle/pocket/smoke'
import type { Actor, Place, Prop, Site, State } from '../../types'
import { ALP } from '../stuff'

// STAND-IN (job bells) for the cellar and its door, which the place `yard` makes: as large as it will be, with the same three spots (bed, aisle, door), so that the first minute can be played. It goes as soon as that is there.

const X = [-18, 38] as const, Z = [-40, 47] as const, FLOOR = 22.4, MID = 14, HIGH = 19
const SHELF = { from: 6.4, deep: 3, up: 3.05, first: 0.75, rows: 6, each: 2.35 } as const
const LIME: RGB = [0.62, 0.6, 0.55], BOARD: RGB = [0.45, 0.33, 0.22]

/** The ground of the hut with the cellar in it: for its `land`. */
export const dug: NonNullable<Place['land']> = (x, z, y) => (x > X[0] - 3 && x < X[1] + 3 && z > Z[0] - 3 && z < 70 ? FLOOR : y)

const RIND: readonly RGB[] = [[0.72, 0.5, 0.2], [0.66, 0.4, 0.15], [0.74, 0.58, 0.3], [0.5, 0.31, 0.14], [0.62, 0.46, 0.27]]
/** One of those that lie there: rubbed for months, its edge round, a bloom on it. Its foot is in the origin. */
const wheel = (k: number, plain: boolean): ((s: Sink) => void) => (s) => {
  const r = 1.0, h = 0.52, segs = plain ? 14 : 30, ring = (y: number, a: number): Ring => ({ o: [0, y, 0], x: [1, 0, 0], z: [0, 0, 1], rx: a, rz: a })
  tube(s, (plain ? [[0, 0.95], [0.15, 1], [0.85, 1], [1, 0.95]] : [[0, 0.9], [0.04, 0.96], [0.14, 1], [0.35, 1.01], [0.65, 1.01], [0.86, 1], [0.96, 0.96], [1, 0.9]]).map(([y, a]) => ring(y! * h * 2, a! * r)), { c: RIND[k]!, stuff: ALP.skin, segs })
}
const wheels: readonly Prop[] = RIND.map((_, k): Prop => ({ id: `cellar.wheel${k}`, draw: wheel(k, false), far: wheel(k, true), solid: true, floor: 'cloth' }))

export function cellar(site: Site): void {
  const out = (x: number, y: number, z: number, a: number, b: number, c: number, tint: RGB, stuff: number) => (s: Sink) => box(s, turned([x, y, z], 0), [a, b, c], tint, stuff)
  // Floor, two walls, the end, and a vault of nine flat strips.
  site.draw(out(MID - 4, FLOOR - 0.25, 3.5, 28, 0.3, 43.5, [0.4, 0.37, 0.33], ALP.flag), { solid: true, floor: 'stone' })
  for (const x of X) site.draw(out(x, FLOOR + 6, 3.5, 0.8, 7, 44, LIME, ALP.wall), { solid: true, floor: 'stone' })
  site.draw(out(10, FLOOR + 10, Z[0], 29, 11, 0.8, LIME, ALP.wall), { solid: true, floor: 'stone' })
  site.draw((s) => {
    const n = 12, [cx, rx] = [10, 28], p = (i: number): V3 => { const a = Math.PI * (i / n); return [cx - Math.cos(a) * rx, FLOOR + 11 + Math.sin(a) * (HIGH - 11), 0] }
    for (let i = 0; i < n; i++) {
      const [a, b] = [p(i), p(i + 1)], nx = (b[1] - a[1]), ny = -(b[0] - a[0]), l = Math.hypot(nx, ny)
      s.quad([a[0], a[1], Z[0]], [b[0], b[1], Z[0]], [b[0], b[1], Z[1]], [a[0], a[1], Z[1]], [nx / l, ny / l, 0], LIME, ALP.wall)
      s.quad([a[0], a[1] + 1, Z[1]], [b[0], b[1] + 1, Z[1]], [b[0], b[1] + 1, Z[0]], [a[0], a[1] + 1, Z[0]], [-nx / l, -ny / l, 0], LIME, ALP.wall)
    }
  }, { solid: true, floor: 'stone' })
  // The front, with a hole for the door in it: nine wide and sixteen high.
  for (const [x, a] of [[(X[0] + 9.5) / 2, (9.5 - X[0]) / 2], [(18.5 + X[1]) / 2, (X[1] - 18.5) / 2]] as const) site.draw(out(x, FLOOR + 11, Z[1] + 1, a, 12, 1.6, LIME, ALP.wall), { solid: true, floor: 'stone' })
  site.draw(out(MID, FLOOR + 19.7, Z[1] + 1, 5, 3.6, 1.6, LIME, ALP.wall), { solid: true, floor: 'stone' })
  // Shelves on both sides of the aisle, and on them the cheeses: one gap, and that is his.
  let i = 0
  for (const side of [-1, 1]) for (let row = 0; row < SHELF.rows; row++) {
    const y = FLOOR + SHELF.first + row * SHELF.up, x = MID + side * (SHELF.from + SHELF.deep / 2)
    site.draw(out(x, y - 0.14, 0, SHELF.deep / 2, 0.14, 38, BOARD, ALP.board), { solid: true, floor: 'wood' })
    for (let z = -36; z < 38; z += SHELF.each) {
      const q = (n: number): number => dice(i * 17 + n)
      i++
      if (side < 0 && row === 0 && Math.abs(z - BED[1]) < 1.8) continue
      if (q(1) < 0.04) continue
      site.put(wheels[Math.floor(q(2) * wheels.length)]!, x + (q(3) - 0.5) * 0.3, z + (q(4) - 0.5) * 0.12, { y, abs: true, yaw: q(5) * 6, tint: [0.85 + q(6) * 0.25, 0.85 + q(6) * 0.25, 0.85 + q(6) * 0.25] })
    }
  }
  for (const side of [-1, 1]) for (let z = -38; z <= 38; z += 9.5) for (const d of [0.12, SHELF.deep - 0.12]) site.draw(out(MID + side * (SHELF.from + d), FLOOR + 9, z, 0.2, 9.2, 0.24, BOARD, ALP.beam), { solid: true, floor: 'wood' })
  site.spot('bed', MID - SHELF.from - 1.35, BED[1], 0, FLOOR + SHELF.first)
  site.spot('aisle', MID, -29, -Math.PI / 2, FLOOR + 0.05)
  site.spot('door', MID, Z[1] + 5, -Math.PI / 2, FLOOR)
  // Whoever only holds W comes out through the door, and to the first bell.
  site.way({ id: 'out', pull: 7, points: [[MID, FLOOR, -34], [MID, FLOOR, -10], [MID, FLOOR, 20], [MID, FLOOR, 50], [MID + 0.6, FLOOR, 66], [MID + 2, FLOOR, 84], [MID - 2, FLOOR, 93]] })
  site.actor(door)
}
const BED = [MID - SHELF.from - 1.4, -31.6] as const

/** It stands ajar, and gives when he comes. */
const AJAR = 0.44, HINGE: V3 = [18.4, FLOOR, Z[1] + 0.6]
const leaf = (open: number) => turned(HINGE, Math.PI + open)
interface Me { open: number; v: number; said: boolean }
const door: Actor<Me> = {
  id: 'standin.door', at: HINGE, wakes: 140, seen: 260,
  begin: () => ({ open: AJAR, v: 0, said: false }),
  step(me, s) {
    const near = Math.hypot(s.ride.at[0] - 14, s.ride.at[2] - HINGE[2]), goal = near < 9 || s.ride.at[2] > HINGE[2] - 2 ? 1.75 : AJAR
    me.v += ((goal - me.open) * 5 - me.v * 3.4) / 60
    me.open += me.v / 60
    if (goal > 1 && !me.said) { me.said = true; s.moments.push({ tick: s.tick, kind: 'creak', weight: 2, at: HINGE, power: 0.8 }) }
  },
  draw(me, sink, s: State) {
    const f = leaf(me.open)
    for (let k = 0; k < 3; k++) box(sink, { ...f, o: [f.o[0] + f.x[0] * (1.45 + k * 2.92), FLOOR + 8, f.o[2] + f.x[2] * (1.45 + k * 2.92)] }, [1.43, 7.9, 0.16], BOARD, ALP.board)
    for (const y of [3, 13]) box(sink, { ...f, o: [f.o[0] + f.x[0] * 4.4 + f.z[0] * 0.2, FLOOR + y, f.o[2] + f.x[2] * 4.4 + f.z[2] * 0.2] }, [4.2, 0.5, 0.12], BOARD, ALP.board)
    // Dust in the light that falls through the gap.
    if (s.ride.at[2] < 60 && s.ride.at[1] < 30) for (let i = 0; i < 46; i++) {
      const q = (n: number): number => dice(i * 7 + n), z = -34 + ((q(1) * 78 + s.tick * 0.004) % 78), y = FLOOR + 0.3 + q(2) * (1.6 + (z + 34) * 0.15), u = (47 - z) / 80, x = 9.9 + u * 3.4 + (q(3) - 0.5) * 1.1 + 0.25 * Math.sin(s.tick * 0.006 + i)
      smoke([x, y + 0.2 * Math.sin(s.tick * 0.01 + i * 2), z], 0.05 + q(4) * 0.05, [1, 0.9, 0.7], 0.2 + 0.3 * Math.abs(Math.sin(s.tick * 0.02 + i)), i)
    }
  },
  body: (me) => { const f = leaf(me.open); return [{ shape: 'box', f: { ...f, o: [f.o[0] + f.x[0] * 4.4, FLOOR + 8, f.o[2] + f.x[2] * 4.4] }, half: [4.3, 8, 0.2], floor: 'wood', gives: true }] },
}

