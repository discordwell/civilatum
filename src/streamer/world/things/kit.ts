import { Sink, WORLD, along, atIn, box, hex, mul, stamp, turned, tube, within } from '../../deadwatch/ending/mesh'
import { at, block, lathe, puff, tau, tri } from '../../roll/props/kit'
import type { Floor, Frame, LooseKind, Prop, RGB, V3 } from '../types'

export * from '../../roll/props/kit'
export { hex, WORLD, mul, turned, within, atIn, stamp }
export type { Frame, RGB, Sink, V3 }
export const cream = hex(0xffe8ad), lemon = hex(0xffed62), sky = hex(0x79e5ff), wine = hex(0x78243b)
export const dark = hex(0x412e47), peach = hex(0xffac79), steel = hex(0x4a5370), paper = hex(0xfffdf1)
export const quarter = Math.PI / 2
export type XY = readonly [number, number]

// Paper cut-outs. The same outline on the front and back, including concavities like the shark's bite.
function cross(a: XY, b: XY, c: XY) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}

export class Brush {
  constructor(readonly s: Sink, readonly f: Frame) {}
  at(o: V3, yaw = 0, pitch = 0, roll = 0) {
    return new Brush(this.s, at(this.f, o, yaw, pitch, roll))
  }
  box(o: V3, r: V3, c: RGB, stuff = 0) {
    box(this.s, at(this.f, o), r, c, stuff)
  }
  soft(o: V3, r: V3, c: RGB, bevel = 0.06, stuff = 0) {
    block(this.s, at(this.f, o), r, c, bevel, stuff)
  }
  ball(o: V3, r: V3, c: RGB, n = 6, rows = 3, stuff = 0) {
    puff(this.s, at(this.f, o), r, c, n, stuff, rows)
  }
  spin(o: V3, rows: Parameters<typeof lathe>[2], c: RGB, n = 10, stuff = 0,
    ends: Parameters<typeof lathe>[6] = 'both') {
    lathe(this.s, at(this.f, o), rows, c, n, stuff, ends)
  }
  pipe(points: V3[], r: number, c: RGB, n = 5, stuff = 0, caps = true) {
    const up = Math.abs(points[1][0] - points[0][0]) > Math.abs(points[1][1] - points[0][1])
    const path = along(points.map(p => atIn(this.f, p)), () => r, up ? this.f.y : this.f.x)
    tube(this.s, path, { c, segs: n, stuff, caps })
  }
  // A painted rectangle, or an oval, on the xy plane.
  patch([x, y, z]: V3, w: number, h: number, c: RGB, stuff = 0) {
    const p = (i: number, j: number) => atIn(this.f, [x + w * i, y + h * j, z])
    this.s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), this.f.z, c, stuff)
  }
  dot([x, y, z]: V3, w: number, h: number, c: RGB, n = 10, stuff = 0) {
    const p = (i: number) => atIn(this.f, [x + w * Math.cos(i * tau / n), y + h * Math.sin(i * tau / n), z])
    for (let i = 2; i < n; i++) tri(this.s, p(0), p(i - 1), p(i), this.f.z, c, stuff)
  }
  cut(points: XY[], z: number, c: RGB, thick = 0, edge = c, stuff = 0) {
    const area = points.reduce((v, a, i) => v + cross([0, 0], a, points[(i + 1) % points.length]), 0)
    const loop = area < 0 ? points.slice().reverse() : points.slice()
    const f = this.f
    const p = ([x, y]: XY, side = 1) => atIn(f, [x, y, z + side * thick / 2])
    if (thick) loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length]
      const normal = at(f, [0, 0, 0], 0, 0, Math.atan2(a[0] - b[0], b[1] - a[1])).x
      this.s.quad(p(a, -1), p(b, -1), p(b), p(a), normal, edge, stuff)
    })
    while (loop.length > 2) {
      const i = loop.findIndex((b, j) => {
        const a = loop[(j + loop.length - 1) % loop.length], d = loop[(j + 1) % loop.length]
        return cross(a, b, d) > 1e-8 && !loop.some(q => q !== b && q !== a && q !== d &&
          cross(a, b, q) >= -1e-8 && cross(b, d, q) >= -1e-8 && cross(d, a, q) >= -1e-8)
      })
      if (i < 0) throw Error('Invalid cut-out')
      const a = loop[(i + loop.length - 1) % loop.length], b = loop[i], d = loop[(i + 1) % loop.length]
      tri(this.s, p(a), p(b), p(d), f.z, c, stuff)
      if (thick) tri(this.s, p(d, -1), p(b, -1), p(a, -1), mul(f.z, -1), c, stuff)
      loop.splice(i, 1)
    }
  }
}

export interface Motion {
  time?: number
  hop?: number
  squash?: number
  lean?: number
  wave?: number
  flap?: number
  sleep?: number
  open?: number
  tiers?: number
}
export interface Thing extends Prop {
  half: V3
  label?: Frame
  far(s: Sink): void
  pose(s: Sink, f: Frame, motion?: Motion): void
  side: boolean
}
type Draw = (b: Brush, m: Motion) => void
type Options = {
  floor?: Floor
  side?: boolean
  solid?: Draw | true
  label?: Frame
  needles?: boolean
  plain?: number
}

// Draw a facade as seen by a person facing it. For a side elevation (e.g. a bus), the nose is on the right.
export function thing(id: string, [w, h, d]: V3, draw: Draw, far: Draw, opt: Options = {}): Thing {
  const front = opt.side ? WORLD : turned([0, 0, 0], quarter)
  const build = (fn: Draw) => (s: Sink) => fn(new Brush(s, front), {})
  const { solid } = opt
  return {
    id: 'things.' + id, half: opt.side ? [w / 2, h / 2, d / 2] : [d / 2, h / 2, w / 2],
    side: !!opt.side, floor: opt.floor, needles: opt.needles, plain: opt.plain, solid: solid === true ? true : solid && build(solid),
    label: opt.label && within(front, opt.label), draw: build(draw), far: build(far),
    pose: (s, f, m = {}) => draw(new Brush(s, within(f, front)), m),
  }
}

export function cuboid(w: number, h: number, d: number, c: RGB): Draw {
  return b => b.box([0, h / 2, 0], [w / 2, h / 2, d / 2], c)
}

// Props stand at the origin. Loose things turn about their centre.
export function loose(item: Thing, physics: Omit<LooseKind, 'draw' | 'id' | 'half'>): LooseKind {
  const part = new Sink()
  item.draw(part)
  part.data = part.data.slice(0, part.n)
  const middle = turned([0, -item.half[1], 0], 0)
  const plain = new Sink()
  return { ...physics, id: item.id, half: item.half, seen: item.seen, plain: item.plain, draw: s => stamp(s, part, middle), far: s => {
    if (!plain.n) item.far(plain)
    stamp(s, plain, middle)
  } }
}
