import { expect, test } from 'vitest'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Car, Input, State } from '../../types'
import { lastExit as game } from './index'
import { hendersons } from './others'
import type { Trip } from './state'
import { newStorm, stepStorm } from './storm'
import { at, LONG } from './way'

// The wagon is the engine's (ride/), and this game takes it out of its hands five times: the drive, the handbrake, the storm, the
// canyon, the end. A change in either can leave it standing somewhere for good, and nobody would see it before a player does.

interface Drive { r: Trip; said: string[] }
const drive = (level: number, hands: 'bot' | 'nobody', minutes: number, waits = 0): Drive => {
  const w = buildNow(game.maps!(level)), said: string[] = []
  let s = create(w, { ride: game.ride, seed: 5 + level })
  s.game = game.begin(s, w, level)
  // To the goal, and through its ending.
  let after = 0
  for (let i = 0; i < 3600 * minutes && after < game.linger! * 60 + 60; i++) {
    const r = s.game as Trip
    if (game.goal(r, s).done) after++
    const key: Input = hands === 'bot' && !(r.phase === 'drive' && s.tick - r.since < waits * 60 && !r.stopped) ? game.bot(r, s, w) : {}
    step(w, s, game.input!(r, s, w, key))
    game.step(r, s, w, key)
    for (const m of s.moments) if (m.tick === s.tick) {
      if (m.kind === 'talk' || m.kind === 'handbrake') said.push(m.what ?? m.kind)
      // It covers the words: whoever speaks last has to have been read.
      if (m.kind !== 'postcard') continue
      expect(r.talk.now ?? r.talk.on, 'somebody still talks when the postcard comes').toBeNull()
      // The neighbours had driven right through the last shot, in 12 of 28 plays (2026-12-29).
      const they = s.cast[hendersons.id] as { way: number; run: number } | undefined
      if (level !== 3 && they && they.run < 3) expect(LONG - they.way, 'metres from the neighbours to the end of the road').toBeGreaterThan(80)
    }
    // A reload in the middle of it changes nothing.
    if (i % 1500 === 0) s = JSON.parse(JSON.stringify(s)) as State
  }
  expect(s.ride.at.every(Number.isFinite)).toBe(true)
  const r = s.game as Trip
  expect(game.goal(r, s).done, `level ${level}, ${hands}: ${r.phase} at ${r.way}`).toBe(true)
  return { r, said }
}

test.each([0, 1, 2, 3, 4])('round %i: the autopilot gets there, and nobody loses his thread on the way', (level) => {
  const { said } = drive(level, 'bot', 3)
  // Whoever was interrupted says so once, and what he says is whole and fits into its box.
  expect(said.filter((l) => /Anyway.*Anyway/.test(l) || l.slice(l.indexOf(': ') + 2).length > 44)).toEqual([])
  if (level === 3) return
  const needs = said.findIndex((l) => /need to go|needs to go|hopping/.test(l))
  expect(needs, said.join(' / ')).toBeGreaterThan(-1)
  expect(needs).toBeLessThan(said.indexOf('handbrake'))
})
test.each([[365, 0.8], [890, 0.4], [890, -0.8], [975, 0.8], [1040, -0.4]])('at %i whoever drives into the rail with W held slides along it', (way, turn) => {
  const w = buildNow(game.map), s = create(w, { ride: game.ride, seed: 5 }), r = game.begin(s, w, 0) as Trip, c = s.ride as Car
  s.game = r
  const go = (input: Input) => { step(w, s, game.input!(r, s, w, input)); game.step(r, s, w, input) }
  while (r.phase !== 'drive') go(game.bot(r, s, w))
  const here = at(way)
  Object.assign(c, { at: [here.x, here.y, here.z], yaw: here.yaw + turn, v: 15, side: 0 })
  Object.assign(r, { way, off: 0, stopped: true, was: { yaw: c.yaw, v: 15, off: 0, air: 0 } })
  r.storm.x = c.at[0] - 60
  for (let i = 0; i < 240; i++) go({ drive: 1 })
  expect(r.way).toBeGreaterThan(way + 40)
  expect(s.moments.filter((m) => m.kind === 'heave')).toEqual([])
})
test('whoever keeps his hands off the keys gets there too: the storm pushes them', () => { drive(0, 'nobody', 6) })
test('whoever waits before he drives off hears first of the oven and then that it is off', () => {
  const { said } = drive(0, 'bot', 3, 3), asks = said.findIndex((l) => l.includes('oven off?'))
  expect(asks).toBeGreaterThan(-1)
  expect(said.findIndex((l) => l.includes("It's off now."))).toBeGreaterThan(asks)
})
test('after three handbags the storm still lets go of whoever drives', () => {
  const m = { ...newStorm(296), mood: 'pushes' as const, hits: 3 }
  for (let tick = 0, x = 300; tick < 240; tick++, x += 15 / 60) stepStorm(m, { x, way: 500 + tick / 4, left: 0, tick, idle: 0, nearer: 0 })
  expect(m.mood).toBe('comes')
})
