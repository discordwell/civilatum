import { ball, box, hex, rod, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { gold, honey, ink, lathe, line, oak, puff, sides, white } from '../../../roll/props/kit'
import { at, part, put, sized, tinted } from './bake'

// Wooden pegs with two dots for eyes and no arms: viewers of the stream, the storekeeper, whoever has nothing better to do. A peg
// stands in the origin of its frame, 1.1 m high without its hat, and looks along +x. It hops.

/** The first four are those of the game's sixteen colours. */
export const PEGS: readonly RGB[] = [0xff5555, 0xffd23f, 0x4fd36b, 0xff6fd0, 0x3fb7e8, 0xff9a3c, 0xa877e0, 0xfff1d0].map(hex)
export const HATS = ['bowler', 'cowboy', 'party', 'bucket', 'beanie', 'chef', 'pot', 'crown', 'none'] as const
export type PegHat = (typeof HATS)[number]

export interface PegPose {
  /** Which of PEGS, or a colour of its own. */
  colour?: number | RGB
  hat?: PegHat
  /** How much it is pressed together, below 0 how long it is drawn out: -0.4 to 0.7. */
  squash?: number
  /** Its eyes: to its left and up, -1 to 1; and how far they are shut. */
  gaze?: readonly [left: number, up: number]
  lids?: number
  suitcase?: boolean
  plaster?: boolean
  moustache?: boolean
  bubbles?: boolean
}

const TALL = 1.1
function wood(s: Sink, c: RGB): void {
  lathe(s, WORLD, [[0, 0.33], [0.05, 0.38], [0.42, 0.31], [0.6, 0.2], [0.655, 0.225], [0.7, 0.3], [0.84, 0.335], [0.98, 0.27], [1.07, 0.13], [TALL, 0.02]], c, 12, 0, 'both')
  // Two rings a lathe leaves.
  for (const y of [0.1, 0.16]) lathe(s, at(WORLD, [0, y, 0]), [[0, 0.382 - y * 0.16], [0.018, 0.382 - y * 0.16]], tinted(c, 0.78), 12, 0, 'none')
}
const plain = (s: Sink, c: RGB): void => {
  rod(s, [0, 0, 0], [0, 0.62, 0], 0.32, c, 0, 5)
  ball(s, at(WORLD, [0, 0.84, 0]), [0.32, 0.27, 0.32], c, 0, 6)
}

const straw = hex(0xf0b648), felt = hex(0x3a2f45)
const hats: Record<PegHat, (s: Sink) => void> = {
  none() {},
  bowler(s) {
    lathe(s, WORLD, [[-0.02, 0.44], [0.03, 0.46], [0.05, 0.31, hex(0xd9443c)], [0.12, 0.31], [0.27, 0.27], [0.37, 0.14], [0.39, 0.02]], felt, 11)
  },
  cowboy(s) {
    for (const side of sides) box(s, at(WORLD, [0, 0.07, side * 0.36], 0, side * -0.62), [0.46, 0.022, 0.2], straw)
    box(s, at(WORLD, [0, 0.02, 0]), [0.5, 0.022, 0.24], straw)
    lathe(s, WORLD, [[0.02, 0.29, hex(0xb5432f)], [0.1, 0.285], [0.33, 0.24], [0.4, 0.15], [0.34, 0.04]], straw, 9)
  },
  party(s) {
    lathe(s, WORLD, [[0, 0.27, hex(0x3fb7e8)], [0.15, 0.2, white], [0.3, 0.14, hex(0x3fb7e8)], [0.45, 0.07, white], [0.62, 0.01]], white, 9)
    puff(s, at(WORLD, [0, 0.64, 0]), [0.09, 0.09, 0.09], gold, 6)
  },
  bucket(s) {
    lathe(s, WORLD, [[-0.12, 0.37], [-0.06, 0.37, hex(0x7c93ab)], [0.3, 0.29]], hex(0x9fb6cc), 10)
    line(s, WORLD, [0.37, -0.08, 0], [0.3, -0.42, 0.16], 0.018, felt, 4)
  },
  beanie(s) {
    lathe(s, WORLD, [[-0.08, 0.33, hex(0xe8533f)], [0.05, 0.35, hex(0x2f9e8f)], [0.2, 0.27], [0.3, 0.1]], hex(0x2f9e8f), 9)
    puff(s, at(WORLD, [0, 0.36, 0]), [0.11, 0.11, 0.11], white, 6)
  },
  chef(s) {
    lathe(s, WORLD, [[-0.03, 0.29], [0.28, 0.3]], white, 9)
    for (const [x, z] of [[0.14, 0.1], [-0.12, 0.15], [0, -0.17]] as const) puff(s, at(WORLD, [x, 0.38, z]), [0.24, 0.2, 0.24], white, 7)
  },
  pot(s) {
    lathe(s, WORLD, [[-0.1, 0.38], [0.26, 0.38], [0.29, 0.34]], hex(0xb5432f), 10, 1)
    line(s, WORLD, [-0.36, 0.14, 0], [-0.92, 0.2, 0], 0.05, felt, 5)
  },
  crown(s) {
    lathe(s, WORLD, [[-0.02, 0.29], [0.14, 0.31]], gold, 10, 1, 'none')
    for (let i = 0; i < 5; i++) lathe(s, at(WORLD, [0.26 * Math.cos(i * 1.257), 0.12, 0.26 * Math.sin(i * 1.257)]), [[0, 0.11], [0.2, 0.01]], gold, 4, 1)
  },
}
/** Two dots. That is all of its face. */
const eye = (s: Sink): void => puff(s, WORLD, [0.026, 0.062, 0.05], ink, 7)
const case_ = (s: Sink): void => {
  box(s, at(WORLD, [0, 0.24, 0]), [0.28, 0.2, 0.1], oak)
  for (const x of [-0.17, 0.17]) box(s, at(WORLD, [x, 0.24, 0]), [0.025, 0.206, 0.106], honey)
  line(s, WORLD, [-0.09, 0.47, 0], [0.09, 0.47, 0], 0.025, ink, 4)
}
const strip = (s: Sink): void => {
  for (const a of [-0.6, 0.6]) box(s, at(WORLD, [0, 0, 0], 0, a), [0.02, 0.14, 0.04], hex(0xffe3bd))
}
const lip = (s: Sink): void => {
  for (const side of sides) {
    puff(s, at(WORLD, [0, 0, side * 0.1], 0, side * 0.3), [0.05, 0.055, 0.13], white, 6)
    puff(s, at(WORLD, [-0.02, -0.05, side * 0.22], 0, side * 0.9), [0.04, 0.04, 0.09], white, 5)
  }
}

/** One of them. `simple`: from far away. */
export function peg(s: Sink, f: Frame, p: PegPose = {}, simple = false): void {
  const n = typeof p.colour === 'object' ? p.colour.join() : (p.colour ?? 0) % PEGS.length
  const c = typeof p.colour === 'object' ? p.colour : PEGS[(p.colour ?? 0) % PEGS.length]!
  const q = p.squash ?? 0
  const wide = 1 / Math.sqrt(Math.max(0.2, 1 - q))
  const me = sized(f, [wide, 1 - q, wide])
  put(s, simple ? part(`peg far ${n}`, (k) => plain(k, c)) : part(`peg ${n}`, (k) => wood(k, c)), me)
  const hat = p.hat ?? 'none'
  // The hat keeps its shape, whatever happens to him.
  if (hat !== 'none') put(s, part(`peg hat ${hat}`, hats[hat]), at(f, [0, (hat === 'bucket' || hat === 'beanie' ? 1.0 : 0.985) * (1 - q), 0], 0, 0, 0.06))
  if (simple) return
  const [left, up] = p.gaze ?? [0, 0]
  const open = 1 - (p.lids ?? 0) * 0.9
  for (const side of sides) {
    const a = -side * 0.42 + left * 0.45
    const spot: V3 = [Math.cos(a) * 0.325, 0.86 + up * 0.06, -Math.sin(a) * 0.325]
    put(s, part('peg eye', eye), sized(at(me, spot, a), [1, open, 1]))
  }
  if (p.moustache) put(s, part('peg moustache', lip), at(me, [0.33, 0.76, 0]))
  if (p.plaster) put(s, part('peg plaster', strip), at(me, [0.23, 0.98, 0.14], -0.5, 0, 0.75))
  if (p.suitcase) put(s, part('peg case', case_), at(f, [0.1, 0, 0.62], 0.2))
  if (p.bubbles) for (let i = 0; i < 3; i++) put(s, part('peg bubble', (k) => puff(k, WORLD, [0.09, 0.09, 0.09], hex(0xe8fbff), 6, 1)), at(f, [0.3 + i * 0.05, 1.3 + i * 0.28, 0.1 * (i % 2 ? 1 : -1)]))
}
