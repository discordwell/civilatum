import { expect, it } from 'vitest'
import { atIn, dirIn, Sink, turned, WORLD } from '../../deadwatch/ending/mesh'
import { bathDuck, coneCrowd, dog, duckling, familyCar, flamingo, grandma, headOf, jury, kid, mom, ox } from './index'

it('carries the hat with the rider, including when its mesh is stretched or stamped small', () => {
  const sink = new Sink()
  const frame = turned([103, -9, 64], -1.21, 0.4, -0.34)
  for (const draw of [ox, bathDuck, duckling, jury, flamingo, grandma, mom, kid, dog, coneCrowd]) {
    const p = { look: -0.91, flat: 0.48, turn: 0.583, squeeze: 1, air: 1, step: 0.51, out: -0.81, lean: 0.32 }
    const local = headOf(draw(sink, WORLD, p))
    const moved = headOf(draw(sink, frame, p))
    for (const axis of ['x', 'y', 'z', 'o'] as const) {
      const expected = axis === 'o' ? atIn(frame, local.o) : dirIn(frame, local[axis])
      moved[axis].forEach((v, i) => expect(v).toBeCloseTo(expected[i], 6))
      if (axis !== 'o') expect(Math.hypot(...moved[axis])).toBeCloseTo(1)
    }
    sink.clear()
  }
})

it('the pointer removes exactly the highlighted part each time and leaves the driver in place', () => {
  const s = new Sink()
  for (const far of [0, 1]) {
    const draw = (gone: number, piece = 0) => {
      s.clear()
      return familyCar(s, WORLD, { gone, piece, far, closed: 1, hatch: 0.4, roll: 0.19 })
    }
    const whole = draw(0)
    let left = s.n
    for (let i = 1; i <= 16; i++) {
      draw(0, i)
      expect(s.n).toBeGreaterThan(0)
      left -= s.n
      const next = draw(i)
      expect(s.n).toEqual(left)
      expect(next.seat).toEqual(whole.seat)
      expect(next.wheel).toEqual(whole.wheel)
    }
    expect(left).toEqual(0)
  }
})
