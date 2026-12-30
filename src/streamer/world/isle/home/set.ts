import { atIn, box, hex, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, blue, block, gold, green, honey, ink, lathe, line, metal, oak, orange, pink, puff, red, sides, tau, teal, tyreBlack, violet, wheat, white } from '../../../roll/props/kit'
import { INK, write } from '../../signs'
import { STUFF, type Prop } from '../../types'
import type { Guest } from './out'
import { TABLE } from './who'

// What stands and lies at each place of the long table: his own chair, his own plate and what he eats; and by day, while he is where he lives, what he has left there. Everything is measured
// from the middle of the table on the ground: x along it to the east, z towards the road. The far side looks at the road, and the near one stays low, so that one sees all of them from there.

const [CLOTH, WOOD] = [STUFF.cloth, STUFF.wood]
const SOUTH = -Math.PI / 2, NORTH = Math.PI / 2
/** Where each sits, and which way he looks. */
export const SEATS: Readonly<Record<Guest, { x: number; z: number; yaw: number }>> = {
  flamingo: { x: -4.75, z: -2, yaw: SOUTH }, one: { x: -3.15, z: -2.05, yaw: SOUTH }, grandma: { x: -1.3, z: -2.05, yaw: SOUTH }, cake: { x: 0.35, z: 0, yaw: SOUTH },
  ducks: { x: 1.75, z: -2.05, yaw: SOUTH }, ox: { x: 8.35, z: -0.25, yaw: Math.PI }, green: { x: 4.05, z: 2, yaw: NORTH }, pigeon: { x: -3.35, z: 1.75, yaw: NORTH }, dummy: { x: -6.75, z: 0, yaw: 0 },
}
export const seatOf = (g: Guest): Frame => { const { x, z, yaw } = SEATS[g]; return turned([x, 0, z], yaw) }
/** Heights at which they sit. */
export const HIGH = { one: 0.62, grandma: 0.78, mother: 0.6, bench: 0.92, pigeon: 0.95, green: 0.2, dummy: 0.18 } as const
/** Where the ducklings sit on their bench, beside their mother. */
export const perch = (i: number): V3 => [2.95 + i * 0.54, HIGH.bench, -1.62]
/** His own chair stands on his books; it is much too small for anybody else. */
export const CHAIR = { x: -1.15, z: 1.78, high: 1.02 } as const

const straw = hex(0xf2c45a), clay = hex(0xc8643c), wine = hex(0x7d2146), cream = hex(0xfff0d8), jelly = hex(0x2ee07a), feather = hex(0x9391b0), rose = hex(0xff4594), carrot = hex(0xff7a1c)

function plate(s: Sink, x: number, z: number, r = 0.34, c: RGB = white): Frame {
  const f = turned([x, TABLE.high, z], 0)
  lathe(s, f, [[0, r * 0.6], [0.055, r], [0.035, r * 0.8]], c, r > 0.2 ? 12 : 8, STUFF.gloss, 'top')
  return at(f, [0, 0.04, 0])
}
function daisy(s: Sink, f: Frame, k = 1): void {
  for (let i = 0; i < 3; i++) puff(s, at(f, [0, 0, 0], (i * tau) / 6), [0.17 * k, 0.025 * k, 0.055 * k], white, 5)
  puff(s, at(f, [0, 0.02 * k, 0]), [0.06 * k, 0.045 * k, 0.06 * k], gold, 6)
}

type Draws = (s: Sink, f: Frame, how: { sits: boolean; young: number }) => void
/** Each his own: chair and plate are always there; the rest only while he is not. */
const PLACES: Readonly<Record<Guest, Draws>> = {
  flamingo(s, f, { sits }) {
    // A bucket of sand to stand in, and what makes them pink.
    lathe(s, f, [[0, 0.4], [0.62, 0.5, white], [0.68, 0.53], [0.68, 0.47]], blue, 12, 1, 'none')
    lathe(s, f, [[0.5, 0.46], [0.6, 0.12]], wheat, 12, STUFF.sand, 'top')
    if (!sits) quill(s, at(f, [0.05, 0.55, 0.05], 0.4, 0, -0.25), rose)
    const p = plate(s, -4.75, -0.66)
    for (const [x, a] of [[-0.1, 0.3], [0.12, 2.2]] as const) for (let i = 0; i < 5; i++) puff(s, at(p, [x + Math.cos(a + i * 0.62) * 0.1, 0.05, Math.sin(a + i * 0.62) * 0.1]), [0.052 - i * 0.006, 0.05 - i * 0.005, 0.05 - i * 0.006], pink, 6)
  },
  one(s, f, { sits }) {
    for (const [i, c] of [red, white].entries()) lathe(s, at(f, [i * 0.05, i * 0.31, 0], i), [[0, 0.68], [0.06, 0.78], [0.25, 0.78], [0.31, 0.68, c], [0.31, 0.42], [0, 0.42]], tyreBlack, 16, 0, 'loop')
    // He was the first, and always will be. So is the pea.
    const card = at(turned([-3.15, TABLE.high, -0.24], SOUTH + Math.PI), [0, 0.13, 0], Math.PI / 2, -0.35)
    box(s, card, [0.13, 0.13, 0.01], hex(0xcb8850), STUFF.card)
    write(s, at(card, [0, 0, 0.012]), '1', { high: 0.18, fat: 0.95, colour: INK })
    puff(s, at(plate(s, -3.15, -0.7), [0.03, 0.045, 0]), [0.05, 0.05, 0.05], green, 7, 1)
    if (sits) return
    const g = at(f, [0.72, 0.5, 0.1], 0, 0, 0.3)
    box(s, g, [0.02, 0.36, 0.27], oak)
    box(s, at(g, [0.025, -0.02, 0]), [0.006, 0.3, 0.23], white)
    box(s, at(g, [0.03, 0.33, 0]), [0.02, 0.04, 0.09], metal)
    write(s, at(g, [0.036, 0.05, 0], Math.PI / 2), 'PROTEST', { high: 0.09, seed: 2, fat: 0.7 })
  },
  grandma(s, f, { sits }) {
    // Hers from home: arms, a high back, and something she has made herself over it.
    block(s, at(f, [-0.1, 0.52, 0]), [0.62, 0.2, 0.72], violet, 0.1, CLOTH)
    block(s, at(f, [-0.72, 1.12, 0], 0, 0, 0.12), [0.16, 0.86, 0.74], violet, 0.12, CLOTH)
    for (const k of sides) {
      block(s, at(f, [-0.1, 0.78, k * 0.82]), [0.64, 0.12, 0.13], violet, 0.1, CLOTH)
      for (const x of [-0.6, 0.4]) lathe(s, at(f, [x, 0, k * 0.72]), [[0, 0.05], [0.34, 0.09]], oak, 6)
    }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3 - (i % 2); j++) puff(s, at(f, [-0.545 + i * -0.02, 1.86 - i * 0.13, (j - (2 - (i % 2)) / 2) * 0.3], 0, 0, 0.12), [0.03, 0.09, 0.12], i % 2 ? pink : white, 6, CLOTH)
    const p = plate(s, -1.55, -0.68)
    // A piece of pie, and tea.
    for (const [y, c, k] of [[0.05, honey, 1], [0.11, wine, 0.92], [0.165, wheat, 1]] as const) box(s, at(p, [0.02, y, 0], 0.5), [0.17 * k, 0.03, 0.12 * k], c)
    const cup = turned([-0.85, TABLE.high, -0.66], 0)
    lathe(s, cup, [[0, 0.17], [0.03, 0.2], [0.05, 0.07], [0.09, 0.09], [0.24, 0.145, pink], [0.25, 0.12, oak], [0.22, 0.02]], white, 10, 1, 'none')
    if (sits) return
    parasol(s, at(f, [-0.55, 0.9, 0.95], 0, -0.1, 0.12))
    puff(s, at(f, [0.05, 0.86, -0.1]), [0.2, 0.17, 0.2], teal, 8, CLOTH)
    line(s, f, [-0.25, 0.8, 0.12], [0.3, 1.0, -0.22], 0.02, metal, 4)
    line(s, f, [-0.2, 0.8, -0.3], [0.28, 1.0, 0.06], 0.02, metal, 4)
  },
  cake(s) {
    // It looks after its figure.
    const p = plate(s, 0.35, 0.86, 0.3)
    const g = at(p, [-0.16, 0.05, 0], 0.35, 0, -Math.PI / 2)
    lathe(s, g, [[0, 0.055], [0.05, 0.075], [0.4, 0.012]], carrot, 8, 0)
    for (let i = 0; i < 3; i++) puff(s, at(g, [0, -0.08, 0], 0, 0.4 * (i - 1), 0.4 * ((i % 2) - 0.5)), [0.02, 0.1, 0.02], green, 5)
  },
  ducks(s, f, { sits, young }) {
    // Hers is a nest on a stump; theirs a plank on two pots of paint, high enough for five of them to look over the edge.
    lathe(s, f, [[0, 0.5], [0.4, 0.46, wheat], [0.4, 0.3]], oak, 11, WOOD, 'top')
    for (let i = 0; i < 9; i++) line(s, at(f, [0, 0.45 + (i % 3) * 0.06, 0], i * 0.7), [-0.36, 0, 0.52], [0.36, 0.05, 0.5], 0.055, i % 2 ? straw : wheat, 4)
    const bowl = turned([1.75, TABLE.high, -0.62], 0)
    lathe(s, bowl, [[0, 0.16], [0.17, 0.33, white], [0.18, 0.28], [0.12, 0.26]], teal, 12, 1, 'top')
    for (let i = 0; i < 7; i++) puff(s, at(bowl, [Math.cos(i * 2.4) * 0.05 * (i % 4), 0.15, Math.sin(i * 2.4) * 0.05 * (i % 4)]), [0.05, 0.05, 0.05], green, 5, 1)
    if (young) {
      const [a, b] = [perch(0)[0] - 0.4, perch(4)[0] + 0.4]
      box(s, turned([(a + b) / 2, HIGH.bench - 0.05, -1.62], 0), [(b - a) / 2, 0.05, 0.24], honey, WOOD)
      for (const [x, c] of [[a + 0.35, red], [b - 0.35, blue]] as const) lathe(s, turned([x, 0, -1.62], 0), [[0, 0.26], [0.7, 0.26, white], [0.76, 0.28], [0.82, 0.28]], c, 10, 1)
    }
    for (let i = 0; i < young; i++) {
      const g = plate(s, perch(i)[0], -0.78, 0.15, [red, gold, teal, violet, orange][i])
      puff(s, at(g, [0.02, 0.02, 0]), [0.04, 0.03, 0.04], wheat, 5)
      if (!sits) lathe(s, turned([perch(i)[0], HIGH.bench, -1.62], i), [[0, 0.13], [0.03, 0.13]], [red, gold, teal, violet, orange][i], 8, CLOTH, 'top')
    }
    if (sits) return
    const bow = at(f, [0.36, 0.68, 0.2], 0.5, -0.3)
    for (const k of sides) puff(s, at(bow, [0, 0, k * 0.16]), [0.07, 0.11, 0.15], pink, 7)
    puff(s, bow, [0.07, 0.07, 0.07], white, 6)
  },
  ox(s, f, { sits }) {
    // His rug, and a washing-up bowl of the best.
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const p = (u: number, v: number): V3 => atIn(f, [-2.1 + (i + u) * 0.7, 0.08, -1.4 + (j + v) * 0.7])
      s.quad(p(0, 1), p(1, 1), p(1, 0), p(0, 0), [0, 1, 0], (i + j) % 2 ? red : cream, CLOTH)
    }
    const bowl = turned([4.9, TABLE.high, -0.25], 0)
    lathe(s, bowl, [[0, 0.4], [0.3, 0.56, white], [0.32, 0.6], [0.3, 0.5], [0.22, 0.45]], red, 14, 1, 'top')
    for (let i = 0; i < 6; i++) daisy(s, at(bowl, [Math.cos(i * 2.4) * 0.15 * Math.sqrt(i), 0.3 + 0.05 * (2.5 - Math.sqrt(i)), Math.sin(i * 2.4) * 0.15 * Math.sqrt(i)], i, 0.3 * Math.sin(i * 5), 0.3 * Math.cos(i * 3)), 1.35)
    if (sits) return
    const g = at(f, [0.9, 0.08, 0.2])
    lathe(s, g, [[0, 0.3], [0.09, 0.3], [0.4, 0.17], [0.44, 0.08]], gold, 10, 1)
    lathe(s, at(g, [0, 0, 0.7]), [[0, 0.5], [0.16, 0.46], [0.16, 0.34], [0, 0.34]], teal, 12, CLOTH, 'loop')
  },
  green(s, f, { sits }) {
    // A cushion, pressed flat by something exactly square.
    block(s, at(f, [0, 0.1, 0]), [0.82, 0.1, 0.82], hex(0x0c7f4a), 0.06, CLOTH)
    if (!sits) box(s, at(f, [0, 0.205, 0]), [0.6, 0.004, 0.6], hex(0x0a6a3e), CLOTH)
    block(s, at(plate(s, 4.05, 0.68), [0, 0.16, 0], 0.3), [0.16, 0.15, 0.16], jelly, 0.05, STUFF.glass)
  },
  pigeon(s, f, { sits }) {
    lathe(s, f, [[0, 0.44], [0.62, 0.34, clay], [0.7, 0.29], [0.95, 0.29]], clay, 11, 0, 'both')
    // One chip.
    const g = at(plate(s, -3.35, 0.72, 0.26), [0, 0.05, 0], 0.7)
    box(s, g, [0.17, 0.03, 0.03], gold)
    if (!sits) quill(s, at(f, [0, 0.96, 0], 1.1, 0, -1.2), feather)
  },
  dummy(s, f, { sits }) {
    for (let i = 0; i < 5; i++) box(s, at(f, [-0.56 + i * 0.28, 0.14, 0]), [0.12, 0.04, 0.72], i % 2 ? wheat : honey, WOOD)
    for (const z of [-0.6, 0, 0.6]) box(s, at(f, [0, 0.05, z]), [0.7, 0.05, 0.06], oak, WOOD)
    // What he came in.
    const bowl = turned([-4.95, TABLE.high, 0.05], 0)
    lathe(s, bowl, [[0, 0.14], [0.16, 0.3, white], [0.17, 0.26], [0.12, 0.24]], ink, 12, 1, 'top')
    for (let i = 0; i < 8; i++) puff(s, at(bowl, [Math.cos(i * 2.4) * 0.055 * (i % 4), 0.16 + (i % 2) * 0.05, Math.sin(i * 2.4) * 0.055 * (i % 4)], i), [0.075, 0.04, 0.045], cream, 5, CLOTH)
    if (sits) return
    // His label.
    const g = at(f, [0.05, 0.19, 0.1], 0, -Math.PI / 2 + 0.06)
    box(s, g, [0.52, 0.2, 0.01], hex(0xcb8850), STUFF.card)
    write(s, at(g, [0, 0, 0.012]), '1x HUMAN', { high: 0.2, wide: 0.92, fat: 0.7 })
  },
}
function quill(s: Sink, f: Frame, c: RGB): void {
  line(s, f, [0, -0.05, 0], [0, 0.55, 0], 0.012, white, 4)
  puff(s, at(f, [0, 0.36, 0]), [0.025, 0.25, 0.09], c, 7)
}
/** Open, stuck in beside her chair: half of the table lies in its shade. */
function parasol(s: Sink, f: Frame): void {
  line(s, f, [0, -0.9, 0], [0, 2.5, 0], 0.05, wheat, 6)
  puff(s, at(f, [0, 2.58, 0]), [0.08, 0.12, 0.08], gold, 6, 1)
  const n = 12, p = (i: number, k: number): V3 => {
    const a = (i / n) * tau, u = k / 3
    return atIn(f, [Math.cos(a) * 1.5 * Math.sin(u * 1.45), 2.5 - 0.75 * u * u, Math.sin(a) * 1.5 * Math.sin(u * 1.45)])
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const [a, b, c, d] = [p(i + 1, k), p(i, k), p(i, k + 1), p(i + 1, k + 1)], colour = i % 2 ? white : red
    s.quad(a, b, c, d, f.y, colour, CLOTH)
    s.quad(b, a, d, c, [-f.y[0], -f.y[1], -f.y[2]], colour, CLOTH)
  }
}

/** His chair, on his books, and what lies on it. */
export function hisChair(s: Sink): void {
  const f = turned([CHAIR.x, 0, CHAIR.z], NORTH)
  let y = 0
  for (const [i, c] of [blue, red, gold, teal].entries()) {
    const g = at(f, [0, y + 0.085, 0], [0.12, -0.1, 0.2, -0.04][i])
    box(s, g, [0.44 - i * 0.02, 0.085, 0.52 - i * 0.02], c)
    box(s, at(g, [0.02, 0, 0]), [0.435 - i * 0.02, 0.055, 0.525 - i * 0.02], white)
    y += 0.17
  }
  for (const x of sides) for (const z of sides) line(s, f, [x * 0.22, y, z * 0.22], [x * 0.2, CHAIR.high - 0.03, z * 0.2], 0.03, honey, 5)
  block(s, at(f, [0, CHAIR.high - 0.03, 0]), [0.25, 0.03, 0.26], orange, 0.02)
  for (const z of sides) line(s, f, [-0.22, CHAIR.high, z * 0.21], [-0.3, CHAIR.high + 0.62, z * 0.2], 0.03, honey, 5)
  for (const h of [0.3, 0.52]) block(s, at(f, [-0.255 - h * 0.05, CHAIR.high + h, 0], 0, 0, 0.12), [0.02, 0.07, 0.21], orange, 0.02)
}
/** A very small yellow one. */
export function helmet(s: Sink, f: Frame): void {
  puff(s, at(f, [0, 0.02, 0]), [0.2, 0.17, 0.18], hex(0xffcf1c), 12, 1)
  puff(s, at(f, [0.13, 0.02, 0]), [0.13, 0.02, 0.14], hex(0xffcf1c), 8, 1)
  const g = at(f, [-0.02, 0.185, 0], 0, -Math.PI / 2)
  lathe(s, at(f, [-0.02, 0.165, 0]), [[0, 0.1], [0.035, 0.07]], red, 10, 1, 'top')
  s.room(6)
  for (const [x, y] of [[0.02, 0.06], [-0.035, -0.012], [0.004, -0.008], [-0.02, -0.06], [0.035, 0.012], [-0.004, 0.008]] as const) s.corner(...atIn(g, [x, y, 0.022]), ...g.z, white, STUFF.flat)
}

const made = new Map<string, Prop>()
/** All of it for who is home and who sits there: made once, and the painter keeps it. */
export function setOf(home: readonly Guest[], there: readonly Guest[], young: number, his: boolean): Prop {
  const id = `home ${[...home].sort().map((g) => g + (there.includes(g) ? '!' : '')).join()} ${young} ${his}`
  let p = made.get(id)
  if (!p) {
    const draw = (s: Sink): void => {
      for (const g of home) PLACES[g](s, seatOf(g), { sits: there.includes(g), young })
      // Where nobody is yet a plate is laid for him.
      for (const g of Object.keys(SEATS) as Guest[]) if (!home.includes(g) && g !== 'cake') plate(s, g === 'ox' ? 4.9 : g === 'dummy' ? -4.95 : SEATS[g].x, SEATS[g].z < -1 ? -0.68 : SEATS[g].z > 1 ? 0.7 : 0)
      hisChair(s)
      const f = turned([CHAIR.x, 0, CHAIR.z], NORTH)
      // It lies on the seat, and beside his plate once he sits there.
      helmet(s, his ? turned([CHAIR.x - 0.5, TABLE.high + 0.02, 0.86], 0.4) : at(f, [0.02, CHAIR.high + 0.02, 0.02], 0.5))
      plate(s, CHAIR.x, 0.84, 0.2)
    }
    made.set(id, (p = { id, draw, seen: 210 }))
  }
  return p
}
