import { manila, straw } from '../things/packing'
import { add, along, atIn, hex, mix3, mul, tube, turned, within, type Sink } from '../../deadwatch/ending/mesh'
import { tri, white } from '../../roll/props/kit'
import { INK, write } from '../signs'
import { Brush } from '../things/kit'
import type { Frame, RGB, Site, V3 } from '../types'
import { STUFF } from '../types'

// The gate of a place: its folder in the trash, as high as a house, with a way cut through it 8 m wide. The name stands on a
// label right across it, over the way through, on both sides: one reads it from the ring road.
//
//   gate(site, 'trail_west_OLD', x, z, yaw, tint)       yaw: the way out of the place

const W = 7.3, H = 9.7, TAB = 1.9
/** Half the way through it, how high that is, and how far before its middle the flap hangs (cursor/stuck.ts). */
export const DOOR = 4.05, OPEN = 6.7, HINGE = -0.95

/** A sheet with the way cut out of it, `t` thick: looks along +z in its frame, foot on y 0. */
function sheet(s: Sink, f: Frame, high: number, t: number, c: RGB, tab = false): void {
  const edge = mul(c, 0.8)
  const p = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
  // The hole has round shoulders: eight steps on each side.
  const round = 1.5
  const line: [number, number][] = [[-DOOR, 0]]
  for (let i = 0; i <= 6; i++) line.push([-DOOR + round - Math.cos((i / 6) * Math.PI / 2) * round, OPEN - round + Math.sin((i / 6) * Math.PI / 2) * round])
  for (let i = 6; i >= 0; i--) line.push([DOOR - round + Math.cos((i / 6) * Math.PI / 2) * round, OPEN - round + Math.sin((i / 6) * Math.PI / 2) * round])
  line.push([DOOR, 0])
  for (const k of [1, -1]) {
    const z = k * t
    const n = mul(f.z, k)
    for (const x of [-1, 1]) s.quad(p(x * W, 0, z), p(x * DOOR, 0, z), p(x * DOOR, high, z), p(x * W, high, z), n, c, STUFF.folder)
    for (let i = 1; i < line.length; i++) {
      const [[a, u], [b, v]] = [line[i - 1], line[i]]
      if (a !== b) s.quad(p(a, u, z), p(b, v, z), p(b, high, z), p(a, high, z), n, c, STUFF.folder)
    }
    if (tab) s.quad(p(-W, high - 0.02, z), p(1.3, high - 0.02, z), p(0.6, high + TAB, z), p(-W + 0.4, high + TAB, z), n, c, STUFF.folder)
  }
  for (let i = 1; i < line.length; i++) {
    const [[a, u], [b, v]] = [line[i - 1], line[i]]
    const l = Math.hypot(b - a, v - u) || 1
    s.quad(p(a, u, -t), p(b, v, -t), p(b, v, t), p(a, u, t), add(mul(f.x, (v - u) / l), f.y, -(b - a) / l), edge, STUFF.edge)
  }
  for (const x of [-1, 1]) s.quad(p(x * W, 0, -t), p(x * W, 0, t), p(x * W, high, t), p(x * W, high, -t), mul(f.x, x), edge, STUFF.edge)
  s.quad(p(tab ? 1.3 : -W, high, t), p(W, high, t), p(W, high, -t), p(tab ? 1.3 : -W, high, -t), f.y, edge, STUFF.edge)
  if (!tab) return
  s.quad(p(-W + 0.4, high + TAB, t), p(0.6, high + TAB, t), p(0.6, high + TAB, -t), p(-W + 0.4, high + TAB, -t), f.y, edge, STUFF.edge)
  s.quad(p(1.3, high, t), p(1.3, high, -t), p(0.6, high + TAB, -t), p(0.6, high + TAB, t), f.x, edge, STUFF.edge)
}

export function folderGate(s: Sink, f: Frame): void {
  // Its sheets stand across the way: the way out is their z.
  const g = within(f, turned([0, 0, 0], Math.PI / 2))
  sheet(s, within(g, turned([0, 0, -0.62], 0, -0.02)), H, 0.1, manila, true)
  // What is in it looks out at the top, a little crooked.
  for (const [i, x] of [-2.6, 1.4, 4.4].entries()) {
    const q = within(g, turned([x, H - 1.1, -0.28 + i * 0.22], 0, 0, (i - 1) * -0.07))
    const p = (u: number, v: number, z: number): V3 => atIn(q, [u, v, z])
    for (const k of [1, -1]) {
      s.quad(p(-2.1, 0, k * 0.03), p(2.1, 0, k * 0.03), p(2.1, 1.75, k * 0.03), p(-2.1, 1.75, k * 0.03), mul(q.z, k), white, STUFF.paper)
      // Something is written on them, or they look like boards without their text.
      for (const [j, long] of [3.3, 2.5, 3.6].entries()) s.quad(p(-1.8, 1.32 - j * 0.32, k * 0.04), p(-1.8 + long, 1.34 - j * 0.32, k * 0.04), p(-1.8 + long, 1.44 - j * 0.32, k * 0.04), p(-1.8, 1.42 - j * 0.32, k * 0.04), mul(q.z, k), INK, STUFF.paper)
    }
  }
  sheet(s, within(g, turned([0, 0, 0.55], 0, 0.075)), H - 0.7, 0.1, straw)
}

// Everything here sits on the outside of the two sheets. It must not enter the shape he rolls against.
const pale = hex(0xf0d694), cream = hex(0xffebba), rust = hex(0xc46a20)

function fold(b: Brush, x: number, y: number, half: number, colour: RGB) {
  b.patch([x, y - 0.026, 0.006], half, 0.026, mul(colour, 0.83), STUFF.folder)
  b.patch([x, y + 0.017, 0.007], half, 0.017, pale, STUFF.folder)
}

function ghost(b: Brush, w: number, h: number, colour: RGB) {
  const glue = mix3(colour, rust, 0.3)
  b.patch([0, 0, 0.007], w, h, glue, STUFF.folder)
  b.patch([0, 0, 0.011], w - 0.023, h - 0.022, mix3(colour, cream, 0.21), STUFF.folder)
  b.cut([[-w, h], [-w, h * 0.04], [-w * 0.8, h * 0.4], [-w * 0.82, h * 0.28],
    [-w * 0.6, h * 0.59], [-w * 0.53, h * 0.52], [-w * 0.16, h]], 0.017, cream, 0, cream, STUFF.paper)
}

function sticker(b: Brush) {
  const teal = hex(0x139f9b)
  b.dot([0, -0.018, 0.007], 0.614, 0.614, rust, 28, STUFF.folder)
  b.dot([0, 0, 0.018], 0.61, 0.61, white, 28, STUFF.paper)
  b.dot([0, 0, 0.024], 0.55, 0.55, teal, 28, STUFF.paper)
  for (const k of [-1, 1]) b.dot([k * 0.16, 0.13, 0.032], 0.057, 0.113, white, 10, STUFF.paper)
  b.cut([[-0.31, -0.08], [-0.14, -0.18], [0.08, -0.19], [0.31, -0.06],
    [0.23, -0.22], [0.09, -0.29], [-0.08, -0.3], [-0.23, -0.22]], 0.032, white, 0, white, STUFF.paper)
}

/** The long loop is on this side, the little one on the back. Both go over the top of the tab. */
function clip(b: Brush) {
  const wire: V3[] = [[-0.32, -0.36, 0.056], [-0.32, -1.04, 0.056]]
  const arc = (x: number, y: number, r: number, z: number, dz = 0) => {
    for (let i = 0; i <= 10; i++) {
      const a = i * Math.PI / 10
      wire.push([x - r * Math.cos(a), y - r * Math.sin(a), z + dz * i / 10])
    }
  }
  arc(0, -1.25, 0.32, 0.056)
  arc(0.04, 0.015, -0.28, 0.056, -0.312)
  arc(-0.038, -1, 0.202, -0.256)
  wire.push([0.164, -0.27, -0.256])
  const steel = hex(0x79879a)
  tube(b.s, along(wire.map(p => atIn(b.f, p)), () => 0.049, b.f.z), { c: steel, segs: 8, stuff: STUFF.metal })
  b.dot([0.29, -1.18, 0.006], 0.103, 0.26, mix3(manila, rust, 0.47), 13, STUFF.folder)
  b.dot([0.29, -1.18, 0.007], 0.077, 0.217, rust, 11, STUFF.folder)
  b.dot([0.2, -1.41, 0.008], 0.137, 0.063, rust, 9, STUFF.folder)
  b.dot([0.14, -1.56, 0.009], 0.022, 0.026, rust, 7, STUFF.folder)
  b.dot([-0.31, -0.39, 0.006], 0.075, 0.063, rust, 7, STUFF.folder)
}

/** What the years have left on it: creases, a label that was torn off, a sticker, a clip. */
export function worn(s: Sink, f: Frame): void {
  const frame = within(f, turned([0, 0, 0], Math.PI / 2))
  for (const [k, z, tilt, colour] of [[1, 0.55, 0.075, straw], [-1, -0.62, -0.02, manila]] as const) {
    const sheet = within(frame, turned([0, 0, z], 0, tilt))
    const b = new Brush(s, within(sheet, turned([0, 0, k * 0.1], k > 0 ? 0 : Math.PI)))
    const height = k > 0 ? H - 0.7 : H
    const rim = mix3(colour, cream, 0.32)
    for (const side of [-1, 1]) {
      fold(b, side * (W + DOOR) / 2, 0.5, (W - DOOR) / 2, colour)
      b.patch([side * (W - 0.026), height / 2, 0.01], 0.026, height / 2, rim, STUFF.folder)
      b.patch([side * (DOOR + 0.036), 2.59, 0.01], 0.036, 2.59, rim, STUFF.folder)
      // A little material is rubbed away where the paper turns the corner.
      b.cut([[side * DOOR, 5.17], [side * (DOOR + 0.14), 4.7], [side * DOOR, 4.18]],
        0.013, rim, 0, rim, STUFF.folder)
    }
    ghost(b.at([-5.7, 3.65, 0], 0, 0, -0.18), 0.88, 0.52, colour)
    ghost(b.at([5.27, 2.25, 0], 0, 0, Math.PI + 0.08), 0.62, 0.37, colour)
    sticker(b.at([5.94, 4.71, 0], 0, 0, 0.21))
    if (k > 0) {
      b.patch([0, height - 0.025, 0.012], W, 0.025, rim, STUFF.folder)
      continue
    }
    fold(b, 3, H, 4.25, colour)
    b.patch([-4.3, H - 0.025, 0.012], 3, 0.025, rim, STUFF.folder)
    b.patch([3.15, H + TAB - 0.03, 0.012], 3.75, 0.03, rim, STUFF.folder)
    b.cut([[W, H], [W - 0.4, H + TAB], [W - 0.51, H + TAB], [W - 0.06, H]], 0.013, rim, 0, rim, STUFF.folder)
    b.cut([[-1.3, H], [-0.6, H + TAB], [-0.54, H + TAB], [-1.23, H]], 0.013, rim, 0, rim, STUFF.folder)
    clip(b.at([5.01, H + TAB, 0], 0, 0, -0.13))
  }
}

/** What shuts it: a flap that hangs from the top of the way through, `down` 0 straight out over whoever comes, 1 shut. */
export function flap(s: Sink, f: Frame, down: number): void {
  const a = (1 - down) * 1.35, [c, n] = [Math.cos(a), Math.sin(a)]
  const y: V3 = add(mul(f.y, c), f.x, n), x: V3 = add(mul(f.x, c), f.y, -n)
  const g: Frame = { o: atIn(f, [HINGE, OPEN, 0]), x, y, z: f.z }
  const p = (u: number, v: number, w: number): V3 => atIn(g, [w, -v, u])
  for (const k of [-1, 1]) s.quad(p(-DOOR, 0, k * 0.09), p(DOOR, 0, k * 0.09), p(DOOR, OPEN, k * 0.09), p(-DOOR, OPEN, k * 0.09), mul(x, k), manila, STUFF.paper)
  for (const k of [-1, 1]) s.quad(p(k * DOOR, 0, -0.09), p(k * DOOR, 0, 0.09), p(k * DOOR, OPEN, 0.09), p(k * DOOR, OPEN, -0.09), mul(f.z, k), mul(manila, 0.8), 0)
  s.quad(p(-DOOR, OPEN, -0.09), p(DOOR, OPEN, -0.09), p(DOOR, OPEN, 0.09), p(-DOOR, OPEN, 0.09), mul(y, -1), mul(manila, 0.8), 0)
}
/** Its two sides, for whoever bumps into it. */
export const jambs = (f: Frame): { f: Frame; half: V3 }[] => [-1, 1].map((k) => ({ f: { ...f, o: atIn(f, [0, H / 2, k * (W + DOOR) / 2]) }, half: [0.85, H / 2, (W - DOOR) / 2] }))

/** Its name in ink on white paper, and round that its own colour: dark on dark nobody could read it. */
function label(s: Sink, f: Frame, name: string, tint: RGB): void {
  const g = within(f, turned([0, 0, 0], Math.PI / 2))
  for (const [k, z, tilt] of [[1, 0.55, 0.075], [-1, -0.62, -0.02]] as const) {
    const face = within(within(g, turned([0, 0, z], 0, tilt)), turned([0, (OPEN + H - 0.7) / 2, k * 0.12], k > 0 ? 0 : Math.PI))
    for (const [w, h, out, c] of [[6.9, 1.02, 0, tint], [6.68, 0.82, 0.02, white]] as const) {
      const p = (u: number, v: number): V3 => atIn(face, [u, v, out])
      // Both layers curl together along the same diagonal.
      const length = w + h - 7.18
      const a = p(w - length, -h), b = p(w, -h + length)
      s.quad(p(-w, -h), a, b, p(-w, h), face.z, c, STUFF.paper)
      tri(s, p(-w, h), b, p(w, h), face.z, c, STUFF.paper)
      const tip = atIn(face, [w - length * 0.15, -h + length * 0.15, out + length * 0.42])
      tri(s, a, tip, b, mix3(face.z, face.y, 0.4), mul(c, 0.94), STUFF.paper)
    }
    write(s, within(face, turned([0, -0.06, 0.04], 0)), name, { high: 1.19, wide: 12.6, lines: 1, middle: true, fat: 0.62, seed: 3 + k })
  }
}

export const gate = (site: Site, name: string, x: number, z: number, yaw: number, tint: RGB): void => {
  const f = turned([x, site.land(x, z) || 0, z], yaw)
  site.draw((s) => folderGate(s, f), { solid: true, floor: 'card', seen: 500 })
  site.draw((s) => worn(s, f), { seen: 90 })
  site.draw((s) => label(s, f, name, tint), { seen: 500 })
}
