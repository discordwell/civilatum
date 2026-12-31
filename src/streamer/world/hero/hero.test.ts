import { expect, it } from 'vitest'
import { dot, len, Sink, sub, unit } from '../../deadwatch/ending/mesh'
import { newCar } from '../ride/cars'
import type { Frame, State, V3, Wheel } from '../types'
import { framesOf } from './bones'
import { example, shot, world } from './demo'
import { hero } from './index'

const [HEAD, CHEST, PAWS] = [0, 4, [5, 6]] as const
const degrees = (a: V3, b: V3): number => (Math.acos(Math.min(1, dot(unit(a), unit(b)))) * 180) / Math.PI
const drawn = (m: Sink, s: State, at: V3): Frame[] => {
  m.clear()
  hero(m, s, world, { ...shot, at })
  return framesOf(m)!
}

it('when the eye passes right behind him he turns his head to the other shoulder, and does not have it there at once', () => {
  const s = example('Trot', 8, 0, 0), m = new Sink()
  // From his right to his left within one tick, where the shorter way round changes.
  const from = (side: number): V3 => [-8, 4, side]
  let was = drawn(m, s, from(0.6))[HEAD]!
  const first = was
  for (let i = 0; i < 40; i++) {
    s.tick++
    const now = drawn(m, s, from(-0.6))[HEAD]!
    expect(degrees(was.x, now.x)).toBeLessThan(40)
    was = now
  }
  // But he does get there; it is no farther than that, for over either shoulder he looks at you.
  expect(degrees(first.x, was.x)).toBeGreaterThan(60)
})

it('his hands lie on the steering wheel the same way wherever he drives', () => {
  const grips = (at: V3) => {
    const s = example('Cone Rally', 1, 0, 0)
    s.ride = { ...newCar('racer', { at, yaw: 0.8 }), steer: 0.4 }
    const f = drawn(new Sink(), s, [at[0] - 7, at[1] + 4, at[2] + 3]), chest = f[CHEST]!
    return PAWS.flatMap((b) => [f[b]!.x, f[b]!.y].flatMap((v) => [dot(v, chest.x), dot(v, chest.y), dot(v, chest.z)]))
  }
  const [here, there] = [grips([0, 0, 0]), grips([-190, 6, 140])]
  here.forEach((v, i) => expect(there[i]).toBeCloseTo(v, 2))
})

it('however deep the bend he jumps out of, he is over his cheese', () => {
  for (const lean of [-0.75, 0.75]) {
    const s = example('Trot', 8, lean, 0), r = s.ride as Wheel
    Object.assign(r, { air: 30, vy: 2, at: [0, 2, 0] })
    s.moments.push({ kind: 'jump', tick: s.tick - 19, at: r.at, power: 1, weight: 1 })
    const [x, , z] = sub(drawn(new Sink(), s, [-8, 5, 3])[CHEST]!.o, r.at)
    expect(len([x, 0, z])).toBeLessThan(0.5)
  }
})
