import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { easing } from './pace'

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
