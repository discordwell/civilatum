import { clamp, hex, Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { about, drawnAlong, lamina, moved, paint, ring, rounded, smoothLine, tone, turnedOn, worn } from './form'
import { small } from './made'

const brass = worn(hex(0xb88942), { under: hex(0xe4bb68), dirt: hex(0x4a3024), dirty: 0.75, rubbed: 0.8, size: 0.045 })
const steel = worn(hex(0x76818a), { under: hex(0xb6b9b0), dirt: hex(0x403b38), dirty: 0.65, rubbed: 0.7, size: 0.05 })
const wood = worn(hex(0xb9854d), { under: hex(0xe0b174), dirt: hex(0x5a3c2b), dirty: 0.65, rubbed: 0.6, size: 0.08 })
const yellow = worn(hex(0xd59d27), { under: hex(0xf5ca45), dirt: hex(0x6d471e), dirty: 0.55, rubbed: 0.8, size: 0.12 })
const graphite = worn(hex(0x353838), { under: hex(0x77736b), dirt: hex(0x202020), dirty: 0.65, size: 0.03 })
const rubber = worn(hex(0x9d6258), { under: hex(0xd58f79), dirt: hex(0x482e2f), dirty: 0.65, size: 0.04 })

function drawPin(s: Sink, far: boolean): void {
  const n = about(far, 26, 8)
  const headLine = [[-0.075, 0.041, 0], [-0.055, 0.04, 0], [-0.025, 0.039, 0], [0.005, 0.036, 0.0]] as const
  paint(s, drawnAlong(headLine, ring(0.04, about(far, 14, 6)), { open: true, size: (u) => 1 - 0.3 * u }), brass, { stuff: STUFF.metal, soft: 56 })
  const rim = drawnAlong([[0.002, 0.04, 0], [0.017, 0.04, 0]], ring(0.042, about(far, 14, 6)), { open: true })
  paint(s, rim, brass, { stuff: STUFF.metal, soft: 70 })
  const point = drawnAlong([[0.01, 0.041, 0], [0.065, 0.039, 0], [0.18, 0.02, 0]], ring(0.017, about(far, 10, 5)), {
    size: u => [1 - 0.92 * u, 1 - 0.92 * u], open: true,
  })
  paint(s, point, steel, { stuff: STUFF.metal, soft: 65 })
  if (!far) {
    const glint = turnedOn([[0.035, 0.007], [0.041, 0.005], [0.047, 0]], 8)
    paint(s, moved(glint, (p) => [p[0] - 0.035, p[1] + 0.078, p[2]]), brass, { stuff: STUFF.metal })
  }
}

export const drawingPin = small('drawingPin', [0.2, 0.085, 0.085], drawPin, { floor: 'metal' })

const hexagon = (r: number): readonly [number, number][] => Array.from({ length: 6 }, (_, i) => {
  const a = i / 6 * Math.PI * 2 + Math.PI / 6
  return [Math.cos(a) * r, Math.sin(a) * r] as const
})
const pencilSection = (r: number): readonly [number, number][] => hexagon(r).map(([z, y]) => [z, y])

function pencilBody(s: Sink, far: boolean, length: number, chewed: boolean): void {
  const n = about(far, 10, 5), count = far ? 8 : 18
  const end = length - (chewed ? 0.28 : 0.39)
  const body = drawnAlong([[0.13, 0.08, 0], [end, 0.08, 0]], pencilSection(0.078), { open: false })
  paint(s, body, (p, nrm, deep) => {
    const stripe = Math.abs(p[2] - 0.04 * Math.sin(p[0] * 3)) < 0.009
    return yellow(p, nrm, deep) && stripe ? tone(hex(0xe8b73a), 0.72) : yellow(p, nrm, deep)
  }, { stuff: STUFF.wood, soft: 42 })
  const ferrule = drawnAlong([[0.075, 0.08, 0], [0.14, 0.08, 0]], ring(0.081, count), { open: false })
  paint(s, ferrule, worn(hex(0xaeb3a9), { under: hex(0xd9d7c6), dirt: hex(0x54514a), dirty: 0.65, size: 0.04 }), { stuff: STUFF.metal, soft: 44 })
  for (const x of [0.092, 0.119]) {
    const crimp = drawnAlong([[x, 0.08, 0], [x + 0.008, 0.08, 0]], ring(0.083, count), { open: true })
    paint(s, crimp, worn(hex(0x858b86), { under: hex(0xd0cec1), dirt: hex(0x4d4741), dirty: 0.8 }), { stuff: STUFF.metal })
  }
  const eraser = drawnAlong([[0.018, 0.08, 0], [0.079, 0.08, 0]], ring(0.074, count), { open: false })
  paint(s, eraser, rubber, { stuff: STUFF.gloss, soft: 55 })
  const tipEnd = chewed ? length : length - 0.06
  const woodTip = drawnAlong([[end - 0.01, 0.08, 0], [tipEnd, 0.08, 0]], pencilSection(0.078), {
    open: false, size: u => [1 - 0.88 * u, 1 - 0.88 * u],
  })
  const tipPaint = (p: V3, nrm: V3, deep: number) => chewed
    ? (p[0] > end + 0.02 ? wood(p, nrm, deep) : tone(yellow(p, nrm, deep), 0.7))
    : wood(p, nrm, deep)
  paint(s, woodTip, tipPaint, { stuff: STUFF.wood, soft: 40 })
  if (!chewed) {
    const lead = drawnAlong([[length - 0.08, 0.08, 0], [length, 0.08, 0]], pencilSection(0.078), {
      open: false, size: u => [0.12 * (1 - u), 0.12 * (1 - u)],
    })
    paint(s, lead, graphite, { stuff: STUFF.matt, soft: 35 })
  } else if (!far) {
    // Four blunt tooth marks pushed through the paint into the wood.
    for (let i = 0; i < 4; i++) {
      const x = end + 0.04 + i * 0.045
      const bite = drawnAlong([[x, 0.145, -0.04], [x + 0.01, 0.111, -0.04]], ring(0.009, 4), { open: true })
      paint(s, bite, tone(wood([0, 0, 0], [0, 1, 0], 0), 0.6), { stuff: STUFF.wood })
    }
  }
  if (!far && !chewed) {
    const scallop = drawnAlong(smoothLine([[end - 0.01, 0.08, -0.075], [end + 0.02, 0.08, -0.055], [end + 0.02, 0.08, 0.055], [end - 0.01, 0.08, 0.075]], 12), ring(0.002, 3), { open: true })
    paint(s, scallop, tone(yellow([0, 0, 0], [0, 1, 0], 0), 0.65), { stuff: STUFF.wood })
  }
}

export const pencil = small('pencil', [3.2, 0.16, 0.16], (s, far) => pencilBody(s, far, 3.2, false), { floor: 'wood' })
export const pencilStub = small('pencilStub', [1.5, 0.16, 0.16], (s, far) => pencilBody(s, far, 1.5, true), { floor: 'wood' })

function drawShaving(s: Sink, far: boolean): void {
  const steps = far ? 10 : 40, line: V3[] = []
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, a = u * Math.PI * 3.3, r = 0.025 + u * 0.27
    line.push([0.3 + Math.cos(a) * r, 0.012 + u * 0.24, Math.sin(a) * r])
  }
  const ribbon = drawnAlong(line, rounded(0.037, 0.004, 0.002, 1), { open: true, twist: u => u * 1.4 })
  paint(s, ribbon, worn(hex(0xb9824a), { under: hex(0xe0b675), dirt: hex(0x583b28), dirty: 0.65, size: 0.06 }), { stuff: STUFF.wood, soft: 45 })
  const rimLine = line.map(([x, y, z], i) => [x, y + 0.004, z] as V3)
  paint(s, drawnAlong(rimLine, ring(0.003, far ? 3 : 5), { open: true }), worn(hex(0xa95b34), { under: hex(0xe69b55), size: 0.04 }), { stuff: STUFF.wood })
}

export const shaving = small('shaving', [0.6, 0.28, 0.6], drawShaving, { floor: 'wood' })
