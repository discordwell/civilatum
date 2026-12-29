import { dice, FLOATS, type RGB, type Sink } from '../../deadwatch/ending/mesh'
import { STUFF, type LooseKind, type Prop, type Put, type Site, type V3 } from '../types'
import { disc, slab } from './cut'
import { struck } from './kick'
import { MAKERS, NAIL, USUAL, type BoardKind, type Drawn } from './kinds'

// Things with something written on them. Each is as big as its text needs it. A board faces +x, its foot at the origin; what has
// no foot (`post: 0`; a tape, a label, a note and a paper by themselves) has its middle there, its back to the wall. A label hangs down from there.

export interface BoardLook {
  /** How high a capital is. Each kind has its own that is read from 20 m. */
  high?: number
  /** Metres the text may be wide before it breaks. */
  wide?: number
  /** How high its lower edge is above the ground, on whatever it stands on. 0: no foot at all. */
  post?: number
  seed?: number
  /** A scrap somebody has put up below it later. */
  under?: string
  /** Somebody has had a bite of it. */
  bite?: boolean
  /** What it is made of, in another colour. */
  tint?: RGB
}
export interface Board extends Prop {
  /** The same as something he can knock over: site.loose(board(...).loose, x, z). */
  loose: LooseKind
  w: number
  h: number
}

/** The painter goes over to the plain one 13 times its size away: the letters are written out as long as they are 4 points high then. */
const farOf = (high: number, r: number): 1 | 2 => ((high * 640) / (r * 13) > 4 ? 1 : 2)

/** What somebody has nailed on below it later: only as far up as nothing is written. `low`: the board's lower edge. */
function scrap(s: Sink, text: string, { far, high, wide, seed, low, main }: { far: 0 | 1 | 2; high: number; wide: number; seed: number; low: number; main: Drawn }) {
  const it = MAKERS.card({ text, high, wide, post: 0, seed: seed + 1, bite: false })
  const over = Math.min(it.h * 0.42, main.clear * 0.6)
  const at: V3 = [0.12, low + over - it.h / 2, (dice(seed + 9) - 0.5) * main.w * 0.2]
  const from = s.n
  it.draw(s, far)
  if (!far) for (const k of [-1, 1]) slab(s, { o: [0.02, it.h / 2 - over * 0.55, k * (it.w / 2 - 0.2)], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, disc(0.045, 6), { thick: 0.02, front: NAIL, stuff: STUFF.gloss })
  for (let i = from; i < s.n; i += FLOATS) for (let k = 0; k < 3; k++) s.data[i + k] += at[k]
}

const made = new Map<string, Board>()
/** What is written, on what. The same words on the same thing are the same prop. */
export function board(text: string, kind: BoardKind = 'card', look: BoardLook = {}): Board {
  const id = `${kind}: ${text}${Object.keys(look).length ? ` ${JSON.stringify(look)}` : ''}`
  const old = made.get(id)
  if (old) return old
  const [high, wide, foot] = USUAL[kind]
  const seed = look.seed ?? [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)
  const post = look.post ?? foot, stands = post > 0
  const main = MAKERS[kind]({ text, high: look.high ?? high, wide: look.wide ?? wide, post, seed, bite: !!look.bite, tint: look.tint })
  const low = stands ? post : kind === 'label' ? -main.h : -main.h / 2
  const draw = (far: 0 | 1 | 2) => (s: Sink) => {
    main.draw(s, far)
    if (look.under) scrap(s, look.under, { far, high: (look.high ?? high) * 0.62, wide: look.wide ?? wide, seed, low, main })
  }
  const tall = stands ? main.top : main.h
  const middle = stands ? tall / 2 : low + main.h / 2
  /** With its middle at the origin, as what is knocked about has it. */
  const lying = (far: 0 | 1 | 2) => (s: Sink) => {
    const from = s.n
    draw(far)(s)
    for (let i = from; i < s.n; i += FLOATS) s.data[i + 1] -= middle
  }
  const plain = farOf(look.high ?? high, Math.hypot(main.top, main.w / 2))
  const b: Board = {
    id, draw: draw(0), far: draw(plain), w: main.w, h: main.h, solid: main.solid, floor: kind === 'green' ? 'metal' : 'wood',
    loose: { id, shape: 'box', half: [0.14, tall / 2, main.w / 2], mass: Math.max(main.mass, 0.05 * tall * main.w), bounce: 0.15, noise: main.noise, back: 40,
      draw: lying(0), far: lying(plain) },
  }
  made.set(id, b)
  return b
}

/** Sets a board down as it should be: he can knock over what is small, and has to go round the posts of what is big. */
export function sign(site: Site, text: string, kind: BoardKind, x: number, z: number, how: Put & BoardLook = {}): Board {
  const { high, wide, post: foot, seed, under, bite, tint, ...put } = how
  const look = Object.fromEntries(Object.entries({ high, wide, post: foot, seed, under, bite, tint }).filter(([, v]) => v !== undefined))
  const b = board(text, kind, look)
  if ((foot ?? USUAL[kind][2]) > 0 && !b.solid && (put.size ?? 1) === 1) {
    site.loose(b.loose, x, z, put)
    site.actor(struck(b.loose, [x, put.abs ? put.y ?? 0 : site.land(x, z) + (put.y ?? 0), z]))
  } else site.put(b, x, z, put)
  return b
}
