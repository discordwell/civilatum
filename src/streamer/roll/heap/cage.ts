import { along, hex, len, sub, tube, type Ring, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF } from '../../world/types'
import { TAU } from '../math'
import { spotAt } from '../model'
import { Distant } from '../props/kit'

// The wastebasket goes on: from its low rim (props/heap.ts wastebasket) the wires go up round the whole climb, wider and wider, and only the tower looks out over
// the top. The sun comes in through them. Those between him and whoever looks are not in the picture (draw/surface.ts, `wire`), but they throw their shadows.

/** Its lower end and its upper one: metres from the axis, and how high. */
const LOW = { r: 22, y: -0.95 }, HIGH = { r: 27.6, y: 19.6 }
/** Wires each way, how far round each goes, and its parts. */
const WIRES = 34, TURN = 1.18, PARTS = 9
const steel = hex(0x8c98ae), dark = hex(0x5a6780), rim = hex(0x7d8aa6)
/** So many pieces round, so that only those in sight are drawn. */
export const SIDES = 8
/** Where he comes in somebody has cut the wires and bent a ring round the hole. */
const GATE = { at: [-13.2, 2.5, 18] as V3, r: 4 }

/** At first they stand out a little: on the low rim somebody rolls round like a coin (world/places/heap/down.ts), and he has to have room. */
const at = (u: number, a: number): V3 => spotAt([a, LOW.r + (HIGH.r - LOW.r) * u + 1.5 * (1 - Math.exp(-u * 26)) * (1 - u), LOW.y + (HIGH.y - LOW.y) * u])
/** Where each wire has its joints, from the rim on. */
const JOINTS = [0, 0.03, 0.09, ...Array.from({ length: PARTS - 1 }, (_, i) => 0.09 + (0.91 * (i + 1)) / (PARTS - 1))]

/** One side of it. */
export function cage(m: Sink, side: number) {
  const far = m instanceof Distant
  const mine = (a: number) => Math.floor((((a / TAU) % 1) + 1) % 1 * SIDES) === side
  for (let j = 0; j < WIRES; j++) for (const way of [-1, 1]) {
    const p = (u: number) => at(u, (j / WIRES) * TAU + way * u * TURN)
    for (let k = 1; k < JOINTS.length; k++) {
      const [from, to] = [JOINTS[k - 1], JOINTS[k]], half = (from + to) / 2
      const a = (j / WIRES) * TAU + way * half * TURN
      if (!mine(a) || Math.min(...[from, half, to].map((u) => len(sub(p(u), GATE.at)))) < GATE.r) continue
      tube(m, along([p(from), p(to)], () => 0.155, [Math.sin(a), 0, Math.cos(a)]), { c: way > 0 ? steel : dark, segs: far ? 3 : 6, caps: false, stuff: STUFF.wire })
    }
  }
  const [gx, gy, gz] = GATE.at, in_ = Math.atan2(gx, gz)
  if (mine(in_)) {
    // It leans out as the wires do.
    const round = Array.from({ length: 25 }, (_, i): V3 => {
      const [c, h] = [Math.cos((i / 24) * TAU) * GATE.r, Math.sin((i / 24) * TAU) * GATE.r], out = 0.27 * h
      return [gx + Math.cos(in_) * c + Math.sin(in_) * out, gy + h, gz - Math.sin(in_) * c + Math.cos(in_) * out]
    })
    tube(m, along(round, () => 0.17, [Math.sin(in_), 0, Math.cos(in_)]), { c: steel, segs: 7, caps: false, stuff: STUFF.wire })
  }
  // The rim is a tube one could lie in, and half way up a hoop holds them together.
  for (const [u, r] of [[1, 0.62], [0.5, 0.21]]) {
    const n = far ? 6 : 12
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => ((side + k / n) / SIDES) * TAU)
      const ring = (t: number): Ring => ({ o: at(u, t), x: [0, 1, 0], z: [Math.sin(t), 0, Math.cos(t)], rx: r, rz: r })
      tube(m, [ring(a), ring(b)], { c: rim, segs: far ? 5 : 10, caps: false, stuff: STUFF.wire })
    }
  }
}
