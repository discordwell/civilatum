import { add, atIn, box, dice, hex, turned, within, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, Distant, lathe, line, sides, white } from '../../../roll/props/kit'
import { gulls, type Seat } from '../../isle/gulls'
import { heap, type Lying } from '../../isle/bits'
import { INK, write } from '../../signs'
import { smalls } from '../../things/small'
import { pennant } from '../../things/pennant'
import { STUFF, type Actor, type LooseKind, type Prop, type Site } from '../../types'
import { FINISH } from './gate'
import { LAP, trackAt } from './line'

// What stands beside the track. Whoever paid for the boards has never been here.

const STRAW: readonly RGB[] = [[0.76, 0.52, 0.2], [0.9, 0.69, 0.3], [0.7, 0.46, 0.17], [0.86, 0.64, 0.26]], BAND: RGB = [0.85, 0.22, 0.2], ORANGE: RGB = [1, 0.376, 0.094], WOOD: RGB = [0.72, 0.5, 0.3]

/** A bale: breakfast, pressed, with a thread round it. */
const [BX, BY, BZ] = [1.25, 0.55, 0.62]
export const BALE: LooseKind = {
  id: 'rally.bale', shape: 'box', half: [BX, BY, BZ], mass: 0.5, bounce: 0.1, noise: 'sack', back: 120, seen: 300,
  draw(s) {
    const f = turned([0, 0, 0], 0)
    // Pressed in layers, each a little darker or paler and not quite as long as the next.
    for (let i = 0; i < 4; i++) {
      const w = 0.05 * (i % 2)
      block(s, turned([0.03 * (i % 2 ? 1 : -1), -BY + (i + 0.5) * (BY / 2), 0], 0), [BX - w, BY / 4 + 0.012, BZ - w * 0.8], STRAW[i]!, 0.05, STUFF.cloth)
    }
    for (const k of sides) box(s, turned([k * 0.55, 0, 0], 0), [0.045, BY + 0.02, BZ + 0.02], BAND, STUFF.cloth)
    if (s instanceof Distant) return
    // What sticks out of it.
    for (let i = 0; i < 34; i++) {
      const [a, b, c] = [dice(i) * 2 - 1, dice(i + 50) * 2 - 1, dice(i + 90) * 2 - 1], end = i % 3 === 0
      const from: V3 = end ? [Math.sign(a) * BX, b * BY * 0.85, c * BZ * 0.85] : [a * BX, i % 3 === 1 ? BY : b * BY * 0.8, i % 3 === 1 ? c * BZ * 0.9 : Math.sign(c) * BZ]
      const to: V3 = [from[0] + (end ? Math.sign(a) * 0.2 : a * 0.12), from[1] + 0.12 * b + (i % 3 === 1 ? 0.12 : 0), from[2] + (end ? c * 0.1 : Math.sign(c) * 0.13)]
      line(s, f, from, to, 0.016, i % 2 ? [0.98, 0.84, 0.46] : [0.82, 0.61, 0.24], 3, STUFF.cloth)
    }
  },
}
const BALES: readonly (readonly [s: number, side: number, turn: number, up?: number])[] = [
  // Along the way out of the pit, outside the first bend, before the pond and where the last bend ends.
  [51, 14.6, 0], [54, 14, 0.1], [57, 13.2, -0.06], [69, -9.6, 0.05], [72, -9.7, -0.05], [75, -9.9, 0.12], [73.5, -9.8, 0.02, 1.1], [90, -10, 0], [93, -10.2, 0.1],
  [398, 8.8, 0], [401, 9, 0.1], [648, 9.6, 0], [651, 9.5, -0.1], [654, 9.7, 0.06], [652.5, 9.6, 0, 1.1], [674, -9, 0.04], [677, -9.1, 0],
]

/** Boards: a sheet of card between two sticks. [s, side, wide, words, colour, ink]; they look at whoever comes. */
const BOARDS: readonly (readonly [s: number, side: number, wide: number, text: string, c: RGB, ink: RGB, slant?: number])[] = [
  [122, -13.4, 3.1, 'DUCK TAPE', hex(0xffc21a), INK], [131, -13.6, 3, 'BREAD. feed a driver', white, hex(0xd8202f)], [246, -10.4, 2.9, 'your ad here (cone)', white, INK], [280, 13, 2.8, 'SOAP', hex(0x35a9f0), white],
  [318, 13, 2.9, 'BUZZ. it buzzes', hex(0xffc21a), INK], [366, 9.6, 2.9, 'WET SEA', hex(0x2374de), white], [414, 12.6, 2.7, 'NO FEET', hex(0xef273a), white], [532, -10.4, 2.8, 'QUACK oil', hex(0x1d9a58), white],
  [566, -15, 3, 'this was going to be a tree', white, hex(0x1d9a58)], [614, -11.2, 3, 'lost: 1 bridge', white, INK], [640, -11.2, 2.8, 'CONES', ORANGE, white], [668, -14.2, 3, 'more cones', ORANGE, white],
]
const boardOf = (i: number, text: string, wide: number, c: RGB, ink: RGB): Prop => ({
  // Not by its words: whatever is called a tree gets a crown (ride/crowns.ts).
  id: `rally.board.${i}`, seen: 150, plain: 40,
  draw(s) {
    // So high that its lower line looks out over the tyres before it, also from as low as the hub of his wheel.
    const f = turned([0, 3.6, 0], 0, 0, 0.09)
    block(s, f, [0.055, 0.92, wide], c, 0.03, STUFF.card)
    for (const k of sides) {
      box(s, turned([-0.2, 2, k * (wide - 0.5)], 0), [0.07, 2.3, 0.095], WOOD, STUFF.wood)
      if (!(s instanceof Distant)) box(s, within(f, turned([0.06, 0.45, k * (wide - 0.5)], 0, k * 0.15)), [0.012, 0.13, 0.4], hex(0xe9cf9a), STUFF.tape)
    }
    write(s, { o: atIn(f, [0.075, 0, 0]), x: [-f.z[0], -f.z[1], -f.z[2]], y: f.y, z: f.x }, text, { high: text.length > 14 ? 0.62 : 0.95, wide: wide * 1.8, colour: ink, wobble: 0.8, seed: text.length, fat: 0.6, far: s instanceof Distant ? 1 : 0 })
  },
})

/** A pocket calculator: it has counted the laps, until its battery was somebody's lunch. */
const calculator: Prop = {
  id: 'rally.calculator', solid: (s) => block(s, turned([0, 1.75, 0], 0, 0, 0.16), [0.2, 1.8, 1.1], white, 0.05), floor: 'metal', seen: 160, plain: 34,
  draw(s) {
    const f = turned([0, 1.78, 0], 0, 0, 0.16), far = s instanceof Distant
    block(s, f, [0.17, 1.8, 1.1], hex(0x3d4460), 0.1, STUFF.gloss)
    block(s, within(f, turned([0.16, 1.18, 0], 0)), [0.04, 0.4, 0.94], hex(0x23283c), 0.03, STUFF.gloss)
    box(s, within(f, turned([0.2, 1.16, 0], 0)), [0.012, 0.27, 0.8], hex(0xb5c4a0), STUFF.gloss)
    for (const [i, c] of [...'4182'].entries()) digits(s, within(f, turned([0.216, 1.16, 0.08 - i * 0.24 + 0.36], 0)), c)
    if (far) return
    for (let row = 0; row < 5; row++) for (let k = 0; k < 4; k++) {
      const key = '789/456x123-0.=+'[(row - 1) * 4 + k] ?? 'CAM%'[k]!, g = within(f, turned([0.17, 0.46 - row * 0.44, 0.72 - k * 0.48], 0))
      block(s, g, [0.075, 0.15, 0.18], row === 0 ? ORANGE : k === 3 ? hex(0x7f8bb0) : hex(0xe8e6dc), 0.03, STUFF.gloss)
      write(s, { o: atIn(g, [0.079, 0, 0]), x: [-g.z[0], -g.z[1], -g.z[2]], y: g.y, z: g.x }, key, { high: 0.17, colour: INK, seed: row + k })
    }
  },
}
/** Seven bars. */
function digits(s: Sink, f: Frame, c: string): void {
  const on = { '4': 'bcfg', '1': 'bc', '8': 'abcdefg', '2': 'abged' }[c] ?? ''
  const bars: Record<string, readonly [y: number, z: number, h: number, w: number]> = { a: [0.18, 0, 0.018, 0.06], g: [0, 0, 0.018, 0.06], d: [-0.18, 0, 0.018, 0.06], b: [0.09, -0.08, 0.075, 0.018], c: [-0.09, -0.08, 0.075, 0.018], f: [0.09, 0.08, 0.075, 0.018], e: [-0.09, 0.08, 0.075, 0.018] }
  for (const k of on) { const [y, z, h, w] = bars[k]!; box(s, within(f, turned([0, y, z], 0)), [0.004, h, w], hex(0x1c2418), STUFF.flat) }
}

/** Strings of flags between two points, cut out of whatever there was. */
const COLOURS: readonly RGB[] = [ORANGE, white, hex(0x35a9f0), hex(0xffc21a)]
interface Hung { a: V3; b: V3; sag: number; seed: number }
const manyOf = ({ a, b }: Hung): number => Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.15)
const hangs = ({ a, b, sag }: Hung, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]
const strung = (s: Sink, h: Hung): void => { for (let i = 0, n = manyOf(h); i < n; i++) line(s, turned([0, 0, 0], 0), hangs(h, i / n), hangs(h, (i + 1) / n), 0.022, white, 3, STUFF.cloth) }
const bunting = (all: readonly Hung[], at: V3): Actor<0> => ({
  id: 'rally.bunting', at, wakes: 200, seen: 200, begin: () => 0, step() {},
  draw(_me, sink, s) {
    for (const h of all) {
      const n = manyOf(h), { a, b, seed } = h, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, out: V3 = [(a[2] - b[2]) / l, 0, (b[0] - a[0]) / l]
      for (let i = 0; i < n; i++) pennant(sink, hangs(h, (i + 0.12) / n), hangs(h, (i + 0.88) / n), out, 0.92, COLOURS[(i + seed) % 4]!, i + seed * 31, s.tick / 60)
    }
  },
})

/** Six in a row, one on top of the other where there are more. */
const TRACES: readonly (readonly [s: number, side: number, what: readonly Lying[]])[] = [
  [45, -11, [['crushedCan', 0, 0], ['ringPull', 1.3, 0.6], ['cracker', -0.8, 1.2]]], [100, 9.4, [['battery', 0, 0], ['screw', 1, 0.6]]],
  [262, 9, [['coin', 0, 0], ['coin', 0.7, 0.4], ['die', -0.8, 0.5]]], [300, -8.8, [['cerealRing', 0, 0], ['cerealRing', 0.7, 0.4], ['cerealRing', -0.5, 0.7]]], [356, 8.6, [['match', 0, 0], ['match', 0.9, 0.5], ['burntMatch', -0.6, 0.8]]],
  [428, 7.6, [['clothesPeg', 0, 0], ['buttonRed', 1.1, 0.7]]], [512, -7.6, [['pencilStub', 0, 0], ['noteEggs', 1.8, 0.9]]], [548, 7.8, [['drawingPin', 0, 0], ['elasticBand', 1, 0.8]]], [590, 9.2, [['can', 0, 0], ['ringPull', 1.4, 0.5]]],
  [630, 9.2, [['crushedCan', 0, 0], ['cheeseCrumb', 1.7, 0.8], ['cheeseCrumb', -1.2, 1]]], [682, 8.8, [['penLid', 0, 0], ['noteWhy', 1.7, 0.8]]],
]

export function trackside(site: Site): void {
  for (const [s, side, turn, up = 0] of BALES) {
    const t = trackAt(s, side)
    site.loose(BALE, t.at[0], t.at[2], { yaw: t.yaw + turn, y: BY + up })
  }
  for (const [i, [s, side, wide, text, c, ink]] of BOARDS.entries()) {
    const t = trackAt(s, side)
    // Turned towards whoever comes, a little.
    site.put(boardOf(i, text, wide, c, ink), t.at[0], t.at[2], { yaw: t.yaw + Math.PI - Math.sign(side) * 0.75 })
  }
  const post = trackAt(21.5, 11.6)
  site.put(calculator, post.at[0], post.at[2], { yaw: Math.atan2(post.at[2] - 88, 172 - post.at[0]) })
  const high = (s0: number, side: number, y: number): V3 => { const [x, , z] = trackAt(s0, side).at; return [x, site.land(x, z) + y, z] }
  // From the beam of the gate to the sticks behind the grid, from there along the road to two more, and over the way into the pit. None goes across the road: one had hung before the name of the race for whoever stood on the grid. Those there are higher: whoever looks into it over his shoulder (pit.ts) looked through a flag.
  const beam = (z: number): V3 => atIn(FINISH, [-0.3, 8.2, z]), poles: V3[] = [high(18, -9.6, 0), high(18, 9.6, 0), high(25, 20.4, 0), high(20, 30, 0), high(6, -11.4, 0), high(6, 11.4, 0)], tall = [6.6, 6.6, 9.4, 9.4, 5.6, 5.6]
  const from = (i: number): V3 => add(poles[i]!, [0, 1, 0], tall[i]! - 0.1)
  const hung: Hung[] = [{ a: beam(-8.6), b: from(0), sag: 1.6, seed: 1 }, { a: beam(8.6), b: from(1), sag: 1.6, seed: 2 }, { a: from(0), b: from(4), sag: 0.9, seed: 3 }, { a: from(1), b: from(5), sag: 0.9, seed: 1 }, { a: from(2), b: from(3), sag: 0.8, seed: 0 }]
  site.draw((s) => {
    for (const [i, p] of poles.entries()) { line(s, turned([0, 0, 0], 0), add(p, [0, 1, 0], -0.4), add(p, [0, 1, 0], tall[i]!), 0.09, hex(0xff6882), 7, STUFF.gloss); lathe(s, turned(add(p, [0, 1, 0], tall[i]!), 0), [[0, 0.13], [0.2, 0.1]], hex(0xffc21a), 8, STUFF.gloss, 'top') }
    for (const h of hung) strung(s, h)
  }, { seen: 260 })
  site.actor(bunting(hung, poles[0]!))
  for (const [s, side, what] of TRACES) { const t = trackAt(s, side); heap(site, t.at[0], t.at[2], what) }
  // Something large and near at the edge, every so often: they are pencils to you and me.
  for (const [s, side, yaw, what] of [[332, -9.2, 0.4, 'pencil'], [470, -7.8, 2.8, 'pencil'], [604, 10.4, 0.3, 'crayon'], [508, 8.6, 1.2, 'rubber'], [58, -11.4, 0.2, 'mug']] as const) {
    const t = trackAt(s, side)
    site.put(smalls[what]!, t.at[0], t.at[2], { yaw: t.yaw + yaw })
  }
  // On the tyres by the sea.
  const seat = (s: number, side: number, y: number, yaw = 0): Seat => { const t = trackAt(s, side); return { at: [t.at[0], site.land(t.at[0], t.at[2]) + y, t.at[2]], yaw: t.yaw + yaw } }
  site.actor(gulls('rally.gulls.sea', [seat(288, 11, 2.24, 2), seat(309, 11, 2.24, 1.2), seat(313, 11, 2.24, 1.9), seat(346, 11, 2.24, 1.5)]))
  site.actor(gulls('rally.gulls.gap', [seat(436, 9.1, 2.24, 2.1), seat(414, 10.2, 2.24, 1.1)]))
}
