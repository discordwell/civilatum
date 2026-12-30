import { hex, mix3, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { fill, inset, round, traced } from '../../places/plate/shape'
import { joined, moved, net, paint, ring, TAU, tone, turnedOn, worn, type Form, type P2 } from './form'
import { small } from './made'

// The die. Work in thousandths, from the field outwards. The lip stands just proud of the highest relief.
// He looks to the right: his head under the brim, his helmet with the bolt cut through it, the ear behind both, and the one tooth.
const HEAD = 'M -56 -22 L 108 -24 Q 114 -6 122 6 Q 148 10 148 26 Q 146 44 126 47 Q 96 74 46 80 Q 34 90 26 112 Q -22 126 -66 100 Q -48 82 -54 60 Q -76 24 -56 -22 Z'
const HELMET = 'M -70 -40 Q -68 -128 18 -131 Q 92 -128 104 -55 L 138 -47 Q 148 -37 134 -29 L -62 -25 Q -76 -29 -70 -40 Z'
const BOLT: readonly P2[] = [[38, 118], [-4, 78], [16, 75], [2, 44], [50, 86], [28, 89], [56, 118]]
const TOOTH: readonly P2[] = [[104, -50], [121, -46], [118, -70], [106, -71]]
const wheel = (steps: number): P2[] => Array.from({ length: steps + 1 }, (_, i) => {
  const a = 0.45 + 5.06 * i / steps
  return [135 * Math.cos(a), 135 * Math.sin(a)] as const
}).concat([[4, 0]])

// A pocket is part of the same skin as the hillside round it.
function strike(outline: P2[], holes: P2[][], h: number, edge: number): Form {
  const slope = (path: P2[], by: number) => {
    const base = inset(path, 0), top = inset(path, by)
    const wall = net(path.length, 1, (u, v) => {
      const [x, y] = (v ? top : base)[Math.round(u * path.length)]!
      return [x, v * h, -y]
    }, { round: true })
    return { top, wall }
  }
  const outside = slope(outline, edge), pits = holes.map(p => slope(p, -edge * 0.55))
  const face = fill(outside.top, pits.map(p => p.top))
  const at = face.map(([x, y]): V3 => [x, h, -y])
  return joined({ at, tris: at.map((_, i) => i) }, outside.wall, ...pits.map(p => ({
    ...p.wall, tris: p.wall.tris.slice().reverse(),
  })))
}

function die(tails: boolean, far: boolean) {
  if (tails) return strike(wheel(far ? 10 : 26), far ? [] : [
    round(-61, 44, 27, 12), round(27, 84, 16, 9), round(-81, -37, 13, 9), round(-8, -68, 25, 11),
    round(32, -99, 11, 8),
  ], 10, 7)
  const [head, helmet] = [HEAD, HELMET].map((path) => traced(path, 1, far ? 1 : 4)[0]!)
  return joined(
    strike(round(-92, 48, 50, far ? 8 : 16), [round(-94, 48, 31, far ? 6 : 13)], 9, 7),
    strike(head!, [round(64, -8, 13, far ? 5 : 9)], 8, 5),
    strike(helmet!, [[...BOLT]], 13, 5),
    strike(round(142, -22, 15, far ? 5 : 9), [], 12, 6),
    strike([...TOOTH], [], 7, 3),
  )
}

const field = worn(hex(0x73402a), { dirt: hex(0x38201b), dust: 0.01, size: 0.084, blots: 0.12 })
const high = worn(hex(0xb47a36), { under: hex(0xd19855), dirt: hex(0x4d2c1c), size: 0.05, dust: 0.03 })
function mint(s: Sink, far: boolean, tails: boolean) {
  const n = far ? 14 : 40
  const rows = far ? [[0, 0], [0, 200], [30, 200], [18, 172], [18, 0]] as const
    : [[12, 0], [12, 176], [0, 190], [5, 200], [25, 200], [30, 195], [30, 185], [18, 177], [18, 0]] as const
  const blank = net(2 * n, rows.length - 1, (u, v) => {
    const j = Math.round(v * (rows.length - 1)), [y, r] = rows[j]!
    const between = Math.round(u * 2 * n) % 2, edge = !far && (j === 3 || j === 4)
    const a = (u - (edge ? 0 : between / (2 * n))) * TAU
    const radius = (r - (edge ? 5 * between : 0)) / 1000
    return [Math.sin(a) * radius, y / 1000, Math.cos(a) * radius]
  }, { round: true })
  paint(s, blank, (p, q, d) => Math.hypot(p[0], p[2]) < 0.18 ? field(p, q, d) : high(p, q, d),
    { stuff: STUFF.metal, soft: 32 })
  for (const side of far ? [1] : [1, -1]) {
    const relief = die(side > 0 ? tails : !tails, far || side < 0)
    const stamp = moved(relief, ([x, y, z]) => [x / 1000, (15 + side * (3 + y)) / 1000, side * z / 1000])
    paint(s, stamp, (p, q, d) => mix3(tone(field(p, q, d), 0.53), high(p, q, d),
      Math.min(1, (Math.abs(p[1] - 0.015) - 0.003) / 0.009)), { stuff: STUFF.metal, soft: 50 })
  }
  if (!far) {
    const dot = turnedOn([[0.018, 0.009], [0.0255, 0]], 6)
    for (const [x, z] of ring(0.161, 24)) {
      paint(s, moved(dot, p => [p[0] + x, p[1], p[2] + z]), high, { stuff: STUFF.metal, soft: 65 })
    }
  }
}

export const coin = small('coin', [0.4, 0.03, 0.4], (s, far) => mint(s, far, false), { floor: 'metal' })
export const coinTails = small('coinTails', [0.4, 0.03, 0.4], (s, far) => mint(s, far, true), { floor: 'metal' })
