import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { beats, easing } from './pace'

const kept = new Map<string, string>()
beforeEach(() => {
  kept.clear()
  vi.stubGlobal('location', { search: '' })
  vi.stubGlobal('window', {})
  vi.stubGlobal('document', { visibilityState: 'visible' })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) })
})
afterEach(() => vi.unstubAllGlobals())

/** Pictures for so many seconds on a machine that needs so long for one at each level. */
function plays(pace: ReturnType<typeof easing>, from: number, seconds: number, takes: (level: number) => number, each: (level: number) => void = () => {}): number {
  let t = from
  while (t < from + seconds * 1000) {
    t += takes(pace.level())
    pace.now(t)
    each(pace.level())
  }
  return t
}
const quick = () => 16.7

// Three long pictures while half of the island arrived, and a good machine had the lowest picture for five days (2026-12-31).
it('is back at the best picture within a minute after something else has held the machine up', () => {
  const pace = easing()
  let t = plays(pace, 0, 5, quick)
  for (let i = 0; i < 3; i++) pace.now((t += 240))
  expect(pace.level()).toBe(0)
  for (let i = 0; i < 9; i++) pace.now((t += 240))
  expect(pace.level()).toBe(3)
  t = plays(pace, t, 60, quick)
  expect(pace.level()).toBe(0)
  expect(JSON.parse([...kept.values()][0]!).level).toBe(0)
})

// The owner's Mac, on which another game was being tested: six pictures of a fifth of a second, and his had no shadows and no meadow for half a minute (2027-01-01).
it('a good card on which somebody else draws for a while goes down one level, and to the plainest only if that is no help', () => {
  const pace = easing(true, true), long = (n: number): void => { for (let i = 0; i < n; i++) pace.now((t += 240), true) }
  let t = 0
  const quickly = (seconds: number): void => { for (const end = t + seconds * 1000; t < end;) pace.now((t += 16.7), true) }
  quickly(5)
  long(9)
  expect(pace.level()).toBe(1)
  quickly(40)
  expect(pace.step(true)).toMatchObject({ level: 0, scale: 0.66 })
  long(20)
  expect(pace.level()).toBe(3)
})

it('finds the picture a slow machine can keep up with, and seldom tries a better one', () => {
  const pace = easing(), slow = (level: number): number => [44, 28, 16.7, 16.7][level]!
  let t = plays(pace, 0, 5, slow)
  expect(pace.level()).toBe(2)
  let [all, better] = [0, 0]
  t = plays(pace, t, 600, slow, (level) => { all++; better += Number(level < 2) })
  expect(pace.level()).toBe(2)
  expect(better / all).toBeLessThan(0.01)
  expect(JSON.parse([...kept.values()][0]!).level).toBe(2)
})

// A screen shows a picture that took 17 ms as late as one that took 33: a step that is worth a quarter looks like no help at all behind it.
it('on the alp a good machine that has got hot keeps what is fine and takes fewer points, and a weak one is soon where it can keep up', () => {
  const shown = (card: number): number => Math.ceil(card / 16.7) * 16.7
  const ends = (card: (fine: number, scale: number) => number, seconds: number) => {
    const pace = easing()
    let t = 0
    while (t < seconds * 1000) {
      const { fine, scale } = pace.step(true)
      pace.now((t += shown(card(fine, scale))), true)
    }
    return [pace.level(), pace.step(true).scale]
  }
  for (const seconds of [6, 90]) {
    expect(ends((fine, scale) => (fine > 1 ? 4 + 24 * scale : 3 + 9 * scale), seconds)).toEqual([0, 0.5])
    kept.clear()
  }
  expect(ends((fine, scale) => (fine > 1 ? 14 + 70 * scale : fine ? 9 + 35 * scale : 12), 6)).toEqual([3, 0.66])
  kept.clear()
  expect(ends(() => 9, 60)).toEqual([0, 0.66])
})

// In the first ten seconds the page builds the rest of the alp between two pictures, and while he sleeps on that is most of its time. A good machine had come out of the door with a plainer picture for it (2027-01-01).
it('what the page does between two pictures says nothing about the machine', () => {
  const pace = easing()
  let t = 0
  for (let i = 0; i < 400; i++) {
    pace.busy(i < 60 ? Infinity : 24)
    pace.now((t += i < 60 ? 130 : 38), true)
    expect(pace.step(true)).toMatchObject({ level: 0, scale: 0.66 })
  }
})

// Every browser that tests the alp shows sixty pictures a second. On the owner's screen, which shows 120, one came after one beat and the next after two (2027-01-01).
it('spaces pictures evenly on a quick screen, and never further apart than a sixtieth of a second', () => {
  const beatsApart = (hertz: number, misses = (_: number): boolean => false): number[] => {
    const beat = beats(false), apart: number[] = []
    let last = 0
    for (let i = 1; i < 600; i++) {
      if (misses(i)) continue
      const due = beat((i * 1000) / hertz)
      if (((i - last) * 1000) / hertz < due) continue
      apart.push(i - last)
      last = i
    }
    return [...new Set(apart.slice(-50))]
  }
  expect([60, 75, 90, 120, 144, 240].map((hz) => beatsApart(hz))).toEqual([[1], [1], [1], [2], [2], [4]])
  // Also where at first every other picture comes a beat too late.
  expect(beatsApart(120, (i) => i < 90 && i % 3 === 1)).toEqual([2])
})
