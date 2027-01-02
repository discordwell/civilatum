// node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/still.check.ts [from] [to] [seed]      LIST=1 names each stretch
// Is he ever a doll? In ten pictures a second of the ride by itself (ticks, as a rule 1200 to 20000): how far have his hands, his head and his middle gone over the wheel from one to the next, and for how long has none of it gone anywhere while that turns. (Not his feet: at the size he has in the film those are not enough.) Two art directors, 2027-01-02: "one pose for
// eight tenths of a second, and the label goes round under it": no three pictures in a row in which he has not changed. And: is a sole anywhere but on the tread, or neither on it nor clearly off it; and does his wheel turn as far as it rolls over what carries it.
import { dot, len, Sink, sub } from '../../deadwatch/ending/mesh'
import { game, type Rules } from '../games/alp'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { himself } from '../land/stage'
import { create, eyeOf, step } from '../ride'
import { rollsAt } from '../ride/rails'
import type { State, V3, Wheel } from '../types'
import { cheeseOf, framesOf } from './bones'

/** Ticks between two pictures; so far, in metres, a hand, his head or his middle has to have gone for a picture to be another one (five points in a picture of 480, as the directors had them); so many pictures in a row without it are a doll; and from so many metres a second on it counts. */
const EVERY = 6, MOVES = 0.2, DOLL = 3, ROLLS = 1.5
/** A sole: no farther aside than that, in radii of the wheel (from there on the wax is round), on it up to so many metres and clearly off it from so many. */
const SOLE = { aside: 0.36, on: 0.09, off: 0.13 } as const
const PARTS = [0, 4, 5, 6] as const
const [from = 1200, to = 20000, seed = 1] = process.argv.slice(2).map(Number), w = buildNow(game.map), s: State = create(w, { ride: 'wheel', seed }), r = (s.game = game.begin(s, w, 0)) as Rules, sink = new Sink()
let [was, row, pictures, rows, longest, aside, almost, feet, turned, rolled, before]: [V3[] | null, number, number, number, number, number, number, number, number, number, number] = [null, 0, 0, 0, 0, 0, 0, 0, 0, 0, NaN]
const stretches: string[] = []
const ends = (): void => { if (row >= DOLL) { rows++; longest = Math.max(longest, row); stretches.push(`${s.tick - row * EVERY} to ${s.tick}: ${row + 1} pictures, ${(s.ride as Wheel).v.toFixed(1)} m/s${s.rail ? ` on ${s.rail.id}` : ''}${s.held ? ` held by ${s.held}` : ''}${s.act ? ` ${s.act.kind}` : ''}`) } row = 0 }
for (let t = 1; t <= to; t++) {
  const keys = game.input!(r, s, w, game.bot(r, s, w)), { rail } = s
  if (!game.holds!(r, s)) step(w, s, keys)
  game.step(r, s, w, keys)
  const q = s.ride as Wheel
  if (rail && s.rail && !Number.isNaN(before)) { turned += (q.turn - before) * q.radius; rolled += rollsAt(w, s, q) / 60 }
  before = q.turn
  if (t % 2 || t < from - 30) continue
  const e = eyeOf(w, s, 16 / 9, false, (own) => game.eye!(r, s, w, own, 16 / 9))
  sink.clear()
  himself(sink, w, s, lens(e, 1600, 900), 'alp')
  if (t % EVERY || t < from) continue
  const b = framesOf(sink), c = cheeseOf(sink)
  if (!b || !c || s.fall || s.hang || (Math.abs(rollsAt(w, s, q)) < ROLLS && !q.air)) { ends(); was = null; continue }
  // Seen from his wheel and along the ground: whoever only goes on with it has not moved.
  const now = PARTS.map((i) => sub(b[i]!.o, c.o)), k = len(c.x)
  if (was) { pictures++; if (Math.max(...now.map((p, i) => len(sub(p, was![i]!)))) < MOVES) row++; else ends() }
  was = now
  if (q.air || q.wet || q.danger || q.snow) continue
  for (const i of [7, 8]) {
    const p = sub(b[i]!.o, c.o), high = Math.hypot(dot(p, c.x), dot(p, c.y)) / k - k
    feet++
    if (Math.abs(dot(p, c.z)) / k > SOLE.aside * k) aside++
    if (high > SOLE.on && high < SOLE.off) almost++
  }
}
ends()
const pc = (n: number, all: number): string => `${((n / Math.max(1, all)) * 100).toFixed(1)} %`
if (process.env.LIST) console.log(stretches.join('\n'))
console.log(`${pictures} pictures while he rolls: ${rows} times one pose for more than ${DOLL - 1} in a row, at the longest ${longest + (longest ? 1 : 0)} pictures; ${pc(aside, feet)} of his soles off the tread, ${pc(almost, feet)} neither on it nor clearly off it; on rails his wheel turned for ${turned.toFixed(1)} m and rolled ${rolled.toFixed(1)}`)
