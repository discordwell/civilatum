// What stands about on the sample: trees and stones of its own, and the props of the climb.
import { add, atIn, box, clamp, dice, hex, turned, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import * as P from '../../roll/props'
import { lathe, puff } from '../../roll/props/kit'
import { STUFF, type Prop } from '../types'

const at = (o: V3, yaw = 0, pitch = 0, roll = 0): Frame => turned(o, yaw, pitch, roll)
const bark = hex(0xa5583b), white: RGB = [1, 1, 1]

/** Its crown is white and takes the colour that each copy is given. */
const round: Prop = {
  id: 'tree', draw(s) {
    lathe(s, at([0, -0.4, 0]), [[0, 0.52], [0.7, 0.34], [2.6, 0.27], [4, 0.2]], bark, 9, STUFF.wood, 'none')
    for (const [x, y, z, r] of [[0, 5, 0, 2.3], [1.35, 4.1, 0.6, 1.5], [-1.2, 4.3, 0.75, 1.6], [0.1, 4.2, -1.4, 1.5], [0.25, 6.6, 0.1, 1.45]] as const)
      puff(s, at([x, y, z]), [r, r * 0.86, r], white, 14, STUFF.leaves, 9)
  },
}
const pine: Prop = {
  id: 'pine', draw(s) {
    lathe(s, at([0, -0.4, 0]), [[0, 0.44], [2.2, 0.3]], bark, 8, STUFF.wood, 'none')
    for (const [y, r, h] of [[1.3, 2.25, 2.7], [3, 1.75, 2.4], [4.6, 1.2, 2.3]] as const)
      lathe(s, at([0, y, 0], y), [[0, r * 0.2], [0.02, r], [0.22, r * 0.93], [h, 0.06]], white, 12, STUFF.leaves)
  },
}
const bush: Prop = {
  id: 'bush', draw(s) {
    for (const [x, y, z, r] of [[0, 0.55, 0, 1], [0.85, 0.36, 0.25, 0.7], [-0.75, 0.4, 0.3, 0.72]] as const)
      puff(s, at([x, y, z]), [r, r * 0.8, r], white, 11, STUFF.leaves, 7)
  },
}
const stone: Prop = {
  id: 'stone', draw(s) {
    // An angular ball: a coarse one with its corners pulled about.
    const first = s.n
    puff(s, at([0, 0.45, 0], 0.4), [1.1, 0.85, 0.9], hex(0xcfc6cf), 6, STUFF.stone, 4)
    for (let i = first; i < s.n; i += 30) {
      const p = (k: number): V3 => [s.data[i + k * 10]!, s.data[i + k * 10 + 1]!, s.data[i + k * 10 + 2]!]
      const [a, b, c] = [p(0), p(1), p(2)]
      const [u, v] = [add(b, a, -1), add(c, a, -1)]
      const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      const out = n[0] * a[0] + n[1] * (a[1] - 0.45) + n[2] * a[2] < 0 ? -1 : 1
      const l = Math.hypot(...n) || 1
      for (let k = 0; k < 3; k++) for (let c2 = 0; c2 < 3; c2++) s.data[i + k * 10 + 3 + c2] = (n[c2]! / l) * out
    }
  },
}
const fence: Prop = {
  id: 'fence', draw(s) {
    const wood = hex(0xf0b478)
    box(s, at([-1.5, 0.5, 0], 0, 0, 0.03), [0.13, 0.75, 0.13], wood, STUFF.wood)
    for (const y of [0.55, 0.98]) box(s, at([0, y, 0.1], 0, 0, y > 0.8 ? 0.02 : -0.015), [1.62, 0.12, 0.05], wood, STUFF.wood)
  },
}
const flowers: Prop = {
  id: 'flowers', seen: 60, draw(s) {
    for (let i = 0; i < 6; i++) {
      const [x, z, h] = [(dice(i) - 0.5) * 1.6, (dice(i + 9) - 0.5) * 1.6, 0.3 + dice(i + 20) * 0.22]
      box(s, at([x, h / 2, z]), [0.018, h / 2, 0.018], hex(0x3f9a48))
      for (let k = 0; k < 5; k++) puff(s, at([x + Math.cos(k * 1.257) * 0.085, h, z + Math.sin(k * 1.257) * 0.085]), [0.07, 0.035, 0.07], white, 5, 0, 3)
      puff(s, at([x, h + 0.02, z]), [0.05, 0.045, 0.05], hex(0xffc22e), 6, 0, 3)
    }
  },
}
type Shape = (s: Sink, f: Frame) => void
const prop = (id: string, draw: Shape, more: Partial<Prop> = {}): Prop => ({ id, draw: (s) => draw(s, WORLD), ...more })

/** A crate of thin cardboard with its flaps up. */
const carton: Prop = {
  id: 'carton', draw(s) {
    const c = hex(0xd9a873)
    box(s, at([0, 0.6, 0]), [0.8, 0.6, 0.6], c, STUFF.card)
    box(s, at([0, 1.3, 0.62], 0, 0.7), [0.8, 0.28, 0.02], c, STUFF.card)
    box(s, at([0, 1.3, -0.62], 0, -0.5), [0.8, 0.28, 0.02], c, STUFF.card)
    box(s, at([0, 0.72, 0.605]), [0.8, 0.09, 0.01], hex(0xf3dfae), STUFF.gloss)
  },
}

export const THINGS = {
  round, pine, bush, stone, fence, flowers, carton,
  cone: prop('cone', (s, f) => P.cone(s, f)), tyres: prop('tyres', (s, f) => P.tyreStack(s, f)), barrel: prop('barrel', (s, f) => P.barrel(s, f)),
  brick0: prop('brick0', (s, f) => P.brick(s, f, 0)), brick1: prop('brick1', (s, f) => P.brick(s, f, 1)), brick2: prop('brick2', (s, f) => P.brick(s, f, 2)),
  sign: prop('sign', (s, f) => P.roadSign(s, f, 1)), flamingo: prop('flamingo', (s, f) => P.flamingo(s, f)), tent: prop('tent', (s, f) => P.tent(s, f)),
  chair: prop('chair', (s, f) => P.deckChair(s, f)), wheel: prop('wheel', (s, f) => P.wagonWheel(s, f)), car: prop('car', (s, f) => P.boxCar(s, f)),
  wagon: prop('wagon', (s, f) => P.coveredWagon(s, f)), family: prop('family', (s, f) => P.stationWagon(s, f)), bunting: prop('bunting', (s, f) => P.bunting(s, f)),
  suitcase: prop('suitcase', (s, f) => P.suitcase(s, f, 1)), jury: prop('jury', (s, f) => P.jury(s, f)),
  folder: prop('folder', (s, f) => P.folder(s, f), { seen: 900 }), screen: prop('screen', (s, f) => P.screen(s, f), { seen: 900 }),
  box: { ...carton, id: 'box', seen: 900 } as Prop, paper: prop('paper', (s, f) => P.paperBall(s, f, 3), { seen: 900 }),
}

/** The wire basket on the top, and the light one sees from everywhere. */
export function summit(s: Sink, f: Frame) {
  const n = 22
  const wire = hex(0x5b7fb5)
  const ring = (y: number, r: number, w: number) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832]
      const mid = (a + b) / 2
      box(s, at(atIn(f, [Math.cos(mid) * r, y, Math.sin(mid) * r]), -mid), [w, w, (r * Math.PI) / n + 0.1], wire, STUFF.gloss)
    }
  }
  for (const [y, r] of [[0, 10], [8, 11.5], [16, 13], [24, 14.5]] as const) ring(y, r, y === 24 ? 0.9 : 0.35)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832
    box(s, turned(atIn(f, [Math.cos(a) * 12.2, 12, Math.sin(a) * 12.2]), -a, 0, -0.186), [0.28, 12.2, 0.28], wire, STUFF.gloss)
  }
  lathe(s, at(atIn(f, [0, 0, 0])), [[0, 9], [14, 10], [25, 6], [30, 2.4]], hex(0xf2ead9), 9, STUFF.paper)
  lathe(s, at(atIn(f, [0, 30, 0])), [[0, 2.6], [1, 2.6]], hex(0xfff5d7), 14, STUFF.gloss)
  lathe(s, at(atIn(f, [0, 31, 0])), [[0, 2.1], [1.4, 1.9], [1.7, 1.2]], hex(0x35f07f), 14, STUFF.glow)
}

/** A green light, seen from far: a plain cross of rays. */
export const clampTint = (c: RGB, k: number): RGB => [clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k)]
