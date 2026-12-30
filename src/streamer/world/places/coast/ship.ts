import { hex, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, lathe, line, red, white } from '../../../roll/props/kit'
import { hash, rise } from '../../land/noise'
import { sea } from '../../ride/sea'
import { say } from '../../ride/moments'
import { write } from '../../signs'
import { kraft, packing } from '../../things/packing'
import { STUFF, type Actor, type Prop, type State } from '../../types'
import { surfOf, until } from './breakers'
import type { Bird } from './flock'

// Out where the sea ends lies the ship that brings the rest. On the beach stands the carton with one in it; this one has the others. Every time before a great
// wave one of its cartons goes overboard, and what was in it comes in with the wave.

const AT = { x: -44, z: -353, yaw: 0.1 } as const
const LONG = 33, WIDE = 6.4, DECK = 6.2
const NAVY = hex(0x2b4a74), LINE = hex(0xd9483b), DECKS = hex(0xcf9f78), LETTERS = hex(0xfff3d6), PANE = hex(0x3a4d66)
/** A carton: the one on the beach (decor.ts), a little plainer. Half its sides. */
const BOX: V3 = [2.6, 1.5, 2]
/** How many stand on each other, from the stern to the bow, in the row one sees. */
const HEAPS = [3, 4, 5, 5, 4, 5, 4, 3, 4, 2] as const
const placeOf = (i: number): number => -19.6 + i * 5.4
const FLAT = turned([0, 0, 0], 0)

function carton(s: Sink, f: Frame, tint: number): void {
  const c = kraft.map((v) => v * tint) as unknown as RGB
  block(s, f, BOX, c, 0.05, STUFF.card)
  // Tape over the middle and down the side one sees.
  const p = (x: number, y: number, z: number): V3 => [f.o[0] + f.x[0] * x + f.y[0] * y + f.z[0] * z, f.o[1] + f.x[1] * x + f.y[1] * y + f.z[1] * z, f.o[2] + f.x[2] * x + f.y[2] * y + f.z[2] * z]
  const [a, b, d] = [BOX[0], BOX[1] + 0.02, BOX[2] + 0.02]
  s.quad(p(-0.34, b, d), p(0.34, b, d), p(0.34, b, -d), p(-0.34, b, -d), f.y, packing, STUFF.tape)
  s.quad(p(-0.34, 0.1, d), p(0.34, 0.1, d), p(0.34, b, d), p(-0.34, b, d), f.z, packing, STUFF.tape)
  void a
}

/** Half its width and the height of its rail, `u` from 0 at the stern to 1 at the bow. */
const halfAt = (u: number): number => WIDE * Math.min(1, 0.86 + u * 0.6) * (u < 0.72 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - 0.72) / 0.28) ** 2)))
const railAt = (u: number): number => DECK + 1.1 + 2.6 * rise(0.68, 1, u) + 0.5 * rise(0.12, 0, u)

const SHIP: Prop = { id: 'coast-ship', seen: 900, plain: 900, draw(s) {
  const steps = 18
  const at = (k: number, side: number, y: number, tuck: number): V3 => {
    const u = k / steps
    // The bow leans out over the water.
    return [-LONG + 2 * LONG * u + (u > 0.72 ? (y - 1) * 0.42 * ((u - 0.72) / 0.28) : 0), y, side * halfAt(u) * tuck]
  }
  const bands: readonly (readonly [low: (u: number) => number, high: (u: number) => number, tuck: readonly [number, number], colour: RGB])[] = [
    [() => -1.5, () => 0.9, [0.82, 0.94], LINE], [() => 0.9, () => 1.25, [0.94, 0.95], LETTERS], [() => 1.25, railAt, [0.95, 1], NAVY],
  ]
  for (const side of [-1, 1]) for (const [low, high, [t0, t1], colour] of bands) for (let k = 0; k < steps; k++) {
    const [u, v] = [k / steps, (k + 1) / steps]
    const [a, b, c, d] = [at(k, side, low(u), t0), at(k + 1, side, low(v), t0), at(k + 1, side, high(v), t1), at(k, side, high(u), t1)]
    const [nx, nz] = [-(b[2] - a[2]) * side, side * (b[0] - a[0])]
    const l = Math.hypot(nx, nz) || 1, n: V3 = [(nx / l) * side, 0, nz / l]
    if (side > 0) s.quad(a, b, c, d, n, colour, STUFF.card)
    else s.quad(b, a, d, c, n, colour, STUFF.card)
  }
  // Its stern is a flat board, and so is its deck.
  s.quad(at(0, -1, -1.5, 0.82), at(0, 1, -1.5, 0.82), at(0, 1, railAt(0), 1), at(0, -1, railAt(0), 1), [-1, 0, 0], NAVY, STUFF.card)
  for (let k = 0; k < steps; k++) s.quad(at(k, 1, DECK, 0.98), at(k + 1, 1, DECK, 0.98), at(k + 1, -1, DECK, 0.98), at(k, -1, DECK, 0.98), [0, 1, 0], DECKS, STUFF.wood)
  // As large as somebody writes who is afraid that it is not read.
  write(s, { o: [-3.6, 2.15, WIDE * 1.02 + 0.06], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, 'FLAMINGO 40,000 PC', { high: 3.7, colour: LETTERS, middle: true, stuff: STUFF.matt })
  HEAPS.forEach((many, i) => {
    for (let j = 0; j < many; j++) for (const z of j === many - 1 || i === 0 || i === HEAPS.length - 1 ? [2.4, -2.4] : [2.4]) {
      const k = i * 7 + j * 3 + (z > 0 ? 0 : 50)
      carton(s, turned([placeOf(i) + (hash(k, 1, 97) - 0.5) * 0.5, DECK + BOX[1] + j * BOX[1] * 2, z + (hash(k, 2, 97) - 0.5) * 0.5], (hash(k, 3, 97) - 0.5) * 0.12), 0.88 + 0.24 * hash(k, 4, 97))
    }
  })
  // The house at the stern, with its windows, its chimney and somebody's washing line of flags.
  block(s, turned([-26.6, DECK + 4.6, 0], 0), [3.3, 4.6, 5], white, 0.12, STUFF.card)
  block(s, turned([-26.2, DECK + 10.2, 0], 0), [3.9, 1.3, 6.1], white, 0.12, STUFF.card)
  for (let k = 0; k < 5; k++) s.quad([-29.4 + k * 1.5, DECK + 9.8, 6.13], [-28.3 + k * 1.5, DECK + 9.8, 6.13], [-28.3 + k * 1.5, DECK + 10.8, 6.13], [-29.4 + k * 1.5, DECK + 10.8, 6.13], [0, 0, 1], PANE, STUFF.window)
  for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) s.quad([-28.9 + k * 1.9, DECK + 1.5 + j * 2.5, 5.03], [-27.9 + k * 1.9, DECK + 1.5 + j * 2.5, 5.03], [-27.9 + k * 1.9, DECK + 2.6 + j * 2.5, 5.03], [-28.9 + k * 1.9, DECK + 2.6 + j * 2.5, 5.03], [0, 0, 1], PANE, STUFF.window)
  lathe(s, { ...FLAT, o: [-28, DECK + 11.4, 0] }, [[0, 1.5], [3.4, 1.4]], red, 14, STUFF.card)
  lathe(s, { ...FLAT, o: [-28, DECK + 13, 0] }, [[0, 1.52], [0.8, 1.5]], white, 14, STUFF.card)
  line(s, FLAT, [27, railAt(0.9), 0], [27, 19, 0], 0.16, white, 6)
  line(s, FLAT, [27, 18.6, 0], [-26, DECK + 11.6, 0], 0.05, white, 4)
  for (let k = 1; k < 13; k++) {
    const u = k / 13, x = 27 - 53 * u, y = 18.6 + (DECK + 11.6 - 18.6) * u - Math.sin(u * Math.PI) * 1.2
    s.quad([x - 0.7, y, 0.02], [x + 0.7, y, 0.02], [x, y - 1.5, 0.02], [x, y - 1.5, 0.02], [0, 0, 1], k % 2 ? red : white, STUFF.cloth)
  }
} }
const CARTON: Prop = { id: 'coast-overboard', seen: 600, draw: (s) => carton(s, FLAT, 1) }
const SMOKE: Prop = { id: 'coast-smoke', seen: 900, plain: 900, draw: (s) => lathe(s, FLAT, [[-1, 0], [-0.7, 0.72], [0, 1], [0.7, 0.72], [1, 0]], hex(0xfffaf0), 9, STUFF.cloth) }

/** How it lies in the swell. */
function lies(tick: number): Frame {
  const w = sea(tick / 60, AT.x, AT.z, 6)
  return turned([AT.x, w.y * 0.6, AT.z], AT.yaw, w.dz * 0.5, -w.dx * 0.5)
}
const on = (f: Frame, x: number, y: number, z: number): V3 =>
  [f.o[0] + f.x[0] * x + f.y[0] * y + f.z[0] * z, f.o[1] + f.x[1] * x + f.y[1] * y + f.z[1] * z, f.o[2] + f.x[2] * x + f.y[2] * y + f.z[2] * z]

/** Seconds before its wave is at the sand at which a carton begins to slide, how long it falls, and how long one sees it swim. */
const SLIDES = 14.4, FALLS = 1.5, SWIMS = 3.4
/** Which heap it comes from. */
const FROM = 6

interface Ship { tick: number; /** Seconds since the last one began to slide; more than it takes when none does. */ t: number }
export const ship: Actor<Ship> = {
  id: 'coast.ship', at: [AT.x, 0, AT.z], wakes: 1200, seen: 1200,
  begin: () => ({ tick: 0, t: 99 }),
  step(me, s) {
    me.tick = s.tick
    const sea_ = surfOf(s), was = me.t
    me.t = sea_ && sea_.great >= 0 ? SLIDES - until(sea_.great, s.tick / 60, AT.x) : 99
    if (me.t >= FALLS + 0.55 && was < FALLS + 0.55 && was > 0) say(s, 'splash', 1, [AT.x + placeOf(FROM), 0, AT.z + 12], 1)
  },
  draw() {},
  copies(me) {
    const f = lies(me.tick), one = (g: Frame, k = 1): number[] => [...g.o, ...g.x.map((v) => v * k), ...g.y.map((v) => v * k), ...g.z.map((v) => v * k)]
    const smoke: number[] = []
    for (let k = 0; k < 6; k++) {
      const u = ((me.tick / 60) * 0.11 + k / 6) % 1, size = 0.9 + 2.6 * u
      const o = on(f, -28 - 11 * u ** 1.4, DECK + 15.4 + 8.5 * Math.sqrt(u), Math.sin(k * 2.4) * u * 1.5)
      smoke.push(...one({ ...turned(o, k * 1.3, 0.3 * k), o }, size * rise(1, 0.72, u) * rise(0, 0.08, u)))
    }
    const out = [{ prop: SHIP, at: Float32Array.from(one(f)), n: 1 }, { prop: SMOKE, at: Float32Array.from(smoke), n: smoke.length / 12 }]
    if (me.t > 0 && me.t < FALLS + 0.5 + SWIMS) {
      // It slides, tips over the rail, and falls; and then it swims, until it is as wet as cardboard gets.
      const slides = rise(0, FALLS, me.t), falls = Math.max(0, me.t - FALLS * 0.72), high = DECK + BOX[1] + HEAPS[FROM] * BOX[1] * 2
      const y = Math.max(high - 9 * falls * falls * 2, 0.5 - 2.6 * rise(FALLS + 1.6, FALLS + 0.5 + SWIMS, me.t))
      const o = on(f, placeOf(FROM), y, 2.4 + 6.6 * slides + 3 * rise(0, 1, falls))
      out.push({ prop: CARTON, at: Float32Array.from(one(turned(o, AT.yaw + falls * 0.3, y > 1 ? falls * 1.6 : 0.25 * Math.sin(me.tick * 0.05), 0.1))), n: 1 })
    }
    return out
  },
}

/** Some of them look out: they stand on the cartons and by the rail. */
export function crew(s: State, out: Bird[]): void {
  const f = lies(s.tick)
  for (const [i, k] of [[1, 0], [3, 1], [5, 2], [8, 3], [9, 4]] as const)
    out.push({ at: on(f, placeOf(i) + (k % 2 ? 0.9 : -0.7), DECK + HEAPS[i]! * BOX[1] * 2, 2.2), yaw: -Math.PI / 2 + (hash(k, 1, 98) - 0.5) * 1.2, size: 1.5, seed: 80 + k })
  out.push({ at: on(f, 29, railAt(0.94) - 0.6, 0), yaw: AT.yaw, size: 1.9, seed: 86 })
}
