import { hex, mix3, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { fill, inset, round, traced } from '../../places/plate/shape'
import { joined, moved, net, paint, ring, TAU, tone, turnedOn, worn, type Form, type P2 } from './form'
import { small } from './made'

// The die. Work in thousandths, from the field outwards. The lip stands just proud of the highest relief.
const mouse = [
  'M -67 -26 Q -37 -56 59 -36 L 72 -13 L 116 7 Q 128 17 108 33 Q 78 68 23 78 L 16 104 ' +
    'Q -27 122 -83 92 L -59 69 Q -91 40 -91 16 Z',
  'M -63 -48 Q -42 -128 29 -113 Q 76 -104 86 -65 L 116 -53 Q 124 -46 110 -40 L 67 -43 Q 25 -60 -26 -43 Z',
  'M -114 -4 Q -152 -59 -101 -89 Q -50 -111 -25 -63 Q -9 -21 -49 2 Q -87 21 -114 -4 Z',
]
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
  const [head, hat, ear] = mouse.map(path => traced(path, 1, far ? 1 : 4)[0]!)
  return joined(
    strike(head, [round(37, -5, 13, far ? 5 : 10)], 8, 5),
    strike(hat, [], 10, 4),
    strike(ear, [round(-77, 43, 31, far ? 6 : 14)], 11, 7),
    strike(round(116, -12, 16, far ? 5 : 10), [], 12, 6),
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
    const dot = turnedOn([[0.018, 0.008], [0.0245, 0.005], [0.026, 0]], 6)
    for (const [x, z] of ring(0.161, 24)) {
      paint(s, moved(dot, p => [p[0] + x, p[1], p[2] + z]), high, { stuff: STUFF.metal, soft: 65 })
    }
  }
}

export const coin = small('coin', [0.4, 0.03, 0.4], (s, far) => mint(s, far, false), { floor: 'metal' })
export const coinTails = small('coinTails', [0.4, 0.03, 0.4], (s, far) => mint(s, far, true), { floor: 'metal' })
