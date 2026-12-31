import { expect, test } from 'vitest'
import { bigCheese } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Eye, Input, State } from '../../types'
import { cursorOf } from '../cursor'
import { tipOf } from '../cursor/deck'
import { PRESS } from '../trashkeys'
import { finaleHands, finaleOf } from '.'
import { uvw } from './plan'
import { covers } from './turn'

const w = buildNow(bigCheese.map)
const HATS = ['box', 'party', 'tiny']
const begun = (level: number, kept?: unknown): State => {
  const s = create(w, { seed: 4, ride: 'wheel', found: HATS })
  s.game = bigCheese.begin(s, w, level, kept)
  return s
}
const rules = (s: State): Rules => s.game as Rules
function tick(s: State, i: Input): void {
  const keys = bigCheese.input!(rules(s), s, w, i)
  step(w, s, keys)
  bigCheese.step(rules(s), s, w, keys)
}
/** Until it is so, or for so many seconds at most. */
function until(s: State, so: () => boolean, hand: () => Input, most = 240): number {
  let n = 0
  while (!so() && n < most * 60) {
    tick(s, hand())
    n++
  }
  return n / 60
}
const top = { beta: false, seen: ['plate'], brought: [], top: true }

test('from the top of the climb to the button, the ending as it was, and then the pointer is his', () => {
  const s = begun(0, top), me = finaleOf(s)!
  expect(bigCheese.goal(rules(s), s).done).toBe(false)
  expect(until(s, () => rules(s).end !== null, () => finaleHands(s))).toBeLessThan(200)
  expect(bigCheese.goal(rules(s), s).done).toBe(true)
  // Every hat he had is in the ending.
  expect([...rules(s).end!.all].sort()).toEqual([...HATS].sort())
  until(s, () => rules(s).won && !rules(s).end, () => ({}), 40)
  expect([me.own, me.phase, s.held, s.hats.length]).toEqual([true, null, null, 3])
})

test('a run in which the button was reached before there was a last window goes on, and has the pointer', () => {
  const s = begun(0)
  rules(s).open = null
  tick(s, {})
  rules(s).won = true
  delete s.cast.finale
  for (let i = 0; i < 5; i++) tick(s, {})
  expect(finaleOf(s)!.own).toBe(true)
})

test('a run that is saved in any part of it goes on there', () => {
  const s = begun(0, top), seen = new Set<string>()
  until(s, () => rules(s).end !== null, () => {
    const { phase } = finaleOf(s)!
    if (phase && !seen.has(phase) && s.tick - finaleOf(s)!.tick > 20) {
      seen.add(phase)
      const again = JSON.parse(JSON.stringify(s)) as State
      for (let i = 0; i < 90; i++) tick(again, finaleHands(again))
      expect(again.ride.at.every(Number.isFinite), phase).toBe(true)
    }
    return finaleHands(s)
  })
  expect([...seen]).toEqual(expect.arrayContaining(['climb', 'lifts', 'rodeo', 'gives', 'his', 'folds', 'flies']))
  // And whoever stops in the middle of it begins at the top again.
  const left = begun(0, top)
  for (let i = 0; i < 400; i++) tick(left, finaleHands(left))
  const next = begun(0, JSON.parse(JSON.stringify(bigCheese.keep!(rules(left), left))))
  expect(finaleOf(next)!.phase).toBe('climb')
})

// It waited until he was 1.6 m clear of it; whoever stood right before the gap waited for ever.
test('whoever stops before the piece that is missing gets it back', () => {
  const s = begun(0, top), me = finaleOf(s)!
  until(s, () => !!me.cut?.gone, () => finaleHands(s))
  expect(me.cut?.gone).toBe(true)
  expect(until(s, () => !me.cut, () => ({ drive: s.ride.v > 0.3 ? -1 : me.near[0] - me.cut!.to > 0.6 ? 0.3 : 0 }), 12)).toBeLessThan(9)
})

test('whoever clicks a folder in the pause in the middle of it falls out of the sky over that, and nothing of it is left', () => {
  const s = begun(0, { ...top, seen: ['plate', 'trail'] }), me = finaleOf(s)!
  until(s, () => me.phase === 'rodeo' && !!me.hats.length, () => finaleHands(s))
  for (const k of ['p', `${PRESS.go}trail`]) bigCheese.key!(rules(s), k, s, w)
  for (let i = 0; i < 600; i++) tick(s, {})
  expect([me.phase, me.open, s.held, s.place, s.hats.length, s.cuts]).toEqual([null, 0, null, 'trail', 3, undefined])
})

test('the button that says Empty answers what it has answered all the time', () => {
  const s = begun(0, top), me = finaleOf(s)!
  until(s, () => me.phase === 'his', () => finaleHands(s))
  until(s, () => me.on === 'Empty', () => ({ lean: me.aim[0] < 32 ? 1 : 0, drive: me.aim[1] > -22 ? -1 : 0 }), 12)
  until(s, () => me.asked > 0, () => ({ jump: s.tick % 40 < 5 }), 4)
  expect(me.says).toBe('"mouse" and 3 hats are still in use.')
  expect(me.phase).toBe('his')
})

// What counted lay metres above what the tip covered: with the tip on the sill Empty was lit, and in the upper half of Cancel nothing was.
test('before the window it points at what its tip covers for whoever looks', () => {
  const s = begun(0, top), me = finaleOf(s)!
  until(s, () => me.phase === 'his', () => finaleHands(s))
  for (const lean of [0, 1, 1]) {
    const seen = (): Eye => bigCheese.eye!(rules(s), s, w, { at: [0, 0, 0], aim: [1, 0, 0], up: [0, 1, 0], wide: 1 }, 1.78)!
    for (let i = 0; i < 90; i++) { tick(s, { lean }); seen() }
    for (let i = 0; i < 240; i++) { tick(s, {}); seen() }
    const [a, b, c] = [uvw(seen().at), uvw(tipOf(cursorOf(s)!.hand!.deck!)), covers(me.aim)], k = (a[2] - c[2]) / (a[2] - b[2])
    expect(Math.hypot(a[0] + (b[0] - a[0]) * k - c[0], a[1] + (b[1] - a[1]) * k - c[1])).toBeLessThan(1.2)
  }
})

// He was over the button for half a second and then out at the end of the world.
test('whoever only holds W on the way to the button is over it long enough to click', () => {
  const s = begun(0, top), me = finaleOf(s)!
  until(s, () => me.phase === 'flies', () => finaleHands(s))
  until(s, () => me.on === 'button', () => ({ drive: 1 }), 8)
  expect(until(s, () => me.on !== 'button', () => ({ drive: 1 }), 20)).toBeGreaterThan(2.5)
})

// Two minutes and eleven seconds somebody flew about over the island, tried every key, and did not get off it. Then it took whoever flew about there by itself, round and round over the button: that could
// be pressed for a third of a second in every eleven, and 131 presses of a stranger's went beside it (both 2026-12-31).
test('whoever has flown about finds the button waiting for him, and one press is enough', () => {
  for (const keys of [{}, { drive: 1 }] as const) {
    const s = begun(0, top), me = finaleOf(s)!
    until(s, () => me.phase === 'flies', () => finaleHands(s))
    for (let i = 0; i < 60 * 25; i++) tick(s, { drive: 1, lean: i % 400 < 200 ? 0.7 : -0.7 })
    expect(until(s, () => me.on === 'button', () => keys, 60), JSON.stringify(keys)).toBeLessThan(35)
    expect(until(s, () => me.on !== 'button', () => keys, 15), JSON.stringify(keys)).toBe(15)
    for (let i = 0; i < 12; i++) tick(s, { ...keys, jump: i < 6 })
    expect(until(s, () => me.done > 0, () => keys, 5)).toBeLessThan(3)
  }
})

test('S sets him down wherever he is as soon as the pointer is his, and the button is still to be pressed: in the next playtest too', () => {
  const s = begun(0, top), me = finaleOf(s)!
  until(s, () => me.phase === 'flies', () => finaleHands(s))
  for (let i = 0; i < 60 * 6; i++) tick(s, { drive: 1, lean: i < 100 ? -1 : 0 })
  expect(until(s, () => s.held === null, () => ({ drive: -1 }), 12)).toBeLessThan(8)
  expect([s.fall, rules(s).end, me.own, me.first]).toEqual([null, null, true, true])
  const next = begun(0, JSON.parse(JSON.stringify(bigCheese.keep!(rules(s), s)))), his = finaleOf(next)!
  Object.assign(next.ride, { at: [...w.spots['ring.bell']!.at], yaw: w.spots['ring.bell']!.yaw })
  rules(next).open = null
  for (let i = 0; i < 30; i++) tick(next, {})
  until(next, () => his.phase === 'flies', () => ({ squeak: !his.phase, drive: his.phase === 'lies' ? 1 : 0 }), 12)
  expect(until(next, () => his.on === 'button', () => ({}), 40)).toBeLessThan(35)
})

// It went round for ever: down the glass, up, over the edge, thirteen times.
test('whoever holds one key down gets as far as the turn all the same', () => {
  const s = begun(0, top), me = finaleOf(s)!
  expect(until(s, () => me.phase === 'his', () => ({ drive: 1, lean: -1 }))).toBeLessThan(200)
})

// On the mountain it lay thirty metres under him, for that is where the ground was.
test('called on the top of the mountain it lies where he can roll onto it', () => {
  const s = begun(1), me = finaleOf(s)!, { at, yaw } = w.spots['heap.top']!
  rules(s).open = null
  Object.assign(s.ride, { at: [...at], yaw })
  until(s, () => me.phase === 'lies', () => ({ squeak: true }), 3)
  expect(Math.abs(me.fly.at[1] - s.ride.at[1])).toBeLessThan(2.5)
})

test('whoever has reached the button before has the pointer: a long squeak brings it, he rolls on, and it sets him down', () => {
  const s = begun(1), me = finaleOf(s)!
  Object.assign(s.ride, { at: [...w.spots['ring.bell']!.at], yaw: w.spots['ring.bell']!.yaw })
  rules(s).open = null
  for (let i = 0; i < 30; i++) tick(s, {})
  until(s, () => me.phase === 'lies', () => ({ squeak: true }), 3)
  expect(until(s, () => me.phase === 'flies', () => ({ drive: 1 }), 8)).toBeLessThan(6)
  const from = s.ride.at
  for (let i = 0; i < 240; i++) tick(s, { drive: 1 })
  expect(Math.hypot(s.ride.at[0] - from[0], s.ride.at[2] - from[2])).toBeGreaterThan(80)
  until(s, () => me.phase !== 'flies', () => ({ squeak: true }), 3)
  for (let i = 0; i < 200; i++) tick(s, {})
  expect([s.held, s.fall]).toEqual([null, null])
  expect(s.cuts).toBeUndefined()
})

test('what he selects goes with him, and lies where he lets go of it', () => {
  const s = begun(1), me = finaleOf(s)!
  Object.assign(s.ride, { at: [...w.spots['ring.bell']!.at], yaw: w.spots['ring.bell']!.yaw })
  rules(s).open = null
  for (let i = 0; i < 30; i++) tick(s, {})
  until(s, () => me.phase === 'flies', () => ({ squeak: !me.phase, drive: me.phase === 'lies' ? 1 : 0 }), 12)
  for (let i = 0; i < 90; i++) tick(s, {})
  until(s, () => me.has?.is === 'draws' && s.tick - me.hold > 50, () => ({ jump: true }), 4)
  until(s, () => me.has?.is === 'carries', () => ({}), 2)
  tick(s, {})
  expect(s.cuts!.some((c) => c.gone && c.moved)).toBe(true)
  // It took the piece before its tip for the ground, and went up over that for ever.
  for (let i = 0; i < 400; i++) tick(s, { drive: i < 200 ? 1 : 0 })
  expect(me.fly.at[1]).toBeLessThan(90)
  until(s, () => !me.has, () => ({ jump: s.tick % 60 < 20 }), 3)
  // The press that set it down had picked up the next one.
  for (let i = 0; i < 20; i++) tick(s, { jump: i < 12 })
  tick(s, {})
  expect([me.has, me.set.length]).toEqual([null, 1])
  const [at] = [s.cuts![0]!.moved!.by]
  for (let i = 0; i < 300; i++) tick(s, {})
  expect(s.cuts![0]!.moved!.by).toEqual(at)
})
