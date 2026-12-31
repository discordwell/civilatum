import { expect, it } from 'vitest'
import { bigCheese } from '../../games/bigCheese'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State, V3 } from '../../types'
import type { UnderMe } from './index'
import { comes, headAt, lastsOf } from './mind'
import { DEEP } from './plan'

const w = buildNow(bigCheese.map)
function plays(at: V3, yaw: number, long: number, keys: (s: State, i: number) => Input, each: (s: State, me: UnderMe) => void): State {
  const s = create(w, { ride: 'wheel', seed: 5, at: { at, yaw } })
  s.game = bigCheese.begin(s, w, 0)
  for (let i = 0; i < long; i++) {
    step(w, s, keys(s, i))
    each(s, s.cast.under as UnderMe)
  }
  return s
}

it('whoever is set down here, and has not fallen in, is here all the same: it was the plate, and its band played', () => {
  expect(plays([38, DEEP, 190], 0, 20, () => ({}), () => {}).place).toBe('under')
})

it('the cat has never been seen moving: as long as a squeak is on it, it stays where it is', () => {
  let was: UnderMe['cat'] | null = null
  const seats = new Set<number>()
  plays([38, DEEP, 190], -Math.PI / 2, 60 * 40, (_s, i) => ({ squeak: i % (i < 1200 ? 230 : 110) < 5 }), (s, me) => {
    seats.add(me.cat.seat)
    if (was && was.seat !== me.cat.seat) for (const v of me.waves) for (const at of [headAt(was), headAt(me.cat)]) {
      const t = s.tick - comes(v, at)
      expect(t < 0 || t >= lastsOf(me.cat, s.tick) * 60).toBe(true)
    }
    was = { ...me.cat }
  })
  expect(seats.size).toBeGreaterThan(2)
})

it.each([['with the hat', -30.5, (i: number) => (i < 60 ? 1 : i < 90 ? -1 : 0)], ['who only stands about at an edge', -34.6, () => 0]] as const)('it pushes him off the last square, %s, and he falls out of the sky where whoever falls off by himself does', (_who, x, drive) => {
  let [sky, pushed]: [V3 | null, boolean] = [null, false]
  plays([x, DEEP + 1.5, x < -34 ? 233.6 : 231], Math.PI, 60 * 30, (_s, i) => ({ drive: drive(i) }), (s, me) => {
    pushed ||= s.held === 'paw'
    if (s.held === 'sky') sky ??= s.ride.at
    if (sky) expect(me.came).toBe(0)
  })
  expect(pushed).toBe(true)
  expect([sky![0], sky![2]]).toEqual([0, 200])
})
