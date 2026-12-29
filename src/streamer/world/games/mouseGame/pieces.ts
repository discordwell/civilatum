import { box, FLOATS, hex, Sink, stamp, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, ink, lathe, line, metal, red } from '../../../roll/props/kit'
import { books, stance } from '../../hero/car'
import { garage, tyreAt } from '../../hero/garage'
import type { Car, State } from '../../types'

// The family's station wagon, cut into the pieces that an arrow can delete. Whatever car he drives is cut up as it is: along planes, so
// that what is left stays as it was.

export type Piece = 'luggage' | 'roof' | 'door0' | 'door1' | 'door2' | 'door3' | 'bonnet' | 'wheel0' | 'wheel1' | 'wheel2' | 'wheel3' | 'tub' | 'seat' | 'book0' | 'book1' | 'book2' | 'book3' | 'rim'

/** Everything of `from` on both sides of a plane across axis `a` (0 x, 1 y, 2 z). */
function split(from: Sink, a: 0 | 1 | 2, d: number): [below: Sink, above: Sink] {
  const [low, high] = [new Sink(), new Sink()]
  const s = from.data
  const put = (to: Sink, p: number[][]): void => {
    to.room((p.length - 2) * 3)
    for (let k = 2; k < p.length; k++) for (const q of [p[0], p[k - 1], p[k]]) to.corner(q[0], q[1], q[2], q[3], q[4], q[5], [q[6], q[7], q[8]], q[9])
  }
  for (let i = 0; i < from.n; i += FLOATS * 3) {
    const t = [0, 1, 2].map((k) => Array.from(s.subarray(i + k * FLOATS, i + (k + 1) * FLOATS)))
    for (const [to, way] of [[low, -1], [high, 1]] as const) {
      const out: number[][] = []
      for (let k = 0; k < 3; k++) {
        const [p, q] = [t[k], t[(k + 1) % 3]]
        const [u, v] = [(p[a] - d) * way, (q[a] - d) * way]
        if (u >= 0) out.push(p)
        if (u * v < 0) out.push(p.map((x, m) => x + (q[m] - x) * (u / (u - v))))
      }
      if (out.length > 2) put(to, out)
    }
  }
  return [low, high]
}
const joined = (...all: Sink[]): Sink => {
  const s = new Sink()
  for (const p of all) stamp(s, p, turned([0, 0, 0], 0))
  return s
}

const CUT = { rack: 2.83, roof: 1.93, door: 0.62, front: 2.1, mid: 0.35, back: -1.4, side: 1.5 }
export interface Part { sink: Sink; mid: V3; half: V3 }
function sized(sink: Sink): Part {
  const [low, high] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]
  for (let i = 0; i < sink.n; i += FLOATS) for (let k = 0; k < 3; k++) {
    low[k] = Math.min(low[k], sink.data[i + k])
    high[k] = Math.max(high[k], sink.data[i + k])
  }
  return { sink, mid: low.map((v, k) => (v + high[k]) / 2) as unknown as V3, half: low.map((v, k) => (high[k] - v) / 2) as unknown as V3 }
}

let made: Map<Piece, Part> | null = null
/** Every piece in the axes of the car's body. */
export function parts(): Map<Piece, Part> {
  if (made) return made
  const all = new Sink()
  garage.family.build(all)
  const [under, luggage] = split(all, 1, CUT.rack)
  const [low, roof] = split(under, 1, CUT.roof)
  const [rear, front] = split(low, 0, CUT.front)
  const [bumper, bonnet] = split(front, 1, CUT.door)
  // A motor, of which one had no idea.
  const f = turned([0, 0, 0], 0)
  block(bonnet, at(f, [2.95, 0.98, 0]), [0.55, 0.42, 0.62], metal, 0.08)
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) lathe(bonnet, at(f, [2.6 + i * 0.35, 1.4, k * 0.3]), [[0, 0.13], [0.26, 0.13]], red, 8)
  lathe(bonnet, at(f, [3.6, 1, 0], 0, 0, -Math.PI / 2), [[0, 0.42], [0.06, 0.42]], ink, 12)
  const doors: Sink[] = []
  let rest = rear
  const [tail, middle] = split(rest, 0, CUT.back)
  rest = middle
  const [floor, walls] = split(rest, 1, CUT.door)
  const [left, some] = split(walls, 2, -CUT.side)
  const [inner, right] = split(some, 2, CUT.side)
  for (const side of [left, right]) {
    const [b, a] = split(side, 0, CUT.mid)
    doors.push(a, b)
  }
  made = new Map<Piece, Part>([['luggage', sized(luggage)], ['roof', sized(roof)], ['bonnet', sized(bonnet)], ['tub', sized(joined(tail, floor, inner, bumper))]])
  // Front left, front right, back left, back right: from the side one sees they go first.
  ;[doors[2], doors[3], doors[0], doors[1]].forEach((d, i) => made!.set(`door${i}` as Piece, sized(d)))
  const { seat, axle, track } = garage.family
  const chair = new Sink()
  const g = turned(seat, 0)
  block(chair, at(g, [-0.49, 0.43, 0], 0, 0, 0.17), [0.107, 0.49, 0.59], red, 0.094)
  line(chair, g, [0.79, 1.12, 0], [1.24, 0.24, 0], 0.081, ink)
  box(chair, at(g, [0.02, -0.1, 0]), [0.55, 0.1, 0.62], red)
  made.set('seat', sized(chair))
  // The four books are one drawing: cut between them.
  let stack: Sink = books
  for (let i = 0; i < 4; i++) {
    const [one, more] = i < 3 ? split(stack, 1, 0.17 * (i + 1)) : [stack, stack]
    const s = new Sink()
    stamp(s, one, g)
    made.set(`book${i}` as Piece, sized(s))
    stack = more
  }
  for (let i = 0; i < 4; i++) {
    const s = new Sink()
    const dir = i % 2 ? 1 : -1
    const hub = turned([0, 0, 0], dir > 0 ? 0 : Math.PI)
    tyreAt(s, hub, 'family')
    made.set(`wheel${i}` as Piece, { sink: s, mid: [i < 2 ? axle : -axle, garage.family.radius, dir * track], half: [0.7, 0.7, 0.36] })
  }
  made.set('rim', { sink: new Sink(), mid: [seat[0] + 0.74, seat[1] + 1.17, seat[2]], half: [0.42, 0.55, 0.7] })
  return made
}

/** Where a piece is now: the frame of its middle. */
export function pieceFrame(s: State, r: Car, p: Piece): Frame {
  const { f } = stance(s, r)
  return at(f, parts().get(p)!.mid)
}

/** All the pieces that are left. `down`: how far the tub alone hangs lower than he does. */
export function drawPieces(sink: Sink, s: State, r: Car, left: (p: Piece) => boolean, down = 0): void {
  const { f, pose, springs } = stance(s, r)
  for (const [p, { sink: part }] of parts()) {
    if (!left(p) || p === 'rim') continue
    if (!p.startsWith('wheel')) {
      stamp(sink, part, p === 'tub' ? { ...f, o: [f.o[0], f.o[1] - down, f.o[2]] } : f)
      continue
    }
    const i = Number(p[5])
    const { mid } = parts().get(p)!
    const g = r.air ? pose : turned(r.at, r.yaw)
    stamp(sink, part, at(g, [mid[0], mid[1] + (r.wheels[i].press - springs) * 0.28, mid[2]], i < 2 ? -r.steer * 0.46 : 0, 0, -r.wheels[i].turn))
  }
}
export const yellow = hex(0xffcf33)
