import { beforeAll, expect, test } from 'vitest'
import { cones } from '../../builds/worldGame.testkit'
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { buildNow } from '../land/build'
import { create, eyeOf, step } from '../ride'
import type { Actor, Frame, Game, Input, Spot, State, World } from '../types'
import type { MachineMe } from './machine'
import { stepRound } from './round'

let w: World
beforeAll(() => { w = buildNow(bigCheese.map) })

function run(at: Spot, bugs: string[] = []): { s: State; r: Rules; go(n: number, keys?: Input): void } {
  const s = create(w, { seed: 3, ride: 'wheel', at, bugs })
  const r = (s.game = bigCheese.begin(s, w, 0)) as Rules
  return { s, r, go(n, keys = {}) {
    for (let i = 0; i < n; i++) {
      if (!bigCheese.holds!(r, s)) step(w, s, bigCheese.input!(r, s, w, keys))
      bigCheese.step(r, s, w, keys)
    }
  } }
}

// Six places set a machine down, and each has land of its own round it.
test('out of every arcade machine he comes down on the ground before it', () => {
  const machines = w.actors.filter((a) => a.id.startsWith('machine-')) as unknown as { id: string; machine: { base: Frame } }[]
  expect(machines.length).toBe(6)
  for (const { id, machine: { base: { o, x } } } of machines) {
    const { s, go } = run({ at: [o[0] + x[0] * 6, o[1] + 0.3, o[2] + x[2] * 6], yaw: Math.atan2(x[2], -x[0]) })
    const me = () => s.cast[id] as MachineMe
    for (let i = 0; i < 400 && !me()?.coins; i++) go(1, { drive: 1 })
    expect(me().coins, id).toBe(1)
    go(300)
    expect([me().does, s.fall, s.held], id).toEqual(['waits', null, null])
    expect(Math.abs(s.ride.at[1] - w.solid.under(s.ride.at[0], o[1] + 3, s.ride.at[2])!.y), id).toBeLessThan(0.1)
  }
})

// It had ears of its own: whatever was typed at Claude steered the car in it (2026-12-29).
test('the game in a machine gets the keys the island gets, and Esc is the way out of it', () => {
  const { s, r, go } = run(w.spots['ring.gate-rally']!)
  const field = buildNow(cones.map)
  const round = create(field, { seed: 1, ride: 'wheel' })
  round.game = cones.begin(round, field, 0)
  const machine = w.actors.find((a) => a.id === 'machine-coneRally') as Actor<MachineMe>
  const me: MachineMe = { ...machine.begin(() => 0), does: 'plays', open: true, round }
  s.cast[machine.id] = me
  Object.assign(s, { held: machine.id, inside: true })
  const both = (n: number, keys: Input) => { for (let i = 0; i < n; i++) (go(1, keys), stepRound(cones as Game, field, round, s)) }
  both(60, {})
  expect(round.ride.v).toBe(0)
  both(60, { drive: 1 })
  expect(round.ride.v).toBeGreaterThan(2)
  bigCheese.key!(r, 'p', s, w)
  expect([me.typed, r.pause]).toEqual([['p'], null])
  bigCheese.key!(r, 'Escape', s, w)
  expect([s.inside, me.open, me.round]).toEqual([false, false, null])
})

test('in the pause, while no tick goes by, the eye gets to where one sees him beside the window', () => {
  const { s, r, go } = run(w.spots['ring.gate-rally']!)
  const eye = () => eyeOf(w, s, 1.78, false, (own) => bigCheese.eye!(r, s, w, own, 1.78))
  for (let i = 0; i < 60; i++) (go(1, { drive: 1 }), eye())
  bigCheese.key!(r, 'p', s, w)
  for (let i = 0; i < 60; i++) (go(1), eye())
  const { at, aim } = eye()
  const [to, him] = [[aim[0] - at[0], aim[2] - at[2]], [s.ride.at[0] - at[0], s.ride.at[2] - at[2]]]
  // To the right of the middle by half a radian.
  expect(Math.atan2(to[0]! * him[1]! - to[1]! * him[0]!, to[0]! * him[0]! + to[1]! * him[1]!)).toBeCloseTo(0.51, 1)
})

test('Esc shuts the window called Trash, and where that is broken it is still the way out of the game', () => {
  const { s, r, go } = run(w.spots['ring.gate-rally']!, ['pauseSoftlock'])
  bigCheese.key!(r, 'p', s, w)
  expect(bigCheese.esc!(r, s)).toBe(true)
  bigCheese.key!(r, 'Escape', s, w)
  expect([r.pause, bigCheese.esc!(r, s)]).toEqual([null, false])
  r.odd.stuck = true
  go(1)
  expect([r.pause !== null, bigCheese.esc!(r, s)]).toEqual([true, false])
})

test('who cannot fall slides off a wall and does not lie down before it again and again', () => {
  for (const turn of [0, 1.5, 3, 4.5]) {
    const { s, go } = run({ at: w.spots['plate.machine']!.at, yaw: turn }, ['cannotFall'])
    let falls = 0
    for (let i = 0; i < 1200; i++) {
      go(1, { drive: 1 })
      falls += s.moments.filter((m) => m.tick === s.tick && m.kind === 'fall').length
    }
    expect(falls).toBeLessThan(25)
  }
})
