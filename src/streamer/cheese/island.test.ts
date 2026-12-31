import { expect, it } from 'vitest'
import { buildNow, grown } from '../world/land/build'
import { PLACES } from '../world/places'
import { FIRST, PLACES as BARE } from '../world/places/first'
import { forget, remember } from '../world/film/memory'
import { worth } from '../world/film/worth'
import type { World } from '../world/types'
import { big as early } from './bigLater'
import { cheese, whole as rules } from './game'
import { begun, rulesOf, tick } from './run'

// The page shows the island before most of it is there (island.ts). What is fetched later has to be the same island: who has the ground at a point goes by a place's
// number in the list, and what lies about in a saved run by its number in the world.

const all = <T>(work: Generator<string, T, void>): T => { for (;;) { const r = work.next(); if (r.done) return r.value } }
const map = { ...cheese.maps!(0), first: FIRST }
const bare = buildNow({ ...map, places: BARE })
const whole = buildNow({ ...map, places: PLACES })
const told = (w: World) => ({
  loose: w.loose.map((l) => [l.kind.id, l.at]), actors: w.actors.map((a) => a.id), hats: w.hats.map((h) => h.hat), spots: w.spots, ways: Object.keys(w.ways), waters: w.waters.map((q) => q.id),
  copies: w.copies.map((c) => [c.prop.id, c.n]), corners: w.blocks.reduce((n, b) => n + b.data.length, 0),
})

it('an island that grew is the one that was built at once', () => {
  expect(BARE.map((p) => p.id)).toEqual(PLACES.map((p) => p.id))
  expect(bare.land.y).toEqual(whole.land.y)
  expect(bare.land.place).toEqual(whole.land.place)
  expect(told(all(grown(bare, PLACES)))).toEqual(told(whole))
})

it('he plays on it before the rest is there, and goes on where he is when it comes', () => {
  const s = begun(bare, 0)
  const keys = [{}, { drive: 1 }, { drive: 1, lean: 0.4 }, { drive: 1, jump: true }, { lean: -1, squeak: true }, { drive: -1 }]
  for (let i = 0; i < 60 * 40; i++) tick(bare, s, i < 200 ? {} : keys[(i >> 5) % keys.length]!)
  expect(rulesOf(s).film!.woke).toBeGreaterThan(0)
  for (let i = 0; i < 60 * 20; i++) tick(whole, s, keys[(i >> 5) % keys.length]!)
  expect(s.ride.at.every(Number.isFinite)).toBe(true)
})

it('the rules of the game come while he rolls, and he rolls on', () => {
  const s = begun(bare, 0)
  for (let i = 0; i < 90; i++) tick(bare, s, {})
  // As the page begins without them (bigLater.ts).
  s.game = { film: rulesOf(s).film, pause: null }
  const [x, title] = [s.ride.at[0], s.cast['plate.title']]
  rules(s, whole, 0)
  for (let i = 0; i < 60; i++) tick(whole, s, {})
  expect(s.ride.at[0]).toBeLessThan(x - 6)
  expect(s.cast['plate.title']).toBe(title)
  expect(rulesOf(s).film?.woke).toBe(0)
})

// Esc in the first moment had done nothing, and was forgotten (2026-12-30).
it('he can be stopped before the rules have come, and stands until somebody lets him go on', () => {
  const s = begun(bare, 0), r = { ...early.begin(s, bare, 0), film: rulesOf(s).film }
  s.game = r
  early.key!(r, 'p', s, bare)
  expect(early.holds!(r, s)).toBe(true)
  rules(s, whole, 0)
  const at = s.ride.at
  for (let i = 0; i < 30; i++) tick(whole, s, {})
  expect(s.ride.at).toEqual(at)
  cheese.key!(rulesOf(s), 'Escape', s, whole)
  for (let i = 0; i < 30; i++) tick(whole, s, {})
  expect(s.ride.at[0]).toBeLessThan(at[0] - 2)
  early.key!(r, 'Escape', s, bare)
  expect(early.holds!(r, s)).toBe(false)
})

// "Clip what? I have only just learned to push a stick": whoever knows that he is new comes with the second half of the island, and until then he was asked in his seventh second (2026-12-31).
it('nobody is asked for a clip of the title he has just ridden through, while the rest of the island is on its way', () => {
  const s = begun(bare, 0)
  forget()
  let asked = 0
  for (let i = 0; i < 60 * 14; i++) {
    const keys = { drive: i < 130 ? 0 : 1, lean: 0, jump: false, squeak: false }
    // His letters fly, and that is great.
    if (i === 300) s.moments.push({ kind: 'burst', weight: 5, power: 1, tick: s.tick + 1, at: s.ride.at })
    tick(bare, s, keys)
    remember(bare, cheese, s, keys)
    if (worth()?.what) asked++
  }
  expect([rulesOf(s).film!.woke > 0, asked]).toEqual([true, 0])
})
