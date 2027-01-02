import { expect, it } from 'vitest'
import { standing } from '../../alp/folk/jackdaw'
import { his, inside, Lens, meets, reach } from '../../alp/folk/picture'
import { playOf } from '../../alp/folk/staged'
import { seesHer } from '../../alp/three'
import { brought } from '../../isle/lift'
import { forget, remember } from '../../film/memory'
import { worth } from '../../film/worth'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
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

// On a machine that draws twenty pictures a second the lens may go seven metres from one to the next without a cut (ride/level.ts), and from before him to his other side is less: there it swung over to him for a quarter of a second, and he was at the edge of the picture (2027-01-01).
it('whatever it cuts to, he is in the picture from the first look on', () => {
  const { s, r, goes } = begins()
  let was: string | undefined, n = 0
  for (let t = 3; t < 60 * 270; t += 3) {
    goes(() => false, 3)
    const e = eyeOf(w, s, 16 / 9, false, (from) => game.eye!(r, s, w, from, 16 / 9)), now = r.shot ? `${r.shot.kind} ${r.shot.tick}` : undefined
    if (now !== was && !s.fall && !s.hang && !s.held) {
      const [x, y, z] = s.ride.at, p = lens(e, 1600, 900).see([x, y + 2.4, z])
      expect(p && Math.max(Math.abs(p.x / 800 - 1), Math.abs(p.y / 450 - 1)), `${(t / 60).toFixed(1)} s, from ${was ?? 'his own'} to ${now ?? 'his own'}`).toBeLessThan(0.75)
      n++
    }
    was = now
  }
  expect(n).toBeGreaterThan(20)
}, 90000)

// In the whole of a clean sky the jackdaw had flown right behind his head, and he had a moustache of wings; and twice a scrap of one hung in at the upper edge (two art directors, 2027-01-01). Whoever moves one of these lenses moves her too.
it('where the jackdaw has a part in a picture she is whole in it, beside him, and he sees her', () => {
  const { s, r, goes } = begins()
  // At sunrise, over his head, she was gone for half a second in the middle of the sky. And looked at twice in one tick, as on a fast screen, she began anew each time and never beat her wings (somebody who saw it for the first time, 2027-01-02).
  goes(() => !!r.plays, 60 * 90)
  for (let t = 0; r.plays; t += 3, goes(() => false, 3)) { const her = seesHer(w, s, r) && seesHer(w, s, r); if (t > 15 && r.plays) expect(her, `${(t / 60).toFixed(1)} s`).toBeTruthy() }
  expect(playOf(s)!.beats).toBeGreaterThan(5)
  // Three of them one after the other: now and then one is cut short, for something has come before the lens.
  const parts = [0, 1, 2].map(() => {
    goes(() => !r.plays, 60 * 10)
    goes(() => !!r.plays && r.shot?.kind !== 'stands', 60 * 300)
    expect(r.plays).toBeTruthy()
    const looks: string[] = []
    for (let t = 0; r.plays && t < 60 * 5; t += 3) {
      const her = seesHer(w, s, r), l = new Lens(lens(eyeOf(w, s, 16 / 9, false, (from) => game.eye!(r, s, w, from, 16 / 9)), 1600, 900))
      // (In the tick in which her part begins she may still be where she was, behind the lens: that is not in the picture, and does not count as seeing her either.)
      const there = her && l.see(her)[2] > 0
      if (there) {
        const [x, y, far] = l.see(her), side = x < l.see(s.ride.at)[0] ? 1 : -1, b = l.round(her, reach(0.4, 0), standing([0, 0, 0], l.yaw - side * 2))
        expect(inside(x, y, b, 0), `${(t / 60).toFixed(1)} s, at ${x.toFixed(2)}, ${y.toFixed(2)}, ${far.toFixed(0)} m off`).toBe(true)
        expect(meets(x, y, b, his(l, s, 0.5)), `${(t / 60).toFixed(1)} s, him`).toBe(false)
      }
      looks.push(`${there ? 'her' : ''} ${s.ride.kind === 'wheel' ? s.ride.body?.mind?.who ?? '' : ''}`)
      goes(() => false, 3)
    }
    const first = looks.findIndex((l) => l.startsWith('her'))
    return { long: looks.filter((l) => l.startsWith('her')).length, after: looks.findIndex((l) => l === 'her jackdaw') - first }
  })
  expect(parts.filter(({ long }) => long > 45).length, 'of three at least two that last').toBeGreaterThan(1)
  for (const { long, after } of parts) if (long > 45) expect(after, 'looks at 20 a second until he sees her').toBeGreaterThan(4)
}, 60000)

it('for whoever looks on evening and night come by themselves, and whoever takes the keys then has the morning of his bells again', () => {
  const r = { hour: 0, night: 0, dawn: 0, stood: 0, bells: ['yard', 'hut'] } as unknown as Rules, s = { tick: 0 } as State, all = hourOf(2 / 12)
  const lasts = (seconds: number, looksOn: boolean): number[] => Array.from({ length: seconds }, () => { for (let i = 0; i < 60; i++) { s.tick++; if (!filmed(r, s, looksOn)) goesTo(r, all) } return r.hour })
  const film = lasts(60 * 8, true), glow = film.filter((h) => h > 0.65 && h < 0.77).length
  expect(glow, 'seconds in which the peaks glow').toBeGreaterThan(60)
  expect(film.at(-1)).toBe(DAY.night)
  const his = lasts(60 * 4, false)
  expect(his.at(-1)).toBeCloseTo(all, 2)
  // And nothing of that for whoever has played from the beginning.
  Object.assign(r, { hour: 0, told: undefined, night: 0, dawn: 0 })
  expect(Math.max(...lasts(60 * 10, false))).toBeCloseTo(all, 2)
})

// "clip that?" stood in the sky over his face as he landed, and over the ride that nobody plays (two art directors, 2027-01-02).
it('asks for a clip a second and a half after he has landed, and never while nobody plays', () => {
  const asks = (plays: boolean): number | undefined => {
    const s = create(w, { seed: 1, ride: 'wheel', at: w.spots['meadow.view']! }), r = (s.game = game.begin(s, w, 0)) as Rules
    forget()
    let first: number | undefined, lands = Infinity
    for (let t = 1; t <= 900; t++) {
      const keys = game.input!(r, s, w, plays ? {} : game.bot(r, s, w))
      step(w, s, keys)
      game.step(r, s, w, keys)
      if (t === 300) s.moments.push({ kind: 'hat', what: 'thimble', weight: 5, power: 1, tick: (lands = s.tick), at: s.ride.at })
      remember(w, game, s, keys)
      if (t % 12 === 0 && worth()?.words === 'clip that?') first ??= s.tick - lands
    }
    return first
  }
  const after = asks(true)
  expect(after).toBeGreaterThanOrEqual(90)
  expect(after).toBeLessThan(150)
  expect(asks(false)).toBeUndefined()
}, 30000)

// "08 promises me the bell. 09 offers to clip something. The bird is waiting for him, but neither the mouse nor the camera has noticed" (two art directors, 2027-01-02). Whoever moves a stone in the brook, the hut, or the way of the film finds out here whether the answers still come.
it('stays for the answer: a trout leaps beside him at the stepping stones, and in the morning the jackdaw flies to the hut and he looks after her', () => {
  const { s, r, goes } = begins(), sees = (): Lens => new Lens(lens(eyeOf(w, s, 16 / 9, false, (from) => game.eye!(r, s, w, from, 16 / 9)), 1600, 900)), mind = (): string => (s.ride.kind === 'wheel' ? s.ride.body?.mind?.who ?? '' : '')
  const fish = (): { tick: number; at: readonly [number, number, number] } | undefined => (s.cast.trout as { cue?: { tick: number; at: readonly [number, number, number] } } | undefined)?.cue
  goes(() => !!fish(), 60 * 330)
  const cue = fish()!, before = mind()
  expect(cue).toBeTruthy()
  goes(() => s.tick >= cue.tick + 34, 90)
  const l = sees(), her = l.see([cue.at[0], cue.at[1] + 2, cue.at[2]]), him = l.see([s.ride.at[0], s.ride.at[1] + 2.5, s.ride.at[2]])
  expect(before).toBe('trout')
  expect([Math.abs(her[0]) < 0.9, Math.abs(her[1]) < 0.9, Math.abs(him[0]) < 0.75, Math.abs(her[0] - him[0]) > 0.25]).toEqual([true, true, true, true])
  // The night is long, and nothing of it is asked about.
  Object.assign(r, { hour: DAY.night, told: DAY.night, night: s.tick - 60 * 75 })
  goes(() => !!r.shot?.off, 60 * 90)
  expect(r.shot?.off).toBeTruthy()
  goes(() => false, 150)
  const m = sees(), home = m.see([0, 60, 20]), he = m.see([s.ride.at[0], s.ride.at[1] + 2.5, s.ride.at[2]])
  expect(r.hour).toBeLessThan(0.1)
  expect([Math.abs(he[0]) < 0.6, home[2] > 0, Math.abs(home[0]) < 1, home[0] * he[0] < 0]).toEqual([true, true, true, true])
}, 60000)
