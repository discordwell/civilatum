import { expect, test } from 'vitest'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State } from '../../types'
import { lastExit as game } from './index'
import type { Trip } from './state'
import { newStorm, stepStorm } from './storm'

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
    for (const m of s.moments) if (m.tick === s.tick && (m.kind === 'talk' || m.kind === 'handbrake')) said.push(m.what ?? m.kind)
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
