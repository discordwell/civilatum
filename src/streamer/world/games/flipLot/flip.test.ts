// Flip Lot stands on the car, the park and the engine, which others change: does one still get through it, and does a saved
// evening go on as it was?
import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { create, eyeOf, step } from '../../ride'
import type { Car, State, V3, World } from '../../types'
import { juryOf, rowOf } from './jury'
import { rules } from './rules'
import { carBetween } from './shoulder'
import type { Evening } from './state'

const w: World = buildNow(rules.map)
function begin(bugs: string[] = []): State {
  const s = create(w, { ride: 'stunt', seed: 5, bugs })
  s.game = rules.begin(s, w, 0)
  return s
}
function play(s: State, seconds: number): State {
  for (let i = 0; i < seconds * 60 && !rules.goal(s.game as Evening, s).done; i++) {
    const r = s.game as Evening
    const key = rules.input!(r, s, w, rules.bot(r, s, w))
    if (!rules.holds!(r, s)) step(w, s, key)
    rules.step(r, s, w, key)
  }
  return s
}

it('somebody who likes to jump sets off by himself and gets his three tens, by the second evening', () => {
  const s = play(begin(), 300)
  expect(rules.goal(s.game as Evening, s)).toMatchObject({ have: 3, need: 3, done: true })
})

it('a saved evening goes on as if nobody had saved it, and is small', () => {
  const s = play(begin(['hornStuck', 'wheelsOff']), 21)
  const text = JSON.stringify(s)
  expect(text.length).toBeLessThan(60_000)
  const again = JSON.parse(text) as State
  expect(JSON.stringify(play(again, 6))).toBe(JSON.stringify(play(s, 6)))
})

// Found by a tester, 2026-12-29: in the half pipe its wall hid all three, and whoever was just going over the rim saw them from the sea.
it('wherever his evening ends he sees all three tens, in the pipe as well, and going over the rim', () => {
  const ends: readonly (readonly [x: number, z: number, yaw: number, v: number])[] = [[200, -118, 0.4, 0], [182, -121, 1.2, 0], [216, -104, 0, 0], [138, -170, 0, 0], [154, -170, 0, 0], [236, -186, -0.1, 24], [240, -150, 0, 28]]
  for (const [x, z, yaw, v] of ends) {
    const s = begin(), r = s.game as Evening, where = `from ${x}, ${z}`
    rules.key!(Object.assign(r, { t: 30 }), 'w', s, w)
    Object.assign(s.ride, { at: [x, w.solid.under(x, 38, z)!.y + 0.1, z], yaw, v })
    Object.assign(r, { left: 0, total: r.target, seen: true, told: 1 })
    const key = { drive: 1 }
    let seen = 0
    for (let i = 0; i < 1500 && r.phase !== 'won'; i++) {
      step(w, s, rules.input!(r, s, w, key))
      rules.step(r, s, w, key)
      const eye = rules.eye!(r, s, w, eyeOf(w, s), 1.78)!.at
      if (r.phase !== 'verdict' || r.t < 200) continue
      const me = juryOf(s)!, row = rowOf(me)
      const paddles = [-1, 0, 1].map((k): V3 => [me.at[0] + row[0] * (k * 2.62 - 0.66), me.at[1] + 3.28, me.at[2] + row[2] * (k * 2.62 - 0.66)])
      if (paddles.every((p) => !w.solid.ray(eye, p) && Math.hypot(p[0] - eye[0], p[2] - eye[2]) < 30)) seen++
    }
    expect(r.phase, where).toBe('won')
    expect((s.ride as Car).at[1], where).toBeGreaterThan(7)
    expect(seen, where).toBeGreaterThan(55)
  }
})

// Regression (third check, 2026-12-29): whoever only holds W sat out his second verdict behind his own car every time, and the eye, which looks for a free place anew in each tick, jumped by up to 8.5 m from one to the next.
it('shows him through every verdict, and glides from one place to another', () => {
  const s = create(w, { ride: 'stunt', seed: 1 })
  const r = rules.begin(s, w, 0) as Evening
  s.game = r
  let [sat, hidden, jumps] = [0, 0, 0], was: V3 | null = null
  for (let t = 0; t < 60 * 80; t++) {
    if (r.phase === 'title' && r.age === 60) rules.key!(r, 'w', s, w)
    const keys = rules.input!(r, s, w, { drive: 1 })
    if (!rules.holds!(r, s)) step(w, s, keys)
    rules.step(r, s, w, keys)
    const at = rules.eye!(r, s, w, eyeOf(w, s), 1.78)!.at
    const far = was ? Math.hypot(at[0] - was[0], at[1] - was[1], at[2] - was[2]) : 0
    // From 30 m on it is a cut, and meant.
    if ((s.fall || r.near > 0) && far > 1.5 && far < 30) jumps++
    was = at
    if (!s.fall || s.tick < s.fall.still || s.tick >= s.fall.up || r.near < 0.3) continue
    sat++
    hidden += Number(carBetween(s, at, [s.fall.him.at[0], s.fall.him.at[1] + 0.5, s.fall.him.at[2]]))
  }
  expect(sat).toBeGreaterThan(100)
  expect(hidden / sat, 'share of the verdicts he is hidden for').toBeLessThan(0.1)
  expect(jumps, 'steps of more than 1.5 m in one tick').toBe(0)
})
