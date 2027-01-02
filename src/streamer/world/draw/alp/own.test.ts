import { expect, it } from 'vitest'
import type { Lamp, V3 } from '../../types'
import { onHim, ownLight } from './own'

const him: V3 = [0, 0, 0], eye = (round: number): V3 => [9 * Math.cos(round), 3, 9 * Math.sin(round)], lantern = (x: number, z: number, y = 1.6): Lamp => ({ at: [x, y, z], much: 8.5 })

// A flame stood a hand's breadth from his cheek, on the far side of him, and the cheek the lens sees was 85 of 255 (two art directors, 2027-01-02).
it('a lantern behind him lights the cheek one sees, hardly less at three wheels than at one, and nobody at six', () => {
  for (const far of [2.6, 7.8]) {
    const { to, hue, back } = ownLight(1, eye(0), him, [lantern(-far * 0.7, far * 0.7)])
    expect(to[0]).toBeGreaterThan(0.3)
    expect(to[2]).toBeGreaterThan(0.5)
    expect(hue[0]).toBeGreaterThan(hue[2] * 2)
    expect(hue[0]).toBeGreaterThan(back[0] * 3)
  }
  expect(onHim(15.6)).toBe(0)
  // (Nor from the yard whoever rides on the ridge of the roof.)
  expect(ownLight(1, eye(0), him, [lantern(2, 0, -60)])).toEqual(ownLight(1, eye(0), him, []))
})
it('between two lanterns he has a side too', () => {
  const { to } = ownLight(1, eye(0), him, [lantern(-2, -4), lantern(1, 8)])
  expect(Math.abs(to[2])).toBeGreaterThan(0.4)
})
it('one farther off, behind his other side, warms that and not the one the moon is on', () => {
  const none = ownLight(1, eye(0), him, []), some = ownLight(1, eye(0), him, [lantern(-12 * none.to[0], -12 * none.to[2])].map((l) => ({ ...l, at: [l.at[0] * 1.6, l.at[1], l.at[2] * 1.6] as V3 })))
  expect(some.hue).toEqual(none.hue)
  expect(some.back[0] - none.back[0]).toBeGreaterThan(0.05)
})
it('by day there is none of it', () => { for (const hour of [0, 0.3, 0.45, 0.6]) expect(ownLight(hour, eye(1), him, [lantern(3, 0)]).much).toBe(0) })
it('it never jumps: not as the lens goes round him, nor as the evening goes by', () => {
  const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  for (const lamps of [[], [lantern(-4, 3)], [lantern(-4, 3), lantern(2, -7)]]) {
    // (Where the lens goes by straight before the light it changes over to his other cheek: in a third of a second, and not from one picture to the next.)
    for (let a = 0.02; a < 2 * Math.PI; a += 0.02) expect(far(ownLight(0.9, eye(a), him, lamps).to, ownLight(0.9, eye(a - 0.02), him, lamps).to)).toBeLessThan(0.2)
    // (So much of the day is an eighth of a second of it, at the quickest.)
    for (let h = 0.6005; h < 1; h += 0.0005) { const [a, b] = [ownLight(h, eye(1), him, lamps), ownLight(h - 0.0005, eye(1), him, lamps)]; expect(Math.max(far(a.to, b.to), far(a.hue, b.hue)) * b.much).toBeLessThan(0.05) }
  }
})
