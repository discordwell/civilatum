import { expect, it } from 'vitest'
import { brought } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Eye, Input, State, World } from '../../types'
import { game, type Rules } from '.'
import { DAY, filmed, goesTo, hourOf } from './day'

const w: World = buildNow(game.map)
function begins(seed = 1): { s: State; r: Rules; goes(until: () => boolean, most: number, keys?: Input): number } {
  const s = create(w, { seed, ride: 'wheel' }), r = (s.game = game.begin(s, w, 0)) as Rules
  return { s, r, goes(until, most, keys) {
    const from = s.tick
    while (!until() && s.tick - from < most) { const k = game.input!(r, s, w, keys ?? game.bot(r, s, w)); step(w, s, k); game.step(r, s, w, k) }
    return s.tick - from
  } }
}
const own: Eye = { at: [0, 0, 0], aim: [1, 0, 0], up: [0, 1, 0], wide: 1 }

// Of 176 seconds of it not one had shown the roof, a hen or the bridge, and the snail sat on his head for a hundred of them (an art director, 2027-01-01). Whoever moves a beam, a plank or a passenger on that way finds it out here; shots.check.ts says more.
it('whoever only looks on sees him ring the bell on the roof in the first minute and a half, bring the snail home, and then the frog, from the bridge', () => {
  const { s, r, goes } = begins()
  goes(() => r.bells.includes('hut'), 60 * 95)
  expect(r.bells).toContain('hut')
  goes(() => brought(s, 'snail'), 60 * 130)
  expect(brought(s, 'snail')).toBe(true)
  goes(() => brought(s, 'frog'), 60 * 90)
  expect(brought(s, 'frog')).toBe(true)
}, 60000)

it('whoever takes the keys has his own lens in the same picture, and keeps it', () => {
  const { s, r, goes } = begins()
  goes(() => !!r.shot, 60 * 70)
  expect(r.shot).toBeTruthy()
  expect(game.eye!(r, s, w, own, 16 / 9)).toBeTruthy()
  goes(() => false, 1, { drive: 1 })
  expect(game.eye!(r, s, w, own, 16 / 9)).toBeNull()
  goes(() => !!r.shot, 60 * 15, { drive: 1 })
  expect(r.shot).toBeFalsy()
}, 30000)

it('for whoever looks on evening and night come by themselves, and whoever takes the keys then has the morning of his bells again', () => {
  const r = { hour: 0, night: 0, dawn: 0, stood: 0, bells: ['yard', 'hut'] } as unknown as Rules, s = { tick: 0 } as State, all = hourOf(2 / 12)
  const lasts = (seconds: number, looksOn: boolean): number[] => Array.from({ length: seconds }, () => { for (let i = 0; i < 60; i++) { s.tick++; if (!filmed(r, s, looksOn)) goesTo(r, all) } return r.hour })
  const film = lasts(60 * 7, true), glow = film.filter((h) => h > 0.65 && h < 0.77).length
  expect(glow, 'seconds in which the peaks glow').toBeGreaterThan(60)
  expect(film.at(-1)).toBe(DAY.night)
  const his = lasts(60 * 4, false)
  expect(his.at(-1)).toBeCloseTo(all, 2)
  // And nothing of that for whoever has played from the beginning.
  Object.assign(r, { hour: 0, told: undefined, night: 0, dawn: 0 })
  expect(Math.max(...lasts(60 * 10, false))).toBeCloseTo(all, 2)
})
