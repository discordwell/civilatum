import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { built } from '../../world/alp/flora/built'
import { thickAt } from '../../world/alp/flora/grows'
import { YARD } from '../../world/alp/flora/sown'
import { ALL as KINDS, PLANT, yardAt } from '../../world/alp/flora/stands'
import { PLACES as ALL } from '../../world/alp/places'
import { BRIDGES } from '../../world/alp/places/brook/works'
import { alp } from '../../world/alp/map'
import { shotOf, viewOf } from '../../world/draw/eye'
import { besides } from '../../world/land/beside'
import { buildNow, grown } from '../../world/land/build'
import { create } from '../../world/ride'
import { asks } from '../../world/games/alp/wake'
import { eyeOf } from '../../world/ride/eye'
import type { Place, State, Wheel, World } from '../../world/types'
import { ticked as ticks } from '../clock'
import { free } from '../hands'
import { inParts } from '../parts'
import { saves } from '../save'
import { binOf, CLATTERS, climbsOut, through } from './bin'
import { begun, game, rulesOf, sleeps } from './game'
import { FIRST, ours, PLACES } from './places'

// The page shows the alp before most of it is there (places.ts): what is fetched later has to be the same alp, for a saved run knows what lies about by its number in the world.

const all = <T>(work: Generator<string, T, void>): T => { for (;;) { const r = work.next(); if (r.done) return r.value } }
const first = buildNow({ ...alp, first: FIRST, places: PLACES }), w = all(grown(first, ours(ALL))), once = buildNow({ ...alp, first: FIRST, places: ours(ALL) })
const told = (w: World) => ({
  loose: w.loose.map((l) => [l.kind.id, l.at]), actors: w.actors.map((a) => a.id), hats: w.hats.map((h) => h.hat), spots: w.spots, ways: Object.keys(w.ways), copies: w.copies.map((c) => [c.prop.id.replace(/\d+$/, ''), c.n]),
  corners: w.blocks.reduce((n, b) => n + b.n, 0),
})
/** Time goes with the ticks. Where pictures come late he sleeps on (game.ts, NAP), and a machine that has other things to do had been taken for a slow card: then one of these was red now and then. */
let time = 0
const ticked: typeof ticks = (...all) => { time += 1000 / 60; return ticks(...all) }
beforeEach(() => void vi.spyOn(performance, 'now').mockImplementation(() => time))
afterEach(() => void vi.restoreAllMocks())
const run = (s: State, many: number, keys: (i: number) => object = () => ({})): void => { for (let i = 0; i < many; i++) ticked(game, w, s, keys(i)) }

it('an alp that grew is the one that was built at once', () => {
  expect(first.land.y).toEqual(w.land.y)
  expect(told(w)).toEqual(told(once))
})

// The grass is laid out while only the cellar stands. Clover, stones and blades had come up through the boards of the bridge (an art director, 2027-01-01).
it('nothing grows up through the bridge, though it was sown before that was there', () => {
  const { a: [x0, , z0], b: [x1, , z1], half } = BRIDGES[0]!, l = Math.hypot(x1 - x0, z1 - z0), [gx, gz] = [(x1 - x0) / l, (z1 - z0) / l]
  const under = (x: number, z: number): boolean => { const d = (x - x0) * gx + (z - z0) * gz, aside = (x - x0) * gz - (z - z0) * gx; return d > 0.3 && d < l - 0.3 && Math.abs(aside) < half - 0.2 }
  const sown = (at: World): string[] => [...new Set([0, 0.25, 0.5, 0.75, 1].map((u) => `${Math.floor((x0 + (x1 - x0) * u) / YARD)} ${Math.floor((z0 + (z1 - z0) * u) / YARD)}`))].flatMap((k) => {
    const [i, j] = k.split(' ').map(Number) as [number, number]
    return yardAt(at, i, j).flatMap((list, n) => Array.from({ length: list.length / PLANT }, (_, q) => [list[q * PLANT]!, list[q * PLANT + 1]!] as const).filter(([x, z]) => under(x, z)).map(() => KINDS[n]!.id))
  })
  sown(first)
  expect(sown(w)).toEqual([])
  // The deck of the cableway says nothing: there only what is solid keeps it away, once it has come.
  const deck = (at: World): number => yardAt(at, Math.floor(260 / YARD), Math.floor(-244 / YARD)).reduce((n, list) => n + Array.from({ length: list.length / PLANT }, (_, q) => +built(w, list[q * PLANT]!, list[q * PLANT + 1]!)).reduce((a, b) => a + b, 0), 0)
  expect(deck(first)).toBeGreaterThan(0)
  expect(deck(w)).toBe(0)
  for (let d = 1; d < l; d++) expect(thickAt(w, x0 + gx * d, z0 + gz * d)).toBeLessThan(0.15)
})

it('he wakes before the rest is there, and goes on out of the door when it has come', () => {
  const s = begun(first, 0)
  for (let i = 0; i < 660; i++) ticked(game, first, s, {})
  expect(rulesOf(s).first?.is).toBe('stands')
  run(s, 60 * 16, () => ({ drive: 1 }))
  expect(rulesOf(s).first?.is).toBe('out')
  expect(rulesOf(s).bells).toEqual(['yard'])
})

// Of the first part of the world only the bell in the cellar door is there. When that had rung all had, so the sun went down as he came out, and an eye at the door kept him while he rolled out of its picture (2027-01-01).
it('the first bell does not end the day, however long the others take to come', () => {
  const s = begun(first, 0)
  for (let i = 0; i < 60 * 45; i++) ticked(game, first, s, i < 60 * 40 ? { drive: 1 } : {})
  const { bells, eve, hour } = rulesOf(s)
  expect([bells, eve, hour < 0.2, s.held ?? null]).toEqual([['yard'], null, true, null])
})

it('a run goes on from what the browser kept of it, and whoever had not been touched wakes once more', () => {
  const s = begun(w, 0), { takeUp } = saves('test'), takes = (s: State): State => takeUp(w, { level: 0, s: JSON.parse(JSON.stringify(s)) as State }, (from) => begun(w, 0, from), (t) => ticked(game, w, t, {}))
  expect(sleeps(takes(s))).toBe(true)
  run(s, 60 * 20, () => ({ drive: 1 }))
  const on = takes(s)
  expect([on.tick, rulesOf(on).bells, on.ride.at.map(Math.round)]).toEqual([s.tick, rulesOf(s).bells, s.ride.at.map(Math.round)])
  // Of a run that is damaged the bells are left.
  const broken = takes({ ...s, ride: { ...s.ride, v: 1e308 } } as State)
  expect([sleeps(broken), rulesOf(broken).bells]).toEqual([false, rulesOf(s).bells])
})

it('Esc stops him and lets him go on', () => {
  const s = begun(w, 0)
  run(s, 60 * 14, () => ({ drive: 1 }))
  game.key!(rulesOf(s), 'Escape', s, w)
  const at = s.ride.at
  run(s, 30, () => ({ drive: 1 }))
  expect([!!rulesOf(s).pause, s.ride.at]).toEqual([true, at])
  game.key!(rulesOf(s), 'Escape', s, w)
  expect(rulesOf(s).pause).toBeNull()
})

it('whoever runs into the bin once makes a noise, and who goes on at it is in it; back out of it he stands beside it', () => {
  const s = begun(w, 0), { at } = w.actors.find((a) => a.id === 'yard.bin')!
  run(s, 60 * 12, () => ({ drive: 1 }))
  Object.assign(s.ride, { at: [at[0] - 12, at[1] + 0.5, at[2]], yaw: 0, v: 5 })
  // It wakes as he comes near.
  run(s, 2)
  const knocked = (): boolean => binOf(s)!.knock > 0
  run(s, 60 * 3, () => (knocked() ? { drive: -1 } : { drive: 1 }))
  expect([knocked(), binOf(s)!.into]).toEqual([true, 0])
  run(s, 60 * 5, () => ({ drive: 1 }))
  expect(binOf(s)!.into).toBeGreaterThan(0)
  run(s, CLATTERS + 1)
  expect(through(s)).toBe(true)
  climbsOut(s)
  expect([(s.ride as Wheel).whole, (s.ride as Wheel).tab]).toEqual([true, true])
  run(s, 60)
  expect([through(s), s.held, Math.hypot(s.ride.at[0] - at[0], s.ride.at[2] - at[2]) > 2]).toEqual([false, null, true])
})

// On a slow telephone he had got to the door before there was anything behind it: no sky, no hut, no grass (2027-01-01).
it('as long as there is nothing outside he waits behind the door, but nobody is kept in for that', () => {
  const s = begun(first, 0), slow = begun(first, 0)
  for (const [state, ticks] of [[s, 60 * 14], [slow, 60 * 26]] as const) for (let i = 0; i < ticks; i++) ticked(game, first, state, { drive: 1 })
  expect([rulesOf(s).first?.is, rulesOf(slow).first?.is]).toEqual(['rolls', 'out'])
  run(s, 60 * 5, () => ({ drive: 1 }))
  expect(rulesOf(s).first?.is).toBe('out')
})

// A card that has never seen this page stands still a dozen times in its first ten seconds, and those were the ones in which he wakes (2027-01-01).
it('where pictures come late he sleeps on, but nobody sleeps for ever, and a key wakes him', () => {
  let now = 0
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => now)
  const wakes = (late: boolean, key = Infinity): number => {
    const s = begun(first, 0)
    let i = 0
    for (; sleeps(s) && i < 6000; i++) {
      now += late && i === 20 ? 500 : 1000 / 60
      ticked(game, first, s, i >= key ? { drive: 1 } : {})
    }
    return i / 60
  }
  try {
    const soon = wakes(false), slow = wakes(true)
    expect([soon > 10, soon < 10.6, slow - soon > 4.5, slow - soon < 6.5, wakes(true, 100) < 1.8]).toEqual([true, true, true, true, true])
  } finally {
    clock.mockRestore()
  }
})

it('whoever goes on from what was kept of him stands where he stood', () => {
  for (const at of [[13, 22, 78], [-40, 22, 100]] as const) {
    const s = create(w, { seed: 2, ride: 'wheel' })
    s.game = game.begin(s, w, 0, { bells: ['yard'], at: [...at, 0] })
    run(s, 90)
    expect(Math.hypot(s.ride.at[0] - at[0], s.ride.at[2] - at[2])).toBeLessThan(2)
  }
})

// Whoever waits for his graphics card gets one turn in each picture, however many he asks for. The rest of the alp was built in turns of five milliseconds, and where a picture takes half a second it had not come after nine minutes (2027-01-01).
it('the rest of the world comes in so many pictures, and not in so many more where each takes long', async () => {
  let [now, pictures] = [0, 0]
  vi.stubGlobal('requestAnimationFrame', (f: (t: number) => void) => setTimeout(() => f((now += 500)), 0))
  vi.stubGlobal('requestIdleCallback', undefined)
  const near = (all: readonly Place[]): Place[] => all.filter((p) => ['yard', 'garden', 'alp'].includes(p.id))
  const { worldOf, restOf } = inParts({ mapOf: (_, places) => ({ ...alp, first: FIRST, places: near(places ? ours(places) : PLACES) }), everything: async () => ALL })
  const part = await worldOf(0, false), from = Date.now()
  const raf = globalThis.requestAnimationFrame
  vi.stubGlobal('requestAnimationFrame', (f: (t: number) => void) => { pictures++; return raf(f) })
  const whole = await restOf(part, () => false, () => false)
  expect(whole!.map.places.some((p) => p.later)).toBe(false)
  expect(pictures).toBeLessThan((Date.now() - from) / 100 + 8)
})

// A stranger on a phone stood in the cellar and was told nothing: the stick lay on him, as seen from the left to the right, and so it lay nowhere; but he was above it (2027-01-01).
it.each([[360, 640], [390, 664], [390, 844], [414, 896], [430, 932], [768, 1024], [844, 390]])('whoever holds a telephone of %i by %i is shown where his thumb goes', (wide, high) => {
  const s = begun(first, 0), beside = besides(), seen: string[] = []
  for (let i = 0; i < 1500; i++) {
    ticked(game, first, s, {})
    const e = beside(eyeOf(first, s, wide / high, false, (own) => game.eye!(rulesOf(s), s, first, own, wide / high)), s, {}, wide, high)
    if (asks(rulesOf(s), s) === 'go') seen.push(free(shotOf(e, viewOf(e, wide / high), wide, high), s, false))
  }
  expect(seen.length).toBeGreaterThan(300)
  expect(seen).not.toContain('nowhere')
})
