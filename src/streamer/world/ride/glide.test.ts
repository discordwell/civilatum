import { beforeAll, expect, test } from 'vitest'
import { game } from '../games/alp'
import { buildNow } from '../land/build'
import type { Eye, State, V3, Wheel, World } from '../types'
import { glides, hiddenFrom } from './glide'
import { eyeOf } from './eye'
import { create, step } from './index'
import { looks } from './level'
import { picks } from './seeks'
import { sightOf } from './sight'
import { learns } from './softs'

let w: World
beforeAll(() => { w = buildNow(game.map); for (let i = 0; i < 400; i++) learns(w) }, 60_000)

/** He stands on the flagstones of the yard, or in the meadow, and one looks at him from so far round, in radians, and so far off. */
const stands = (spot: string): State => create(w, { seed: 1, ride: 'wheel', at: w.spots[spot]! })
const from = ({ ride: { at, yaw } }: State, round: number, far = 8): Eye => { const a = yaw + round, o: V3 = [at[0] + Math.cos(a) * far, at[1] + 3, at[2] - Math.sin(a) * far]; return { at: o, aim: [at[0], at[1] + 2, at[2]], up: [0, 1, 0], wide: 0.9, on: [at[0], at[1] + 2, at[2]] } }
/** What is shown of a row of eyes, one every two ticks: at which ticks it jumps. */
function jumps(s: State, eye: (t: number) => Eye, ticks: number, each: (t: number) => void = () => {}): { at: number[]; shown: Eye[] } {
  const at: number[] = [], shown: Eye[] = []
  for (let t = 0; t < ticks; t += 2) {
    s.tick += 2
    each(t)
    const e = glides(w, s, eye(t), 16 / 9), was = shown.at(-1)
    if (was && Math.hypot(...e.at.map((v, k) => v - was.at[k]!)) > 1.6) at.push(t)
    shown.push(e)
  }
  return { at, shown }
}

// Regression (2027-01-02): off the back of the ox it had cut twice in two tenths of a second, with a single picture between the two.
test('two cuts are never nearer to each other than a second and a half', () => {
  const s = stands('edge.view'), { at } = jumps(s, (t) => from(s, t < 200 ? 2.6 : t < 212 ? 1.2 : -2.4), 500)
  expect(at[0]).toBe(200)
  for (const [i, t] of at.entries()) if (i) expect(t - at[i - 1]!).toBeGreaterThanOrEqual(90)
})
test('nobody cuts while he is in the air, nor right after he has come down', () => {
  const s = stands('edge.view'), { at } = jumps(s, (t) => from(s, t < 220 ? 2.6 : 1.2), 420, (t) => { (s.ride as Wheel).air = t >= 180 && t < 260 ? t - 178 : 0 })
  expect(at.every((t) => t >= 260 + 36)).toBe(true)
})
// Regression (2027-01-02): what stands between the two is no longer taken out of the picture, so nobody may be left behind it.
test('whoever stands behind something is seen again within half a second, and from the same side', () => {
  let asked = 0
  for (const spot of ['yard.view', 'hens.trough', 'rocks.view', 'tree.view']) {
    const q = stands(spot), hidden = Array.from({ length: 62 }, (_, i) => -3.1 + i * 0.1).filter((round) => hiddenFrom(q, sightOf(w, q), from(q, round).at) > 0.5)
    for (const round of hidden.slice(0, 3)) {
      asked++
      const own = stands(spot), { shown } = jumps(own, () => from(own, round), 60)
      expect(hiddenFrom(own, sightOf(w, own), shown.at(-1)!.at), `${spot} from ${round.toFixed(1)}`).toBeLessThan(0.34)
    }
  }
  expect(asked).toBeGreaterThan(3)
})

const apart = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
// Regression (2027-01-02): off the end of the ridge it had cut to his own lens for a third of a second, and then to his face.
test('as he tips over an edge one goes on seeing him from where one did', () => {
  const s = stands('yard.view'), { at, yaw } = s.ride, look = (film: boolean): Eye => { s.tick += 2; return eyeOf(w, s, 16 / 9, false, () => (film ? from(s, 2.2) : null)) }
  let was = look(true)
  for (let i = 0; i < 40; i++) was = look(true)
  const out: [number, number] = [Math.cos(yaw), -Math.sin(yaw)], edge: V3 = [at[0] + out[0], at[1], at[2] + out[1]]
  s.hang = { tick: s.tick, phase: 'over', since: s.tick, edge, out, deep: 9, in: 3, yaw, v: 2, seen: [edge[0] + out[0] * 3, edge[1] - 1, edge[2] + out[1] * 3], from: { him: [at[0], at[1] + 2.5, at[2]], thing: [at[0], at[1] + 1, at[2]], q: [0, 0, 0, 1] } }
  s.held = 'hang'
  for (let i = 0; i < 6; i++) expect(apart(look(false).at, was.at)).toBeLessThan(0.5)
})
// Regression (2027-01-02): falling past the hives he had been behind their lamp for a second, for it had said to nobody that it hangs there.
test('a lamp on its hook hides whoever is behind it', () => {
  const lamps = w.actors.filter(({ id }) => /(^|\.)lamp(\.|$)/.test(id) && ['tree.hives.lamp', 'yard.lamp', 'tree.lamp'].includes(id))
  expect(lamps).toHaveLength(3)
  for (const { id, at: [x, y, z] } of lamps) {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x + 3, y - 4, z], yaw: 0 } })
    step(w, s, {})
    s.tick++
    expect(Math.min(...[0, 0.8, 1.6, 2.4].map((a) => { const [c, n] = [Math.cos(a) * 1.6, Math.sin(a) * 1.6]; return sightOf(w, s)([x + c, y - 2, z + n], [x - c, y - 2, z - n]) })), id).toBeLessThan(1)
  }
})
// Regression (2027-01-02): off the ox he had rolled to the left, and after the cut to the right.
test('of several places it takes one from which he goes on the same way across the picture', () => {
  for (const side of [1.4, -1.4]) {
    const s = stands('meadow.view')
    Object.assign(s.ride, { v: 6 })
    looks(s, from(s, side))
    s.tick += 2
    expect(picks(w, s, [from(s, -side).at, from(s, side).at], null).i).toBe(1)
  }
})
