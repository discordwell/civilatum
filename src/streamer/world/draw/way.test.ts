import { expect, test } from 'vitest'
import { FLOATS, Sink, turned, type V3 } from '../../deadwatch/ending/mesh'
import { ox } from '../cast'
import { lens } from '../land/lens'
import { goers, oneOf, type One } from './troupe'
import { goings, SOFTLY, hides, whole, whoseIs, type Whose } from './way'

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

// Regression (2027-01-01): the uppermost stone of the cairn leans too much to be a floor; it went from under him, and he rode on air for half a second. All as it was in that moment, from his foot.
test('on the alp what he stands on never goes, however it is tilted, and what has gone comes back once and not three times', () => {
  const seen = lens({ at: [10.3, 2.69, -6.11], aim: [-0.51, 2.57, -1.09], up: [0, 1, 0], wide: 0.72 }, 1600, 900), him: V3 = [0, 2, 0]
  const last = (goes?: number): number => {
    const all = goings()
    let u = 0
    for (let i = 0; i < 40; i++) { all.look(100 + i, { ...seen, on: him }, goes); u = all.of('stone', [0.85, -0.77, -1.12], [-2.02, 0.38, 0.81], [0.1, 0.58, -0.03], [-0.99, 0.05, -2.47], 'all') }
    return u
  }
  expect([last(), last(SOFTLY)]).toEqual([1, 0])
  // A post that is before him, and beside him, and before him again, every third of a second.
  const all = goings(), post = (tick: number, off: number): number => { all.look(tick, { ...seen, on: him }, SOFTLY); return all.of('post', [5 + off * 0.5, 1.5, -3 + off], [0.3, 0, 0], [0, 3, 0], [0, 0, 0.3], 'all') }
  let [back, was] = [0, 0]
  for (let i = 0; i < 160; i++) { const u = post(1000 + i, Math.floor(i / 20) % 2 ? 3 : 0); if (was === 1 && u < 1) back++; was = u }
  expect(was).toBe(1)
  expect(back).toBe(0)
})
// A field of the hens' fence stood on the line of the lens: a black pipe with three corners over the whole height of a lovely morning, its lower half of glass (two art directors, 2027-01-02).
test('wire right before the lens goes whole and softly, however long it is; farther off it stays, and so it does as long as he rides at it', () => {
  const all = goings(), net = (tick: number, x: number, at = him): number => { all.look(tick, { ...shot, on: at }, SOFTLY); return all.thin('net', [x, 6, 0], [0.4, 0, 0], [0, 6, 0], [0, 0, 7.5]) }
  const near = Array.from({ length: 20 }, (_, i) => net(100 + i, -7))
  expect(near.at(-1)).toBe(2)
  // First it gets thinner, and then it goes: nothing of it jumps.
  expect(Math.max(...near.slice(1).map((u, i) => u - near[i]!))).toBeLessThan(0.2)
  for (let i = 0; i < 20; i++) net(200 + i, 3)
  expect(net(221, 3)).toBe(0)
  // He rides at it, the lens behind him: it stays to be seen. Through it, and it may go.
  for (let i = 0; i < 20; i++) net(300 + i, -6, [-7.5, 1.95, 0])
  expect(net(321, -6, [-7.5, 1.95, 0])).toBe(0)
  for (let i = 0; i < 20; i++) net(400 + i, -6, [-4.5, 1.95, 0])
  expect(net(421, -6, [-4.5, 1.95, 0])).toBe(2)
})
