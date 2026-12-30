import { add, hex, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { write } from '../../../signs'
import { STUFF } from '../../../types'
import type { LayerId } from '../shape'

// What stands on the pages: what somebody wanted once, game after game, from the foot of the mountain to its top. All of it in marker pen, in metres on a sheet of 4.6 by 3.3, x to the right as one
// reads and y up.

const ink = hex(0x2f2a45), red = hex(0xc4303a), blue = hex(0x2c5fae)
type Line = readonly number[]
/** x, y, x, y ... ; a line that ends where it began is closed. */
const round = (x: number, y: number, rx: number, ry = rx, from = 0, to = 1, n = Math.max(8, Math.round(12 + 10 * Math.max(rx, ry)))): Line => Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * 2 * Math.PI; return [x + rx * Math.cos(a), y + ry * Math.sin(a)] }).flat()

const stroke = (s: Sink, line: Line, c: RGB, wide: number): void => {
  const at = (i: number): V3 => [line[i * 2]!, line[i * 2 + 1]!, 0], n = line.length / 2
  // Each end of a piece is cut across the bend, so that the pen does not leave the paper.
  const side = (i: number): V3 => { const d = unit(sub(at(Math.min(n - 1, i + 1)), at(Math.max(0, i - 1)))); return [-d[1], d[0], 0] }
  for (let i = 0; i + 1 < n; i++) {
    const [p, q, u, v] = [at(i), at(i + 1), side(i), side(i + 1)], [a, b] = [wide * (1 + 0.25 * Math.sin(i * 2.3)), wide * (1 + 0.25 * Math.sin(i * 2.3 + 2.3))]
    s.quad(add(p, u, -a), add(q, v, -b), add(q, v, b), add(p, u, a), [0, 0, 1], c, STUFF.paper)
  }
  // Round where the pen came down and where it left.
  for (const i of [0, n - 1]) {
    const o = at(i), p = (k: number): V3 => [o[0] + wide * Math.cos(k), o[1] + wide * Math.sin(k), 0]
    s.quad(p(0.4), p(1.97), p(3.54), p(5.11), [0, 0, 1], c, STUFF.paper)
  }
}
/** Lines of the pen, some of them red (after a null). */
type Doodle = readonly (Line | null)[]
const DOODLES = {
  car: [[-1.7, -0.5, -1.65, 0.05, -1.05, 0.15, -0.55, 0.72, 0.5, 0.75, 1, 0.12, 1.6, 0.02, 1.68, -0.5, -1.7, -0.5], [-0.5, 0.15, -0.35, 0.55, 0.4, 0.55, 0.65, 0.15, -0.5, 0.15], round(-0.95, -0.55, 0.36), round(1, -0.55, 0.36), null, [-2.2, 0.1, -1.95, 0.1], [-2.3, -0.2, -1.95, -0.2]],
  ox: [round(0, -0.15, 0.85, 0.75), round(0, -0.55, 0.45, 0.28), [-0.75, 0.3, -1.3, 0.45, -1.45, 1, -1.1, 0.85, -0.6, 0.5], [0.75, 0.3, 1.3, 0.45, 1.45, 1, 1.1, 0.85, 0.6, 0.5], round(-0.3, 0.1, 0.07), round(0.3, 0.1, 0.07), round(-0.16, -0.55, 0.04), round(0.16, -0.55, 0.04)],
  sun: [round(0, 0, 0.55), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Line => { const a = (i * Math.PI) / 4 + 0.2; return [0.8 * Math.cos(a), 0.8 * Math.sin(a), 1.25 * Math.cos(a), 1.25 * Math.sin(a)] }), round(-0.18, 0.1, 0.05), round(0.18, 0.1, 0.05), round(0, -0.05, 0.25, 0.22, 0.55, 0.95, 6)],
  cone: [[-0.95, -0.95, 1, -0.95, 1, -0.75, -0.95, -0.75, -0.95, -0.95], [-0.62, -0.72, -0.12, 1.05, 0.12, 1.05, 0.66, -0.72], null, [-0.44, -0.1, 0.46, -0.1], [-0.3, 0.38, 0.33, 0.38]],
  duck: [round(0.75, 0.6, 0.46), [0.35, 0.35, -0.1, 0.15, -0.9, 0.3, -1.5, 0.55, -1.3, -0.3, -0.75, -0.72, 0.3, -0.75, 0.95, -0.4, 1.02, 0.25], round(0.85, 0.72, 0.06), null, [1.2, 0.72, 1.75, 0.55, 1.18, 0.4]],
  bird: [round(-0.35, -0.05, 0.72, 0.42), [0.25, 0.15, 0.62, 0.5, 0.35, 0.95, 0.72, 1.25, 1.02, 1], [1.02, 1, 1.12, 0.72], [-0.35, -0.47, -0.3, -1.35], [-0.2, -0.47, -0.55, -0.85, -0.3, -0.95], round(0.75, 1.05, 0.05)],
  loop: [[-2, -0.95, -0.4, -0.95, 0.35, -0.6, 0.75, 0.1, 0.45, 0.85, -0.15, 1.05, -0.7, 0.7, -0.8, 0, -0.35, -0.65, 0.5, -0.95, 1.8, -0.95], null, [1.4, -0.65, 1.85, -0.95, 1.4, -1.25]],
  storm: [[-1.3, -0.15, -1.6, 0.3, -1.1, 0.65, -0.6, 0.55, -0.35, 1, 0.35, 1.05, 0.65, 0.6, 1.2, 0.65, 1.55, 0.2, 1.2, -0.2, -1.3, -0.15], round(-0.35, 0.3, 0.07), round(0.35, 0.3, 0.07), round(0, 0.02, 0.2, 0.12, 0.05, 0.45, 6), null, [0.1, -0.35, -0.25, -0.8, 0.1, -0.8, -0.2, -1.3]],
  house: [[-0.9, -0.95, -0.9, 0.25, 0, 1, 0.9, 0.25, 0.9, -0.95, -0.9, -0.95], [-0.2, -0.95, -0.2, -0.3, 0.25, -0.3, 0.25, -0.95], [0.5, 0.62, 0.5, 1.05, 0.7, 1.05, 0.7, 0.45], null, round(0.85, 1.35, 0.16, 0.1), round(1.2, 1.45, 0.12, 0.08)],
  cheese: [round(0, 0, 1.15, 1.15, 0.06, 0.94, 20), [1.07, 0.42, 0, 0, 1.07, -0.42], round(-0.5, 0.42, 0.2), round(-0.35, -0.5, 0.26), round(0.32, 0.72, 0.13), round(0.25, -0.75, 0.11)],
  mouse: [round(-0.72, 0.62, 0.44), round(0.72, 0.62, 0.44), round(0, -0.1, 0.8, 0.72), round(-0.28, 0.08, 0.08), round(0.28, 0.08, 0.08), round(0, -0.22, 0.1, 0.07), [-0.35, -0.3, -1.2, -0.15], [-0.35, -0.38, -1.15, -0.5], [0.35, -0.3, 1.2, -0.15], [0.35, -0.38, 1.15, -0.5], [-0.08, -0.45, -0.08, -0.62, 0.08, -0.62, 0.08, -0.45]],
  him: [round(0, -0.72, 0.68, 0.68, 0.06, 0.94, 18), [0.63, -0.47, 0, -0.72, 0.63, -0.97], round(-0.2, -0.45, 0.1), round(-0.25, -0.98, 0.13), round(0, 0.62, 0.36, 0.32), round(-0.32, 0.98, 0.2), round(0.3, 0.99, 0.2), round(0.13, 0.66, 0.04), [-0.12, 0.3, -0.2, 0], [0.1, 0.3, 0.15, 0], [-0.3, 0.35, -0.75, 0.45, -0.95, 0.2], null, [-1.3, 1.3, -1.05, 1.05], [1.3, 1.3, 1.05, 1.05], [-1.5, 0.8, -1.2, 0.75], [1.5, 0.8, 1.2, 0.75]],
  cross: [[-1.5, 1, 1.5, -1], [-1.5, -1, 1.45, 1.05]],
} satisfies Record<string, Doodle>
type DoodleId = keyof typeof DOODLES

/** Words, a doodle, or one beside the other. `no`: he has crossed it out. */
export interface Drawing { text?: string; doodle?: DoodleId; no?: true }
const d = (doodle: DoodleId, text?: string): Drawing => ({ doodle, text }), t = (text: string): Drawing => ({ text }), no = (doodle: DoodleId): Drawing => ({ doodle, no: true })
/** In the order in which one rides past them; where there are more pages than drawings they begin again. */
export const DRAWN: Record<LayerId, readonly Drawing[]> = {
  plate: [t('make me a car game'), d('car'), t('why is it grey'), no('car'), t('make the car red'), d('car', 'v2'), t('wheels go UNDER the car'), t('it has no brakes'), d('car', 'v3 final'), t('can it drive'), t('no. on the ROAD')],
  trail: [d('ox'), t('go west'), d('sun'), t('more oxen'), no('ox'), t('what does the ox do'), t('too much river'), d('ox', 'x 40'), t('is that a horse?'), t('the sun is stuck'), d('house', 'saloon')],
  rally: [d('cone'), t('make it fun'), d('duck'), t('the ducks drive'), d('cone', 'x 400'), t('who won'), no('duck'), t('no more cones'), d('car', 'fast'), t('why is the crowd cones'), t('the cones are winning')],
  coast: [d('bird'), t('one flamingo'), d('bird', 'x 376'), t('not that many'), t('I said ONE'), no('bird'), t('less pink'), t('where is the sea'), t('they are looking at me')],
  flips: [d('loop'), t('make it more fun'), t('10 10 10'), t('bounce: 100%'), no('loop'), t('bounce: 900%'), t('he flies off. keep it'), d('loop', '??'), t('again but higher')],
  exit: [d('storm'), t('ok good. now delete it'), t('it ate the road'), t('undo undo'), d('house'), no('storm'), t('are we there yet'), d('cheese'), t('start over')],
}
/** On the terrace, before he goes in. */
export const LAST: readonly Drawing[] = [t('new idea'), d('mouse', '?'), d('him')]

/** Draws it flat, x to the right and y up, about the origin. */
export function draw(s: Sink, { text, doodle, no }: Drawing, seed: number): void {
  if (doodle) {
    const from = s.n
    let c = ink
    for (const line of DOODLES[doodle] as Doodle) if (line) stroke(s, line, c, 0.07)
    else c = red
    // Beside words it moves over and is smaller.
    if (text) for (let i = from; i < s.n; i += 10) [s.data[i], s.data[i + 1]] = [s.data[i]! * 0.8 - 0.85, s.data[i + 1]! * 0.8]
    if (no) for (const line of DOODLES.cross) stroke(s, line, red, 0.1)
  }
  if (text) write(s, { o: [doodle ? 1.25 : 0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, text, { high: doodle ? 0.75 : 1, wide: doodle ? 1.6 : 3.9, tall: 2.7, lines: 3, seed, fat: 0.62, colour: doodle ? blue : ink, stuff: STUFF.paper })
}
