import { expect, test } from 'vitest'
import { Sink, type V3 } from '../../deadwatch/ending/mesh'
import { bubble } from '../isle/bubble'
import { PAPER } from '../isle/paper'
import { CHALK, IS } from '../draw/said'
import { FRAGMENT } from '../draw/surface'
import { lens } from '../land/lens'
import { speech } from '../places/exit/speak'
import { STUFF, type State } from '../types'
import { himOn } from './room'

// An art director's picture 19 (2026-12-31): the kid in the car behind him asked for Grandma, and the tail of the sheet went down through his helmet and out of his chest. And in 06 what somebody thought of was cut off by
// the edge of the picture.

const s = { tick: 60, seed: 1, moments: [], ride: { kind: 'wheel', at: [0, 0, 0], yaw: 0, v: 0 }, fall: null } as unknown as State
const shot = lens({ at: [-9, 4.2, 0], aim: [0, 2.2, 0], up: [0, 1, 0], wide: 0.9 }, 1600, 900)
const corners = (m: Sink): { x: number; y: number }[] => Array.from({ length: m.n / 10 }, (_, i) => shot.see([m.data[i * 10]!, m.data[i * 10 + 1]!, m.data[i * 10 + 2]!])!)

test('neither the sheet nor its tail lies over him, wherever whoever speaks is', () => {
  const him = himOn(s, shot)!
  for (let z = -9; z <= 9; z += 1.5) for (const x of [3, 8, 16]) for (const y of [1, 3.5]) {
    // Each on its own: nobody else's sheet is still there.
    s.tick += 100
    const m = new Sink(), line = { text: "Where's Grandma?", tick: s.tick - 30 }
    speech(m, [x, y, z] as V3, shot, line, s)
    const all = corners(m)
    expect(all.length).toBeGreaterThan(0)
    // Each triangle of it, by its box: the tail is one long one.
    const over: { x: number; y: number }[] = []
    for (let i = 0; i < all.length; i += 3) for (let k = 0; k <= 12; k++) for (let j = 0; j <= 12 - k; j++) {
      const [a, b, c] = [all[i]!, all[i + 1]!, all[i + 2]!], [u, v] = [k / 12, j / 12], p = { x: a.x + (b.x - a.x) * u + (c.x - a.x) * v, y: a.y + (b.y - a.y) * u + (c.y - a.y) * v }
      if (p.x > him.x + 4 && p.x < him.x + him.w - 4 && p.y > him.y + 4 && p.y < him.y + him.h - 4) over.push(p)
    }
    expect(over, `spoken from ${[x, y, z]}`).toEqual([])
  }
})

// The second one's picture 17 (2026-12-31): the tail of the sheet ended at the foot of the cheese, and pointed at nobody.
test('the tail of a sheet ends 0.3 m before the mouth of whoever speaks, or there is none', () => {
  const said = (at: V3): Sink => {
    s.tick += 100
    const m = new Sink()
    speech(m, at, shot, { text: "Where's Grandma?", tick: s.tick - 30 }, s)
    return m
  }
  /** How many corners of it are of paper: the tail is three more. */
  const paper = (m: Sink): number => Array.from({ length: m.n / 10 }, (_, i) => m.data[i * 10 + 8]!).filter((b) => Math.abs(b - PAPER[2]) < 1e-5).length
  // Beside the picture: whoever speaks there has none.
  const bare = paper(said([3, 2, -14]))
  expect(bare).toBeGreaterThan(60)
  let tails = 0
  for (let z = -9; z <= 9; z += 1.5) for (const x of [3, 8, 16]) for (const y of [0.5, 2, 3.5]) {
    const m = said([x, y, z]), mouth = shot.see([x, y, z])!, near = Math.min(...corners(m).map((p) => Math.hypot(p.x - mouth.x, p.y - mouth.y))) / (shot.h / (2 * Math.tan(shot.wide / 2) * mouth.far))
    if (paper(m) === bare) continue
    tails++
    expect(near, `spoken from ${[x, y, z]}`).toBeLessThan(0.36)
  }
  expect(tails).toBeGreaterThan(40)
})

test('what somebody thinks of is all in the picture, or not there at all', () => {
  let shown = 0
  for (let z = -16; z <= 16; z += 1) for (const x of [2, 10, 20]) {
    const m = new Sink()
    bubble(m, [x, 3, z], shot, () => {}, 1, 0, { him: [0, 1.8, 0] })
    if (m.n) shown++
    for (const p of corners(m)) expect(p.x >= 0 && p.x <= shot.w && p.y >= 0 && p.y <= shot.h, `thought at ${[x, z]}`).toBe(true)
  }
  expect(shown).toBeGreaterThan(20)
})

// His pictures 17 and 19 of the third (2026-12-31): "paper with holes". Whoever spoke did so on a sheet of chalk, for the painter knew both by the same sign.
test('the paper of whoever speaks is no chalk to the painter, nor chalk any paper', () => {
  /** What the shader asks, asked here. */
  const is = (what: keyof typeof IS, b: number): boolean => new Function('C', `return ${IS[what]}`)({ b }) as boolean
  s.tick += 100
  const m = new Sink()
  speech(m, [3, 2, 6], shot, { text: "Where's Grandma?", tick: s.tick - 30 }, s)
  bubble(m, [8, 3, 6], shot, () => {}, 1, 0)
  const signs = Array.from({ length: m.n / 10 }, (_, i) => [m.data[i * 10 + 8]!, m.data[i * 10 + 9]!] as const).filter(([b, stuff]) => stuff === STUFF.flat && b < 0).map(([b]) => b)
  expect(signs.length).toBeGreaterThan(300)
  for (const b of new Set(signs)) expect([is('paper', b), is('chalk', b)], `${b}`).toEqual([true, false])
  expect([is('paper', CHALK), is('chalk', CHALK)]).toEqual([false, true])
  // And nobody in there asks it another way.
  expect(FRAGMENT).not.toMatch(/K==FLAT&&C\.b<0\.\)/)
})
