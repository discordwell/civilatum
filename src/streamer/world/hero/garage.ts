import { atIn, box, hex, stamp, turned, WORLD } from '../../deadwatch/ending/mesh'
import { estateBody, suitcase } from '../../roll/props/family'
import { at, block, Distant, gold, ink, lathe, line, metal, red, sides, tau, teal, tri,
  wheat, white } from '../../roll/props/kit'
import { carWheel } from '../../roll/props/road'
import { coveredWagon, ox, wagonWheel } from '../../roll/props/trail'
import { write } from '../../roll/strokes'
import { write as pen } from '../signs/hand'
import { Brush, type XY } from '../things/kit'
import type { CarModel, Frame, Sink, V3 } from '../types'
import { part, zero } from './frame'

// The deck, the centre of the stack, and the suspension pick-up points.
interface Body {
  seat: V3
  axle: number
  track: number
  radius: number
  /** `bites`: how many pieces are missing, of the cardboard one. */
  build(m: Sink, bites?: number): void
}
const paper = hex(0xd59556), tape = hex(0xffdb90), corrugated = hex(0x9b5738)
const navy = hex(0x17234a)
const cherry = hex(0xfb2e24)
const ocean = hex(0x1678fa)
const post = (p: V3) => turned(p, 0, 0, -tau / 4)

/** Where the shark has bitten into its sides: on which, how far along, how big. */
const BITES = [[1, -1.92, 0.6], [1, 1.86, 0.52], [-1, -1.7, 0.66]] as const
/** One side of the box, with what is missing. */
function panel(m: Sink, f: Frame, d: number, bites: number) {
  const holes = BITES.slice(0, bites).filter(([side]) => side === d).map(([, x, r]) => [x * d, r] as const).sort((a, b) => a[0] - b[0])
  const b = new Brush(m, f)
  const top: XY[] = [], tapes: [number, number][] = []
  let from = -2.96
  for (const [x, r] of holes) {
    tapes.push([from, x - r])
    // Three teeth wide.
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI - (i * Math.PI) / 12, k = r * (i % 4 === 0 ? 1.06 : i % 2 ? 0.96 : 0.9)
      top.push([x + Math.cos(a) * k, 0.53 - Math.sin(a) * k * 1.25])
    }
    from = x + r
  }
  tapes.push([from, 2.96])
  b.cut([[-2.96, -0.53], [2.96, -0.53], [2.96, 0.53], ...top.reverse(), [-2.96, 0.53]], 0, paper, 0.104, wheat)
  for (const [x0, x1] of tapes) box(m, at(f, [(x0 + x1) / 2, 0.535, 0]), [(x1 - x0) / 2, 0.018, 0.053], tape)
}

function cardboard(m: Sink, bites = 0) {
  box(m, turned([0, 0.89, 0], 0), [2.92, 0.39, 1.47], paper)
  box(m, turned([0, 1.28, 0], 0), [2.86, 0.02, 1.37], corrugated)
  for (const d of sides) {
    const f = turned([0, 1.28, 1.47 * d], d > 0 ? 0 : Math.PI)
    if (BITES.slice(0, bites).some(([side]) => side === d)) panel(m, f, d, bites)
    else {
      box(m, f, [2.96, 0.53, 0.052], paper)
      box(m, at(f, [0, 0.535, 0]), [2.96, 0.018, 0.053], tape)
    }
    pen(m, at(f, [0, 0.02, 0.058], 0, 0, 0.05), 'CAR', { high: 0.72, fat: 0.62, seed: d + 3 })
    for (const x of [-2.44, 2.44]) box(m, at(f, [x, 0, 0.061]), [0.12, 0.54, 0.008], tape)
    const end = turned([2.93 * d, 1.34, 0], d * tau / 4)
    box(m, end, [1.47, 0.47, 0.052], paper)
    box(m, at(end, [0, 0.582, -0.55], 0, 0.21), [1.45, 0.042, 0.62], wheat)
    box(m, at(end, [0, 0.639, -0.53], 0, 0.21), [0.21, 0.014, 0.58], tape)
    for (const z of sides) {
      lathe(m, at(end, [z, 0, 0.058], 0, tau / 4), [[0, 0.25], [0.1, 0.23, d > 0 ? white : red]], ink, 8)
    }
    pen(m, at(end, [0, 0, 0.056]), d > 0 ? 'CAR (front)' : 'CAR (back)', { high: 0.36, wide: 1.42, fat: 0.6, seed: d + 6 })
  }
}

function racing(m: Sink, stunt: boolean) {
  const c = stunt ? cherry : ocean
  const stripe = stunt ? gold : white
  const z = stunt ? 1.24 : 1
  const base = turned([0, 0.82, 0], 0)
  block(m, base, [2.45, 0.42, z], c, 0.2, 1)
  block(m, at(base, [0, 0.42, 0]), [1.44, 0.04, z - 0.19], navy)
  const hood = at(base, [1.68, 0.39, 0], 0, 0, -0.22)
  block(m, hood, [1.04, 0.24, z - 0.32], c, 0.14, 1)
  block(m, at(base, [-1.82, 0.5, 0]), [0.68, 0.22, z - 0.21], c, 0.19, 1)
  for (const d of sides) {
    box(m, at(hood, [0, 0.245, 0.158 * d]), [0.91, 0.011, 0.097], stripe)
    block(m, at(base, [0, 0.46, d * (z - 0.15)]), [1.36, 0.21, 0.165], c, 0.12, 1)
    box(m, at(base, [-2.15, 0.58, d * 0.62], 0, 0, 0.24), [0.089, 0.52, 0.067], navy)
    box(m, at(base, [-2.24, 1.11, d * 1.24], 0, 0, -0.17), [0.4, 0.206, 0.065], c)
    box(m, at(base, [-2.46, 0.15, d * 0.58]), [0.031, 0.098, 0.255], hex(0xff473f), 3)
    const panel = at(base, [0, 0.13, d * (z + 0.025)], d > 0 ? 0 : Math.PI)
    if (stunt) {
      // A double lightning flash and three zoomies per side.
      const p = (x: number, y: number) => atIn(panel, [x * d, y, 0])
      for (const y of [0, 0.22]) tri(m, p(-1, y - 0.23), p(0.73, y + 0.09), p(-0.39, y + 0.15), panel.z, gold)
      for (let i = 0; i < 3; i++) lathe(m, at(panel, [-0.48 + 0.34 * i, -0.32, 0.25], 0, 0.3, d * 0.52),
        [[0, 0.14], [0.39, 0.12, ink]], metal, 7, 1, 'top')
    } else {
      lathe(m, at(panel, [0, 0, 0], 0, tau / 4), [[0, 0.4], [0.01, 0.4]], white, 14, 0, 'top')
      box(m, at(panel, [0, 0, 0.02], 0, 0, -0.17), [0.071, 0.253, 0.01], navy)
      box(m, at(panel, [-0.075, 0.169, 0.02], 0, 0, 0.51), [0.109, 0.054, 0.01], navy)
    }
  }
  block(m, at(base, [-2.24, 1.08, 0], 0, 0, -0.17), [0.334, 0.078, 1.27], stripe)
  block(m, at(base, [2.54, -0.39, 0]), [0.27, 0.13, 1.38], navy)
  box(m, at(base, [2.54, -0.24, 0]), [0.21, 0.03, 1.35], stripe)
  lathe(m, post([-2.76, 0.74, 0]), [[0, 0.22, metal], [0.4, 0.26], [0.44, 0.26]], ink, 10)
}

function family(m: Sink) {
  estateBody(m)
  // Open sun roof. Keep the cargo bay lower than the books.
  block(m, turned([-1.98, 1.79, 0], 0), [1.77, 0.36, 1.7], teal, 0.14, 1)
  block(m, turned([-1.98, 2.35, 0], 0), [1.72, 0.36, 1.67], hex(0x33517c), 0.13, 1)
  block(m, turned([-1.98, 2.72, 0], 0), [1.8, 0.09, 1.72], white)
  for (const d of sides) {
    for (const x of [-3.44, -1.98, -0.52])
      box(m, turned([x, 2.36, d * 1.68], 0), [0.062, 0.39, 0.035], teal)
    box(m, turned([0.8, 1.74, 1.71 * d], 0), [1.03, 0.35, 0.068], teal)
    box(m, turned([0.3, 1.88, 1.79 * d], 0), [0.19, 0.044, 0.023], white)
    line(m, WORLD, [-3.42, 2.89, d * 1.11], [-0.7, 2.89, d * 1.11], 0.06, metal)
  }
  line(m, WORLD, [2.08, 2.55, -1.71], [2.08, 2.55, 1.71], 0.07, teal)
  for (const d of sides) line(m, WORLD, [2.08, 2.55, d * 1.67], [2.6, 1.74, d * 1.67], 0.08, teal)
  box(m, turned([-3.88, 1.19, 0], 0), [0.034, 0.137, 0.513], white)
  write(m, turned([-3.922, 1.19, 0], -tau / 4), ['MOUSE'], 0.028, ink)
  const luggage = part(s => suitcase(s), new Distant())
  stamp(m, luggage, turned([-2.25, 3.12, -0.45], 0.27, 1.57), 0.83)
}

function prairie(m: Sink) {
  stamp(m, part(s => coveredWagon(s, WORLD, 0, 0, 1), new Distant()), WORLD, 0.74)
  box(m, turned([2.25, 2.02, 0], 0), [0.48, 0.102, 1.36], wheat)
  for (const z of sides) line(m, WORLD, [3, 1, z * 0.82], [5.61, 1.41, z * 0.92], 0.063, ink)
}

export const garage: Record<CarModel, Body> = {
  card: { seat: [0, 1.3, 0.37], axle: 1.87, track: 1.55, radius: 0.69, build: cardboard },
  racer: { seat: [-0.36, 1.27, 0], axle: 1.8, track: 1.23, radius: 0.65, build: m => racing(m, false) },
  stunt: { seat: [-0.36, 1.27, 0], axle: 1.87, track: 1.51, radius: 0.85, build: m => racing(m, true) },
  family: { seat: [0.89, 1.55, 0.81], axle: 2.64, track: 1.79, radius: 0.67, build: family },
  wagon: { seat: [2.26, 2.11, 0.91], axle: 2.13, track: 1.57, radius: 0.888, build: prairie },
}

export const bull = part(m => ox(m), new Distant())
const spoke = part(m => wagonWheel(m, turned([0, -1.2, 0], 0)))
const tyre = part(m => carWheel(m, WORLD, 1))
const paperWheel = part(m => {
  const f = turned(zero, 0, Math.PI / 2)
  lathe(m, f, [[-0.16, 0.69], [0.14, 0.69, paper], [0.17, 0.59]], corrugated, 11)
  lathe(m, f, [[0.17, 0.21], [0.22, 0.21]], ink, 7)
  box(m, turned([0.335, 0.16, 0.171], 0, 0, 0.44), [0.19, 0.064, 0.008], tape)
})

export function tyreAt(m: Sink, f: Frame, kind: CarModel) {
  if (kind === 'wagon') stamp(m, spoke, f, 0.74)
  else if (kind === 'card') stamp(m, paperWheel, f)
  else stamp(m, tyre, f, garage[kind].radius / 0.67)
}
