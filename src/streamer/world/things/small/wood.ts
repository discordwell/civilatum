import { hex, Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { about, drawnAlong, lamina, moved, paint, ring, rounded, smoothLine, turnedOn, worn } from './form'
import { small } from './made'

const oldWood = worn(hex(0x98704b), { under: hex(0xc59a6a), dirt: hex(0x4d3528), dirty: 0.7, rubbed: 0.75, size: 0.13, blots: 0.2 })
const spring = worn(hex(0x687075), { under: hex(0xaeb7b4), dirt: hex(0x3d302b), dirty: 0.65, size: 0.08 })

const pegOutline = (z: number): readonly [number, number][] => [
  [-0.59, z * 0.72], [-0.46, z], [-0.13, z * 0.92], [0.19, z * 0.68], [0.43, z * 0.62],
  [0.53, z * 0.36], [0.49, z * 0.13], [0.44, z * 0.3], [0.38, z * 0.16], [0.31, z * 0.3],
  [0.24, -z * 0.12], [0.18, -z * 0.36], [-0.16, -z * 0.67], [-0.5, -z * 0.78], [-0.59, -z * 0.56],
]

function woodenHalf(s: Sink, far: boolean, side: number): void {
  const outline = far
    ? [[-0.59, 0.035], [-0.45, 0.048], [0.5, 0.035], [0.48, -0.03], [-0.45, -0.045], [-0.59, -0.03]] as const
    : pegOutline(0.048)
  const shape = lamina(outline.map(([x, z]) => [x, z + side * 0.062] as const), { thick: 0.07, soft: 0.012 })
  paint(s, moved(shape, (p) => [p[0], p[1] + 0.036, p[2] + side * 0.012]), oldWood, { stuff: STUFF.wood, soft: 48 })
  if (!far) {
    const grain: V3[] = [[-0.5, 0.078, side * 0.095], [-0.22, 0.081, side * 0.098], [0.08, 0.083, side * 0.095], [0.39, 0.08, side * 0.092]]
    paint(s, drawnAlong(smoothLine(grain, 16), ring(0.002, 3)), worn(hex(0x65472f), { under: hex(0x8f6845), size: 0.04 }), { stuff: STUFF.wood })
  }
}

function drawPeg(s: Sink, far: boolean): void {
  woodenHalf(s, far, -1)
  woodenHalf(s, far, 1)
  const turns = far ? 1 : 3
  const coil: V3[] = []
  for (let i = 0; i <= turns * 8; i++) {
    const a = i / 8 * Math.PI * 2
    coil.push([0.005 + 0.047 * Math.cos(a), 0.095 + 0.047 * Math.sin(a), -0.043 + i / (turns * 8) * 0.086])
  }
  paint(s, drawnAlong(coil, ring(0.009, far ? 3 : 6), { up: [0, 0, 1], open: true }), spring, { stuff: STUFF.metal, soft: 70 })
  const arms = [
    [[0.01, 0.111, -0.043], [0.16, 0.13, -0.074], [0.39, 0.105, -0.09]],
    [[0.01, 0.078, 0.043], [-0.08, 0.095, 0.075], [-0.33, 0.081, 0.09]],
  ] as const
  if (!far) for (const line of arms) paint(s, drawnAlong(smoothLine(line, 18), ring(0.009, 6), { open: true }), spring, { stuff: STUFF.metal })
  if (!far) {
    // The old end grain is exposed where the jaws meet.
    const end = turnedOn([[0.035, 0.042], [0.042, 0.035], [0.045, 0]], 8)
    paint(s, moved(end, (p) => [p[0] + 0.47, p[1] + 0.08, p[2] - 0.06]), worn(hex(0x6b4a34), { under: hex(0xa47b50), size: 0.03 }), { stuff: STUFF.wood })
  }
}

export const clothesPeg = small('clothesPeg', [1.2, 0.19, 0.24], drawPeg, { floor: 'wood' })
