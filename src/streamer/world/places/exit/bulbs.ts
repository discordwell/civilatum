import { atIn, hex, mix3, mul, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, ink, lathe, line as rod, puff, violet, white } from '../../../roll/props/kit'
import { STUFF, type Beam } from '../../types'
import { hang } from './wires'

// The light he puts on at the end of the line of this place (line.ts), and for good: coloured bulbs on a string.

/** Round three sides of the deck they hang, open towards whoever looks, and high enough at the back to ride in under them. */
const POSTS: readonly (readonly [x: number, high: number, z: number])[] = [[-2.1, 2.9, 2.1], [-2.1, 5.3, -2.1], [2.1, 5.3, -2.1], [2.1, 2.9, 2.1]]
const ON_DECK = 18
/** How many hang from one of `along` to the next, and how low. */
const ON_THE_WAY = [[9, 0.5], [10, 0.8], [13, 1]] as const
const LAMPS: readonly RGB[] = [[1, 0.55, 0.1], [1, 0.13, 0.08], [0.2, 0.85, 0.24], [0.14, 0.42, 1], [1, 0.2, 0.62]]
const DARK = hex(0x5d5470)
/** Its glass from the foot to the cap: how deep it hangs, how thick it is, how bright it is there, and how white. The light sits low in it. */
const GLASS: readonly (readonly [y: number, r: number, k: number, white: number])[] = [[-0.56, 0.008, 1.05, 0.2], [-0.545, 0.06, 1.15, 0.3], [-0.51, 0.115, 1.4, 0.5], [-0.455, 0.16, 1.6, 0.66], [-0.39, 0.187, 1.45, 0.5], [-0.32, 0.187, 1.15, 0.2],
  [-0.25, 0.163, 0.92, 0], [-0.17, 0.115, 0.7, 0], [-0.09, 0.07, 0.4, 0]]
/** A bulb of coloured glass that hangs from its cap; `on` 0 to 1. */
function bulb(s: Sink, [x, y, z]: V3, c: RGB, on: number, segs: number): void {
  lathe(s, { ...WORLD, o: [x, y, z] }, [[-0.1, 0.075], [0.02, 0.06]], ink, 7, 1, 'both')
  const lit = on > 0.02, rows = segs > 8 ? GLASS : GLASS.filter((_, i) => i % 2 === 0)
  const tint = rows.map(([, , k, white_]): RGB => (lit ? mul(mix3(c, [1, 0.95, 0.82], white_), k * on) : DARK))
  s.room((rows.length - 1) * segs * 6)
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < segs; k++) for (const [j, a] of [[i - 1, k], [i - 1, k + 1], [i, k + 1], [i - 1, k], [i, k + 1], [i, k]] as const) {
    const [high, r] = rows[j]!, w = (a / segs) * 6.2832, [cos, sin] = [Math.cos(w), Math.sin(w)]
    s.corner(x + cos * r, y + high, z + sin * r, cos * 0.8, (high + 0.38) * 3, sin * 0.8, tint[j]!, lit ? STUFF.glow : STUFF.gloss)
  }
}

export interface Bulbs {
  /** The string is there from the beginning, and all of them are out. */
  cord(s: Sink): void
  /** One after the other comes on, `t` seconds after the first: from the deck back to where he came from. */
  lit(s: Sink, t: number): void
  /** What they throw on the planks: from under the deck, so that it is a warm floor he stands on and not a lamp in his face. */
  shine: readonly Beam[]
}
/** `top`: the deck; `along`: what the string goes on over from there. */
export function bulbs(top: Frame, along: readonly V3[]): Bulbs {
  const corners = POSTS.map(([x, high, z]) => atIn(top, [x, high - 0.1, z]))
  const deck = [0, 1, 2].flatMap((i) => hang(corners[i]!, corners[i + 1]!, i === 1 ? 0.55 : 0.75, ON_DECK / 3).slice(i ? 1 : 0))
  const ends = [corners[1]!, ...along.map(([x, y, z]): V3 => [x, y - 0.5, z])]
  const way = ON_THE_WAY.flatMap(([n, sag], i) => hang(ends[i]!, ends[i + 1]!, sag, n).slice(1))
  const all = [...deck.slice(0, -1), ...way.slice(0, -1)]
  return {
    cord(s) {
      for (const [x, high, z] of POSTS) {
        rod(s, top, [x, 0, z], [x, high, z], 0.06, violet, 7)
        puff(s, at(top, [x, high + 0.04, z]), [0.1, 0.1, 0.1], white, 8, 1)
      }
      for (const string of [deck, [corners[1]!, ...way]]) for (let i = 1; i < string.length; i++) rod(s, WORLD, string[i - 1]!, string[i]!, 0.022, ink, 3)
    },
    lit(s, t) {
      all.forEach(([x, y, z], i) => {
        const since = t * 22 - i
        // With a flash; and then each of them is a little brighter or darker than the next, as such ones are.
        const on = since < 0 ? 0 : (0.86 + 0.14 * Math.sin(t * 2.3 + i * 2.1)) * (1 + 0.7 * Math.max(0, 1 - since / 9))
        bulb(s, [x + Math.sin(t * 1.7 + i * 0.8) * 0.03, y, z], LAMPS[i % 5]!, on, i < ON_DECK + 9 ? 12 : 7)
      })
    },
    shine: [[-3.4, -2.6, 0.6], [3.2, -3, 2.2]].map(([x, z, way]) => {
      const o = atIn(top, [x!, -1.5, z!]), to = atIn(top, [x! + Math.cos(way!), -1.5, z! + Math.sin(way!)])
      return { at: o, way: [to[0] - o[0], to[2] - o[2]], reach: 8 }
    }),
  }
}
