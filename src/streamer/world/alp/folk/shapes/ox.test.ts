import { expect, it } from 'vitest'
import { len, Sink, sub, WORLD, type V3 } from '../../../../deadwatch/ending/mesh'
import { found } from '../../../cast/craft/flesh'
import { AT, NUMBERS } from '../../../cast/craft/clay'
import { sculpt, STUFFS } from '../../../cast/craft/figure'
import { drawGreg, GREG } from './ox'

it('keeps short hairs on their bones and within the triangle budget', () => {
  const work = sculpt(GREG, 2)
  let made = work.next()
  while (!made.done) made = work.next()
  const { data: d, ix } = made.value
  expect(ix.length / 3).toBeLessThanOrEqual(120000)
  expect(d.every(Number.isFinite)).toBe(true)

  // The three corners must travel together when the jaw slides or the neck turns.
  let hairs = 0, longest = 0, torn = 0, blunt = 0
  const hide = STUFFS.indexOf('hide')
  for (let j = 0; j < ix.length; j += 3) {
    const a = ix[j]! * NUMBERS, b = ix[j + 1]! * NUMBERS, c = ix[j + 2]! * NUMBERS
    if (d[a + AT.stuff] !== hide || d[a + AT.marks + 3]! >= 0 || d[a + AT.marks + 1]! >= 8) continue
    if (d[a + AT.wrap] !== -1 || d[b + AT.wrap] !== 1 || d[c + AT.wrap] !== 0 || d[c + AT.wrap + 1] !== 1) blunt++
    hairs++
    for (let k = AT.bones; k < AT.stuff; k++) {
      if (d[a + k] !== d[b + k] || d[a + k] !== d[c + k]) torn++
    }
    const delta = (i: number) => d[c + i]! - 0.5 * (d[a + i]! + d[b + i]!)
    longest = Math.max(longest, Math.hypot(delta(0), delta(1), delta(2)))
  }
  expect(hairs).toBeGreaterThan(0)
  expect(torn).toBe(0)
  expect(blunt).toBe(0)
  expect(longest).toBeLessThanOrEqual(0.2)
})

// All of it hung on one bone of his neck, and when he turned his head to the mouse it swung out over his withers and stood off him like a black bag, in the best picture of the film (an art director, 2027-01-02).
it('the strap lies on his hair, however he turns his head', () => {
  const work = sculpt(GREG, 1)
  let made = work.next()
  while (!made.done) made = work.next()
  const { data: d } = made.value, [hide, leather] = [STUFFS.indexOf('hide'), STUFFS.indexOf('leather')], s = new Sink()
  const of = (stuff: number): number[] => Array.from({ length: d.length / NUMBERS }, (_, i) => i * NUMBERS).filter((i) => d[i + AT.stuff] === stuff), rest = (i: number): V3 => [d[i]!, d[i + 1]!, d[i + 2]!]
  const skin = of(hide), pairs = of(leather).filter((_, i) => i % 9 === 0).map((i) => { const p = rest(i); return [i, skin.reduce((a, b) => (len(sub(rest(b), p)) < len(sub(rest(a), p)) ? b : a))] as const })
  for (const turn of [-0.9, 0.9]) {
    s.clear()
    drawGreg(s, WORLD, { turn })
    const { bones: b } = found(s.data, 0)!
    const posed = (i: number): V3 => {
      const [x, y, z] = rest(i), [u, v] = [d[i + AT.weights]!, d[i + AT.weights + 1]!]
      return [0, 1, 2].map((r) => [u, v, 1 - u - v].reduce((sum, w, k) => { const o = d[i + AT.bones + k]! * 12 + r * 4; return sum + w * (b[o]! * x + b[o + 1]! * y + b[o + 2]! * z + b[o + 3]!) }, 0)) as unknown as V3
    }
    // (Over his back and down both sides; below his throat hangs the bell, and there it is his neck's alone.)
    const off = pairs.filter(([i]) => d[i + 1]! > 13.5).map(([i, j]) => Math.abs(len(sub(posed(i), posed(j))) - len(sub(rest(i), rest(j)))))
    expect(off.length).toBeGreaterThan(20)
    expect(Math.max(...off), `turned by ${turn}`).toBeLessThan(0.3)
  }
})
