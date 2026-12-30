import { add, atIn, hex, mul, turned, within, type Sink } from '../../deadwatch/ending/mesh'
import { gold, white } from '../../roll/props/kit'
import { INK, write } from '../signs'
import type { Frame, RGB, Site, V3 } from '../types'
import { STUFF } from '../types'

// The gate of a place: its folder in the trash, as high as a house, with a way cut through it 8 m wide. The name stands on a
// label right across it, over the way through, on both sides: one reads it from the ring road.
//
//   gate(site, 'trail_west_OLD', x, z, yaw, tint)       yaw: the way out of the place

const amber = hex(0xf59a0a)
const W = 7.3, H = 9.7, TAB = 1.9
/** Half the way through it, how high that is, how far before its middle the flap hangs, and of what (cursor/stuck.ts). */
export const DOOR = 4.05, OPEN = 6.7, HINGE = -0.95, SHEET: RGB = amber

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
    for (const x of [-1, 1]) s.quad(p(x * W, 0, z), p(x * DOOR, 0, z), p(x * DOOR, high, z), p(x * W, high, z), n, c, STUFF.paper)
    for (let i = 1; i < line.length; i++) {
      const [[a, u], [b, v]] = [line[i - 1], line[i]]
      if (a !== b) s.quad(p(a, u, z), p(b, v, z), p(b, high, z), p(a, high, z), n, c, STUFF.paper)
    }
    if (tab) s.quad(p(-W, high - 0.02, z), p(1.3, high - 0.02, z), p(0.6, high + TAB, z), p(-W + 0.4, high + TAB, z), n, c, STUFF.paper)
  }
  for (let i = 1; i < line.length; i++) {
    const [[a, u], [b, v]] = [line[i - 1], line[i]]
    const l = Math.hypot(b - a, v - u) || 1
    s.quad(p(a, u, -t), p(b, v, -t), p(b, v, t), p(a, u, t), add(mul(f.x, (v - u) / l), f.y, -(b - a) / l), edge, 0)
  }
  for (const x of [-1, 1]) s.quad(p(x * W, 0, -t), p(x * W, 0, t), p(x * W, high, t), p(x * W, high, -t), mul(f.x, x), edge, 0)
  s.quad(p(tab ? 1.3 : -W, high, t), p(W, high, t), p(W, high, -t), p(tab ? 1.3 : -W, high, -t), f.y, edge, 0)
  if (!tab) return
  s.quad(p(-W + 0.4, high + TAB, t), p(0.6, high + TAB, t), p(0.6, high + TAB, -t), p(-W + 0.4, high + TAB, -t), f.y, edge, 0)
  s.quad(p(1.3, high, t), p(1.3, high, -t), p(0.6, high + TAB, -t), p(0.6, high + TAB, t), f.x, edge, 0)
}

export function folderGate(s: Sink, f: Frame): void {
  // Its sheets stand across the way: the way out is their z.
  const g = within(f, turned([0, 0, 0], Math.PI / 2))
  sheet(s, within(g, turned([0, 0, -0.62], 0, -0.02)), H, 0.1, amber, true)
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
  sheet(s, within(g, turned([0, 0, 0.55], 0, 0.075)), H - 0.7, 0.1, gold)
}

/** What shuts it: a flap that hangs from the top of the way through, `down` 0 straight out over whoever comes, 1 shut. */
export function flap(s: Sink, f: Frame, down: number): void {
  const a = (1 - down) * 1.35, [c, n] = [Math.cos(a), Math.sin(a)]
  const y: V3 = add(mul(f.y, c), f.x, n), x: V3 = add(mul(f.x, c), f.y, -n)
  const g: Frame = { o: atIn(f, [HINGE, OPEN, 0]), x, y, z: f.z }
  const p = (u: number, v: number, w: number): V3 => atIn(g, [w, -v, u])
  for (const k of [-1, 1]) s.quad(p(-DOOR, 0, k * 0.09), p(DOOR, 0, k * 0.09), p(DOOR, OPEN, k * 0.09), p(-DOOR, OPEN, k * 0.09), mul(x, k), amber, STUFF.paper)
  for (const k of [-1, 1]) s.quad(p(k * DOOR, 0, -0.09), p(k * DOOR, 0, 0.09), p(k * DOOR, OPEN, 0.09), p(k * DOOR, OPEN, -0.09), mul(f.z, k), mul(amber, 0.8), 0)
  s.quad(p(-DOOR, OPEN, -0.09), p(DOOR, OPEN, -0.09), p(DOOR, OPEN, 0.09), p(-DOOR, OPEN, 0.09), mul(y, -1), mul(amber, 0.8), 0)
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
      s.quad(p(-w, -h), p(w, -h), p(w, h), p(-w, h), face.z, c, STUFF.paper)
    }
    write(s, within(face, turned([0, 0, 0.04], 0)), name, { high: 1.25, wide: 12.6, lines: 1, middle: true, fat: 0.62, seed: 3 + k })
  }
}

export const gate = (site: Site, name: string, x: number, z: number, yaw: number, tint: RGB): void => {
  const f = turned([x, site.land(x, z) || 0, z], yaw)
  site.draw((s) => folderGate(s, f), { solid: true, floor: 'card', seen: 500 })
  site.draw((s) => label(s, f, name, tint), { seen: 500 })
}
