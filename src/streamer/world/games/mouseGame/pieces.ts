import { FLOATS, Sink, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at } from '../../../roll/props/kit'
import { familyCar } from '../../cast'
import { castPose } from '../../ride/stance'
import type { Car } from '../../types'

// The family's car as cast/ draws it, one piece at a time: each click of the arrow takes one away.

/** Each piece's number in familyCar(). */
const PIECE = { luggage: 1, roof: 2, door0: 3, door1: 4, door2: 5, door3: 6, shell: 7, wheel0: 8, wheel1: 9, wheel2: 10, wheel3: 11, seat: 12, book0: 13, book1: 14, book2: 15, rim: 16 } as const
export type Piece = keyof typeof PIECE
export const ALL = Object.keys(PIECE) as Piece[]

interface Part { mid: V3; half: V3 }
const sizes = new Map<Piece, Part>()
/** Where a piece is on the car, and half its size, measured on what is drawn. */
export function sizeOf(p: Piece): Part {
  let part = sizes.get(p)
  if (part) return part
  const s = new Sink()
  familyCar(s, turned([0, 0, 0], 0), { fl: 0.4, fr: 0.4, bl: 0.4, br: 0.4, piece: PIECE[p] })
  const [low, high] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]
  for (let i = 0; i < s.n; i += FLOATS) for (let k = 0; k < 3; k++) {
    low[k] = Math.min(low[k], s.data[i + k])
    high[k] = Math.max(high[k], s.data[i + k])
  }
  sizes.set(p, part = { mid: low.map((v, k) => (v + high[k]) / 2) as unknown as V3, half: low.map((v, k) => (high[k] - v) / 2) as unknown as V3 })
  return part
}

const standing = (r: Car): { f: Frame; p: ReturnType<typeof castPose>['p'] } => {
  const { f, p } = castPose(r)
  return { p, f: r.bare ? at(f, [0, r.bare.y, 0], 0, r.bare.roll, r.bare.pitch) : f }
}
/** Where a piece is now: the frame of its middle. */
export const pieceFrame = (r: Car, p: Piece): Frame => at(standing(r).f, sizeOf(p).mid)

/** All the pieces that are left; the steering wheel is his. */
export function drawPieces(sink: Sink, r: Car, left: (p: Piece) => boolean): void {
  const { f, p } = standing(r)
  for (const name of ALL) if (name !== 'rim' && left(name)) familyCar(sink, f, { ...p, piece: PIECE[name] })
}
