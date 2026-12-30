import { hex, Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { about, drawnAlong, lamina, moved, paint, ring, smoothLine, TAU, turnedOn, worn } from './form'
import { small } from './made'

const iron = worn(hex(0x6d7371), { under: hex(0xb7b5a5), dirt: hex(0x352c27), dirty: 0.8, rubbed: 0.65, size: 0.05 })
const rust = worn(hex(0x7d432d), { under: hex(0xb56c42), dirt: hex(0x3a241d), dirty: 0.8, size: 0.03 })
const nutMetal = worn(hex(0x777f7d), { under: hex(0xc0c1b4), dirt: hex(0x3d3029), dirty: 0.7, rubbed: 0.75, size: 0.05 })

function drawScrew(s: Sink, far: boolean): void {
  const n = about(far, 18, 6), tubeN = about(far, 7, 4)
  const shank = drawnAlong([[0.05, 0.047, 0], [0.52, 0.047, 0]], ring(0.044, tubeN), { open: false })
  paint(s, shank, iron, { stuff: STUFF.metal, soft: 46 })
  const thread: V3[] = []
  for (let i = 0; i <= (far ? 18 : 48); i++) {
    const u = i / (far ? 18 : 48), a = u * Math.PI * 2 * 5
    thread.push([0.07 + u * 0.45, 0.047 + 0.049 * Math.sin(a), 0.049 * Math.cos(a)])
  }
  paint(s, drawnAlong(thread, ring(0.009, far ? 3 : 5), { up: [0, 1, 0], open: true }), iron, { stuff: STUFF.metal, soft: 60 })
  const tip = drawnAlong([[0, 0.047, 0], [0.09, 0.047, 0]], ring(0.044, tubeN), { size: u => 1 - u, open: false })
  paint(s, tip, iron, { stuff: STUFF.metal, soft: 45 })
  const head = drawnAlong([[0.5, 0.07, 0], [0.55, 0.088, 0], [0.64, 0.09, 0]], ring(0.079, n), {
    open: false, size: u => [1 - 0.55 * u, 1 - 0.55 * u],
  })
  paint(s, head, iron, { stuff: STUFF.metal, soft: 42 })
  // The driver recess is a cross cut into the pan head, so its shadow is visible.
  const cross = [
    [[0.642, 0.09, -0.045], [0.648, 0.09, 0.045]],
    [[0.642, 0.05, 0], [0.648, 0.13, 0]],
  ] as const
  for (const line of cross) paint(s, drawnAlong(line, ring(0.007, far ? 3 : 4), { open: true }), hex(0x302c29), { stuff: STUFF.matt })
}

export const screw = small('screw', [0.7, 0.18, 0.18], drawScrew, { floor: 'metal' })

const nutHex = (r: number): readonly [number, number][] => Array.from({ length: 6 }, (_, i) => {
  const a = i / 6 * TAU + TAU / 12
  return [Math.cos(a) * r, Math.sin(a) * r] as const
})

function drawNut(s: Sink, far: boolean): void {
  const n = about(far, 8, 5), outline = nutHex(0.15), hole = ring(0.055, about(far, 12, 5))
  const plate = lamina(outline, { thick: 0.09, soft: 0.018, holes: [hole] })
  paint(s, moved(plate, (p) => [p[0], p[1] + 0.045, p[2]]), nutMetal, { stuff: STUFF.metal, soft: 38 })
  // Dark inner wall and a rusty thread caught in it.
  const wall = turnedOn([[0, 0.055], [0.014, 0.056], [0.078, 0.056], [0.09, 0.055]], about(far, 12, 5))
  paint(s, moved(wall, (p) => [p[0], p[1], p[2]]), worn(hex(0x4a4842), { under: hex(0x777469), dirt: hex(0x2a2421), dirty: 0.85 }), { stuff: STUFF.metal, soft: 70 })
  const thread: V3[] = []
  for (let i = 0; i <= (far ? 10 : 28); i++) {
    const u = i / (far ? 10 : 28), a = u * TAU * 2.5
    thread.push([Math.cos(a) * 0.058, 0.015 + u * 0.064, Math.sin(a) * 0.058])
  }
  paint(s, drawnAlong(thread, ring(0.004, far ? 3 : 4), { up: [0, 1, 0], open: true }), rust, { stuff: STUFF.metal })
  if (!far) {
    const bevel = drawnAlong([[0, 0.086, 0], [0, 0.09, 0]], ring(0.142, 6), { up: [0, 1, 0], open: true })
    paint(s, bevel, nutMetal, { stuff: STUFF.metal })
  }
}

export const nut = small('nut', [0.3, 0.1, 0.3], drawNut, { floor: 'metal' })
