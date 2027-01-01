import { expect, it } from 'vitest'
import { FLOATS, Sink } from '../../../deadwatch/ending/mesh'
import { FIGURES } from '../../cast/craft/figure'
import { fleshed } from '../../cast/craft/flesh'
import { game } from '../../games/alp'
import { hats } from '../../hats'
import { hatOf, rises, sinks } from '../../hero/hats'
import { buildNow } from '../../land/build'
import type { LiftMe } from '../../isle/lift'
import { crownOf, topOf } from '../../isle/tower'
import { create, step } from '../../ride'
import { beginFall } from '../../ride/fall'
import { onHead, towerHigh, WAITS } from '../../ride/hats'
import type { State } from '../../types'
import { alpHats } from './index' // not '.': that is hats.ts beside this folder
import { HELMET_WIDE, roundness, shapeOf } from './shape'

/** The highest and the lowest corner of a hat within so much of its axis, in metres. */
function reach(s: Sink, r: number): { low: number; high: number } {
  let [low, high] = [Infinity, -Infinity]
  for (let i = 0; i < s.n; i += FLOATS) {
    const [x, y, z] = [s.data[i]!, s.data[i + 1]!, s.data[i + 2]!]
    if (Math.hypot(x, z) > r) continue
    low = Math.min(low, y)
    high = Math.max(high, y)
  }
  return { low, high }
}

it('each hat of the alp stands on something and ends about where the next one is set down', () => {
  const s = new Sink()
  for (const hat of alpHats) {
    s.clear()
    hat.draw(s, 0, {})
    const all = fleshed(s, 1), { low } = reach(all, 9), { high } = reach(all, 0.35)
    // Petals may hang down over whatever it sits on.
    expect(low, `${hat.id}: its foot`).toBeGreaterThan(-0.14)
    expect(low, `${hat.id}: its foot`).toBeLessThan(0.06)
    // A stalk or a leaf may look out over it, and goes into the next one.
    expect(high, `${hat.id}: its top`).toBeGreaterThan(hat.tall - 0.07)
  }
})

it('one inside the other they still go up, in any order, and an island hat sits where it always sat', () => {
  for (const under of alpHats) for (const over of alpHats) expect(rises(under, over), `${over.id} on ${under.id}`).toBeGreaterThan(0.02)
  for (const under of hats) for (const over of hats) expect(sinks(under, over)).toBe(0)
  expect(sinks(null, hats[0]!)).toBe(0)
  for (const hat of alpHats) expect(hatOf(hat.id)).toBe(hat)
})

it('none is as wide as his helmet and round at once: that is a second helmet, and from afar a bun (an art director, 2027-01-01, of half a walnut: 0.85 of the helmet and 0.94 round)', () => {
  const s = new Sink()
  for (const hat of alpHats) {
    s.clear()
    hat.draw(s, 0, {})
    const all = fleshed(s, 1)
    for (const yaw of [0.5, 1.57, 2.6]) {
      const { wide, round } = roundness(shapeOf(all, yaw, 120))
      expect(wide < HELMET_WIDE * 0.8 || round < 0.86, `${hat.id} from ${yaw}: ${(wide / HELMET_WIDE).toFixed(2)} of the helmet, ${round.toFixed(2)} round`).toBe(true)
    }
  }
})

it('two at most: for the third he lays the lowest down where that lay, and has it again when he comes back', () => {
  const w = buildNow(game.map), s = create(w, { ride: 'wheel', seed: 1, at: w.spots['yard.view']!, found: ['cork', 'acorn'] }), still = { drive: 0, lean: 0, jump: false, squeak: false } as const
  s.game = game.begin(s, w, 0)
  const nut = w.hats.find((h) => h.hat === 'walnut')!, at = (x: number, ticks: number): void => { for (let i = 0; i < ticks; i++) { Object.assign(s.ride, { at: [nut.at[0] + x, nut.at[1], nut.at[2]], v: 0, lean: 0, leanV: 0, air: 0 }); step(w, s, still) } }
  at(0, 5)
  expect(s.hats).toEqual(['acorn', 'walnut'])
  expect(s.laid?.walnut?.hat).toBe('cork')
  // He stands on it: it stays there.
  at(0, 120)
  expect(s.hats).toEqual(['acorn', 'walnut'])
  at(20, 2)
  at(0, 2)
  expect(s.hats).toEqual(['walnut', 'cork'])
  expect(s.laid?.walnut?.hat).toBe('acorn')
  expect(s.found).toEqual(['cork', 'acorn', 'walnut'])
  // A fall leaves them as he had put them on: on the island another one comes to the top, for there the uppermost works (two of them had changed places, a stranger, 2027-01-01).
  beginFall(w, s, 'tip')
  for (let i = 0; i < 900 && s.fall; i++) step(w, s, still)
  expect([s.fall, s.hats]).toEqual([null, ['walnut', 'cork']])
  // And who comes back another day has the last two on, and the others lie where they had lain.
  const later = create(w, { ride: 'wheel', seed: 1, at: w.spots['yard.view']! })
  later.game = game.begin(later, w, 0, { hats: ['cork', 'acorn', 'walnut'] })
  expect(later.hats).toEqual(['acorn', 'walnut'])
  expect(later.laid?.cork?.hat).toBe('cork')
  // Also out of a game that was saved while the tower had no end.
  Object.assign(later, { hats: ['cork', 'acorn', 'walnut'], sway: [[0, 0], [0, 0], [0, 0]], swayV: [[0, 0], [0, 0], [0, 0]], laid: undefined } satisfies Partial<State>)
  step(w, later, still)
  expect([later.hats, later.sway.length, later.laid]).toEqual([['acorn', 'walnut'], 2, { cork: { hat: 'cork', tick: -1e6, near: false } }])
})

it('whoever rides along has his helmet to himself: his hats hang on his back till then, and are back on his head a moment after', () => {
  const w = buildNow(game.map), o = w.spots['alp.frog']!.at, s = create(w, { ride: 'wheel', seed: 1, at: { at: [o[0] - 4, o[1] + 0.5, o[2]], yaw: 0 }, found: ['acorn', 'walnut'] }), frog = (): LiftMe => s.cast.frog as LiftMe
  s.game = game.begin(s, w, 0)
  const bare = towerHigh({ ...s, hats: [] }), goes = (ticks: number, until: () => boolean): void => { for (let i = 0; i < ticks && !until(); i++) step(w, s, { drive: s.ride.v < 2 ? 1 : 0, lean: 0, jump: false, squeak: false }) }
  expect(towerHigh(s)).toBeGreaterThan(bare + 0.5)
  goes(600, () => frog()?.does === 'rides')
  expect(frog().does).toBe('rides')
  expect([s.hats, onHead(s), s.slung?.back]).toEqual([['acorn', 'walnut'], [], true])
  // He sits on the helmet, and nothing of the hats is counted there.
  expect(frog().up).toBe(0)
  expect(topOf(s).o).toEqual(crownOf(s).o)
  Object.assign(frog(), { does: 'there' })
  goes(WAITS + 5, () => false)
  expect(s.slung?.back).toBe(false)
  expect(onHead(s)).toEqual(['acorn', 'walnut'])
})

it('no bead looks straight up or down: clay.ts cannot turn one that way, and it is nowhere (the eyes of the snail were, and the clapper of the bell, 2027-01-01)', () => {
  for (const f of FIGURES) if (f.id.startsWith('alp ') || alpHats.some((h) => f.id === `hat ${h.id}`)) for (const { bead } of f.skins) {
    if (bead) expect(Math.abs(bead.out[1]) / Math.hypot(...bead.out), f.id).toBeLessThan(0.999)
  }
})

it('he falls with all of them on his head, whichever is where (off the ridge with a clock on top of anything the game had stopped, 2027-01-01)', () => {
  // More than he ever wears here (MapDef.wears): what one of them does in a fall must not hang on which others there are.
  const all = buildNow(game.map), w = { ...all, map: { ...all.map, wears: undefined } }, ids = alpHats.map((h) => h.id), ridge = w.spots['hut.ridge']!
  for (const found of [ids, [...ids].reverse()]) {
    const s = create(w, { ride: 'wheel', seed: 1, at: ridge, found })
    s.game = game.begin(s, w, 0)
    let fell = 0
    for (let i = 0; i < 900 && fell < 200; i++) {
      step(w, s, { drive: 1, lean: 1, squeak: i % 90 === 0 })
      if (s.fall) fell++
    }
    expect(fell, 'ticks in a fall').toBeGreaterThan(60)
    expect(s.hats).toHaveLength(ids.length)
  }
})
