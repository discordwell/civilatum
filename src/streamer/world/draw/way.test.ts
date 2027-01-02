import { expect, test } from 'vitest'
import { FLOATS, Sink, turned, type V3 } from '../../deadwatch/ending/mesh'
import { ox } from '../cast'
import { lens } from '../land/lens'
import type { World } from '../types'
import { goers, oneOf, type One } from './troupe'
import { givesWay, goings, hides, whole, whoseIs, type Whose } from './way'

// The best picture of an hour, his face just before the fall, had a mug before it (2026-12-31). What stands between the eye and him goes, and what stands beside him does not.
const him: V3 = [0, 1.95, 0], shot = lens({ at: [-9, 4, 0], aim: him, up: [0, 1, 0], wide: 0.9 }, 1600, 900)
const box = ([x, y, z]: V3, r: number): boolean => whole([x - r, y - r, z - r], [x + r, y + r, z + r], him, shot)

test('what stands before him goes', () => {
  expect(box([-4, 2.6, 0], 0.7)).toBe(true)
  // Right before the lens, at the edge of the picture.
  expect(box([-7, 3.4, 1.1], 0.6)).toBe(true)
})
test('what stands beside him, behind him or far off stays, and so does a house', () => {
  expect(box([-4, 1, 4], 0.7)).toBe(false)
  expect(box([4, 2, 0], 1.5)).toBe(false)
  expect(box([0, 1, 1.6], 0.5)).toBe(false)
  expect(box([-4, 4, 5], 5)).toBe(false)
  // A plank on his way to where he is.
  expect(whole([-7, -0.1, -1], [-1, 0.1, 1], him, shot)).toBe(false)
})
test('what he can steer to stays, however large it stands beside him', () => {
  // The anvil of the stunt lot went just when he could have had it (2026-12-31).
  const anvil = [[-4.3, 0.2, 1.9], [-1.7, 2.3, 4.5]] as const, balloon = [[-6.6, 2.2, 1], [-5, 3.8, 2.6]] as const
  expect([whole(...anvil, him, shot), whole(...anvil, him, shot, 'lure')]).toEqual([true, false])
  expect(whole(...balloon, him, shot, 'lure')).toBe(true)
})
test('in the pause a tree before him goes too, and beside him it stays', () => {
  const still = { ...shot, still: true }, tree = [[-8, 0, -5], [-1, 12, 5]] as const
  expect(whole(...tree, him, shot)).toBe(false)
  expect(whole(...tree, him, still)).toBe(true)
  expect(whole([2, 0, -5], [9, 12, 5], him, still)).toBe(false)
})
// The second one's picture 23 (2026-12-31): flamingos of glass before his cheese.
test('what is smaller than a third of him stays before him, and what is larger is gone within a tenth of a second and stays gone', () => {
  expect(box([-2, 1.2, 0], 0.4)).toBe(false)
  // But none stays before his face.
  expect(box([-2, 2.9, 0], 0.4)).toBe(true)
  const all = goings(), at = (tick: number, z: number): number => { all.look(tick, { ...shot, on: him }); return all.of('bird', [-3, 1.5, z], [0.5, 0, 0], [0, 1.1, 0], [0, 0, 0.5], 'lives') }
  expect([at(100, 3), at(102, 0), at(104, 0), at(105, 0), at(112, 0)].map((u) => +u.toFixed(2))).toEqual([0, 0.4, 0.8, 1, 1])
  // At the edge of where it hides him it does not come and go.
  const edge = Array.from({ length: 60 }, (_, i) => at(113 + i, 0.86 + 0.05 * Math.sin(i)))
  expect(edge.every((u) => u === edge[0])).toBe(true)
  expect(at(175, 3)).toBeLessThan(1)
})
// The third one's strip of a jump (2026-12-31): letters of the title as glass, in three pictures of twenty-one.
test('nothing is half there for longer than a tenth of a second, however it flies about before him', () => {
  const all = goings(), at = (tick: number, z: number): number => { all.look(tick, { ...shot, on: him }); return all.of('letter', [-3, 1.5, z], [0.5, 0, 0], [0, 1.1, 0], [0, 0, 0.5], 'all') }
  let half = 0, most = 0
  for (let i = 0; i < 600; i++) {
    // It comes and goes every few ticks: what has begun to go goes all the way.
    const u = at(100 + i, 2 * Math.sin(i * 0.9))
    half = u > 0 && u < 1 ? half + 1 : 0
    most = Math.max(most, half)
  }
  expect(most).toBeGreaterThan(0)
  expect(most).toBeLessThanOrEqual(6)
})
// Third link, L9030 and L11071 (2026-12-31): the inside of a tree over the whole picture. Half of all trees are higher than what counts as a house, and those never went.
test('a tree goes when the eye stands in its leaves or it hides him, and beside him it stays', () => {
  const tree = (x: number, z: number, whose: Whose): boolean => hides([x, 5.2, z], [2.8, 0, 0], [0, 5.2, 0], [0, 0, 2.8], him, shot, whose)
  expect([tree(-9, 1, 'tree'), tree(-5, 0.5, 'tree'), tree(-5, 0.5, 'all')]).toEqual([true, true, false])
  expect(tree(-3, 7, 'tree')).toBe(false)
  // Under its leaves the eye sees him.
  expect(hides([-9, 7.4, 1], [2.8, 0, 0], [0, 5.2, 0], [0, 0, 2.8], him, { ...shot, at: [-9, 1.5, 0] }, 'lives')).toBe(false)
})
test('what no ray finds goes even when it is as large as a house', () => {
  const sheet = (whose: Whose): boolean => hides([-4, 3, 0], [0.4, 0, 0], [0, 3.6, 0], [0, 0, 5.1], him, shot, whose)
  expect([sheet('soft'), sheet('all')]).toEqual([true, false])
  expect([whoseIs({ id: 'heap.page.3' }), whoseIs({ id: 'things.fir', solid: true }), whoseIs({ id: 'things.hut', solid: true })]).toEqual(['soft', 'tree', 'all'])
})
test('whoever overtakes the eye and him goes, although its middle is beside the lens already', () => {
  const van = (z: number, whose: Whose = 'lives'): boolean => hides([-9.4, 3, z], [3.6, 0, 0], [0, 2.6, 0], [0, 0, 1.4], him, shot, whose)
  expect([van(1.2), van(3.4)]).toEqual([true, false])
})

// Regression (2026-12-31): the ox that fishes him out of the river was gone, for it stood before him, and its scarf and its daisy stayed in the air.
test('whoever goes out of his way takes along what he wears and what he has in his mouth', () => {
  const goes = goings(), goer = goers(goes)
  let went = 0
  for (let i = 0; i < 80; i++) {
    const m = new Sink(), them: One[] = []
    ox(m, turned([-5, -1.2, 5 - i * 0.12], 0.3), { chew: 0.4, daisy: 1, live: { now: i / 60, seed: 0, him, me: them } })
    for (let k = 0; k < m.n;) {
      const one = oneOf(m.data, k)
      if (one) them.push(one)
      k += one?.long ?? 3 * FLOATS
    }
    goes.look(100 + i, { ...shot, on: him })
    const gone = them.map((one, n) => goer(one, n, true))
    expect(them.map((o) => o.it.id)).toEqual(expect.arrayContaining(['collar', 'daisy']))
    expect(new Set(gone).size, `${i}: ${gone}`).toBe(1)
    went = Math.max(went, gone[0]!)
  }
  expect(went).toBe(1)
})

// Regression (2027-01-02): he had climbed up to the great bell, and it melted before his face, post by post, and its ribbon hung in the air with nothing to hold it. On the alp the lens goes round things, and nothing of them goes.
test('on the alp nothing goes, and elsewhere what stands before him does', () => {
  const gone = (level: boolean): number => { const all = goings(), map = { level: level ? {} : undefined } as unknown as World['map']; let u = 0; for (let i = 0; i < 40; i++) { all.look(100 + i, givesWay({ map }, { ...shot, on: him })); u = all.of('bell', [-4, 2.6, 0], [0.7, 0, 0], [0, 0.7, 0], [0, 0, 0.7], 'all') } return u }
  expect([gone(true), gone(false)]).toEqual([0, 1])
})
