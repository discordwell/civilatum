import { add, atIn, dirIn, type Frame } from '../../../deadwatch/ending/mesh'
import { DT } from '../../ride/tuning'
import type { Peg } from './run'

// Four wooden pegs from chat. On the river they are the only thing that keeps the wagon upright: they run to the side
// one steers to and hang out over it.

/** One across from side to side: per second. And how much of him counts as weight. */
const RUN = 5.2
const WEIGHT = 0.15
/** He himself, on the box. */
const HIM = 0.4
/** The canvas is a half barrel: round this height, this far out. */
const ROOF = { y: 2.62, r: 2.42 }

export const newPeg = (who: number, i: number): Peg => ({ who, where: 'roof', z: i % 2 ? 0.4 : -0.4, h: 0, v: 0, slow: 0, to: 0, d: 0, u: 0, fish: 0, wet: 0 })
export const aboard = (pegs: readonly Peg[]): Peg[] => pegs.filter((p) => p.where === 'roof')
const rest = (i: number, n: number): number => (n === 1 ? 0 : n === 3 ? (i - 1) * 0.42 : i % 2 ? 0.4 : -0.4)

/** Everybody to that side, but for one who hangs in the air (`frozen`). Returns how much weight is there: -1 all of it on the left. */
export function crew(pegs: readonly Peg[], key: number, frozen?: number): number {
  const on = aboard(pegs)
  let pull = key * HIM
  on.forEach((p, i) => {
    if (p.who === frozen) return void (pull += p.z * WEIGHT)
    const to = key || rest(i, on.length)
    if (to !== p.to) {
      p.to = to
      // One of them always hears it last.
      p.slow = key ? [2, 5, 3, 11][p.who % 4]! : 6 + 3 * i
    }
    if (p.slow > 0) p.slow--
    else {
      const off = p.to - p.z
      p.z += Math.sign(off) * Math.min(Math.abs(off), RUN * DT)
    }
    if (p.h > 0 || p.v > 0) {
      p.v -= 14 * DT
      p.h = Math.max(0, p.h + p.v * DT)
      if (!p.h) p.v = 0
    }
    p.wet = Math.max(0, p.wet - 1)
    pull += p.z * WEIGHT
  })
  return pull
}

/** Thrown up off the roof, so many metres. */
export function toss(pegs: readonly Peg[], high: number): void {
  aboard(pegs).forEach((p, i) => { p.v = Math.max(p.v, Math.sqrt(28 * high) * (0.85 + 0.1 * ((p.who * 7 + i) % 4))) })
}

/** Where they stand along the roof: two behind Greg and two before him; hanging out, in a row. `room`: 1, they have moved up for him. */
const SLOTS = [-4.35, -3.5, 1.35, 2.2], ROW = [-3.9, -2.1, -0.3, 1.5]
/** And as long as nobody sits between them. */
const ALONE = [-4.1, -2.7, -1.2, 0.3]

/** His feet on the canvas, y out of it. `sag` is how far it hangs in the middle. */
export function pegFrame(wagon: Frame, p: Peg, i: number, a: number, room: number): Frame {
  const out = Math.abs(p.z)
  const u = Math.max(0, (out - 0.4) / 0.6)
  const alone = ALONE[i]! + (SLOTS[i]! - ALONE[i]!) * room
  const x = alone + (ROW[i]! - alone) * u * u * (3 - 2 * u)
  const at = p.z * 1.42
  const [s, c] = [Math.sin(at), Math.cos(at)]
  const o = atIn(wagon, [x, ROOF.y + ROOF.r * c, ROOF.r * s * 0.9])
  // He stands as upright as he can as long as he is on top.
  const lean = at - a * (1 - out) * 0.8
  const y = dirIn(wagon, [0, Math.cos(lean), Math.sin(lean)]), z = dirIn(wagon, [0, -Math.sin(lean), Math.cos(lean)])
  return { o: add(o, [0, 1, 0], p.h), x: wagon.x, y, z }
}
