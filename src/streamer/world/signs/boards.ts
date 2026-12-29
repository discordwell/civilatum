import { dice, FLOATS, type RGB, type Sink } from '../../deadwatch/ending/mesh'
import type { LooseKind, Prop, Put, Site } from '../types'
import { MAKERS, USUAL, type BoardKind, type Drawn } from './kinds'
import { whacked } from './kick'

// Things with something written on them. Each is as big as its text needs it. A board faces +x, its foot at the origin; what has
// no foot (a tape, a label, a note, anything with `post: 0`) has its middle there, and its back lies against the wall.

export interface BoardLook {
  /** How high a capital is. Each kind has its own that is read from 20 m. */
  high?: number
  /** Metres the text may be wide before it breaks. */
  wide?: number
  /** How high its lower edge is above the ground. 0: no foot at all. */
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

const made = new Map<string, Board>()
/** What is written, on what. The same words on the same thing are the same prop. */
export function board(text: string, kind: BoardKind = 'card', look: BoardLook = {}): Board {
  const id = `${kind}: ${text}${Object.keys(look).length ? ` ${JSON.stringify(look)}` : ''}`
  const old = made.get(id)
  if (old) return old
  const [high, wide, foot] = USUAL[kind]
  const seed = look.seed ?? [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)
  const main = MAKERS[kind]({ text, high: look.high ?? high, wide: look.wide ?? wide, post: look.post ?? foot, seed, bite: !!look.bite, tint: look.tint })
  const stands = (look.post ?? foot) > 0
  let scrap: Drawn | null = null
  if (look.under) scrap = MAKERS.card({ text: look.under, high: (look.high ?? high) * 0.62, wide: look.wide ?? wide, post: 0, seed: seed + 1, bite: false })
  const draw = (far: 0 | 1 | 2) => (s: Sink) => {
    main.draw(s, far)
    if (!scrap) return
    const from = s.n
    scrap.draw(s, far)
    const y = (stands ? (look.post ?? foot) : -main.h / 2) - scrap.h * 0.42
    const z = (dice(seed + 9) - 0.5) * main.w * 0.2
    for (let i = from; i < s.n; i += FLOATS) {
      s.data[i] += 0.12
      s.data[i + 1] += y
      s.data[i + 2] += z
    }
  }
  const tall = stands ? main.top : main.h
  const middle = stands ? tall / 2 : kind === 'paper' ? main.h / 2 : kind === 'label' ? -main.h / 2 : 0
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
    whacked(site, `${Math.round(x)} ${Math.round(z)}`, b.loose, [x, (put.abs ? put.y ?? 0 : (site.land(x, z) || 0) + (put.y ?? 0) + b.loose.half[1]), z])
  } else site.put(b, x, z, put)
  return b
}
