import { add, atIn, hex, mul, turned, within, type Sink } from '../../deadwatch/ending/mesh'
import { gold, orange, white } from '../../roll/props/kit'
import { write } from '../../roll/strokes'
import type { Frame, RGB, Site, V3 } from '../types'
import { STUFF } from '../types'

// The gate of a place: its folder in the trash, as high as a house, with a way cut through it 8 m wide. The name stands on
// its tab, on both sides.
//
//   gate(site, 'trail_west_OLD', x, z, yaw, tint)       yaw: the way out of the place

const W = 5.9, H = 8.3, DOOR = 4.05, OPEN = 6.5, TAB = 1.75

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
    if (tab) s.quad(p(-W, high - 0.02, z), p(1.7, high - 0.02, z), p(1.1, high + TAB, z), p(-W + 0.4, high + TAB, z), n, c, STUFF.paper)
  }
  for (let i = 1; i < line.length; i++) {
    const [[a, u], [b, v]] = [line[i - 1], line[i]]
    const l = Math.hypot(b - a, v - u) || 1
    s.quad(p(a, u, -t), p(b, v, -t), p(b, v, t), p(a, u, t), add(mul(f.x, (v - u) / l), f.y, -(b - a) / l), edge, 0)
  }
  for (const x of [-1, 1]) s.quad(p(x * W, 0, -t), p(x * W, 0, t), p(x * W, high, t), p(x * W, high, -t), mul(f.x, x), edge, 0)
  s.quad(p(tab ? 1.7 : -W, high, t), p(W, high, t), p(W, high, -t), p(tab ? 1.7 : -W, high, -t), f.y, edge, 0)
  if (!tab) return
  s.quad(p(-W + 0.4, high + TAB, t), p(1.1, high + TAB, t), p(1.1, high + TAB, -t), p(-W + 0.4, high + TAB, -t), f.y, edge, 0)
  s.quad(p(1.7, high, t), p(1.7, high, -t), p(1.1, high + TAB, -t), p(1.1, high + TAB, t), f.x, edge, 0)
}

export function folderGate(s: Sink, f: Frame, name: string, tint: RGB): void {
  // Its sheets stand across the way: the way out is their z.
  const g = within(f, turned([0, 0, 0], Math.PI / 2))
  sheet(s, within(g, turned([0, 0, -0.62], 0, -0.02)), H, 0.1, orange, true)
  // What is in it looks out at the top, a little crooked.
  for (const [i, x] of [-1.4, 1.2, 3.1].entries()) {
    const q = within(g, turned([x, H - 1.1, -0.28 + i * 0.22], 0, 0, (i - 1) * -0.07))
    const p = (u: number, v: number, z: number): V3 => atIn(q, [u, v, z])
    for (const k of [1, -1]) s.quad(p(-1.7, 0, k * 0.03), p(1.7, 0, k * 0.03), p(1.7, 1.75, k * 0.03), p(-1.7, 1.75, k * 0.03), mul(q.z, k), white, STUFF.paper)
  }
  sheet(s, within(g, turned([0, 0, 0.55], 0, 0.075)), H - 0.7, 0.1, gold)
  // The name, on a strip of its own colour, to both sides.
  const words = [name]
  const size = Math.min(0.155, 6.1 / (name.length * 4.4))
  for (const k of [1, -1]) {
    const face = within(g, turned([-2.4, H + TAB * 0.5, -0.62 + 0.115 * k - 0.17], k > 0 ? 0 : Math.PI, k > 0 ? -0.02 : 0.02))
    const p = (u: number, v: number): V3 => atIn(face, [u, v, 0])
    s.quad(p(-3.2, -0.66), p(3.2, -0.66), p(3.2, 0.66), p(-3.2, 0.66), face.z, tint, STUFF.paper)
    write(s, { ...face, o: atIn(face, [0, -0.02, 0.02]) }, words, size, hex(0x302035), 0.5)
  }
}

export const gate = (site: Site, name: string, x: number, z: number, yaw: number, tint: RGB): void => {
  const f = turned([x, site.land(x, z) || 0, z], yaw)
  site.draw((s) => folderGate(s, f, name, tint), { solid: true, floor: 'card', seen: 500 })
}
