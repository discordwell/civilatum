import { expect, it } from 'vitest'
import { box, hex, WORLD, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { Copies, Prop } from '../types'
import type { GL, Pass } from './gpu'
import { copies, NEARBY, type Zone } from './still'

/** A card that does nothing, and a program of it. */
const card = new Proxy({}, { get: (_, k) => (k === 'getExtension' ? () => null : /^[A-Z0-9_]+$/.test(String(k)) ? 1 : () => ({})) }) as GL, pass = { use() {}, at: () => null, int() {} } as unknown as Pass
/** A row of hay twelve metres long, out of so many boxes one behind the other. */
const row = (many: number): Prop => ({ id: `row of ${many}`, draw: (s: Sink) => { for (let i = 0; i < many; i++) box(s, { ...WORLD, o: [(i / many) * 12 - 6, 0.5, 0] }, [6 / many, 0.5, 0.8], hex(0xb48b58)) }, seen: 200 }) as unknown as Prop
/** It lies so many metres before the eye and is turned by so much. */
const lying = (prop: Prop, far: number, yaw: number): Copies => {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)]
  return { prop, n: 1, place: Uint8Array.of(255), at: Float32Array.from([far, 0, 0, c, 0, -s, 0, 1, 0, s, 0, c, 1, 1, 1]) }
}

// Regression (2027-01-02): a first look asked with the ball round a thing whether it begins before him, and the second with the box. Where the one said no and the other yes it was drawn neither with what stands before him nor with the rest, and straws of a row of hay were cut off in the middle.
it('draws whatever there is either with what stands before him or with the rest, wherever it lies', () => {
  const eye: V3 = [0, 1.5, 0], nowhere = new Float64Array(0), lost: string[] = []
  for (const many of [3, 200]) for (let far = 1; far < 18; far += 0.5) for (const yaw of [0, 0.4, 0.8, 1.2, 1.57]) {
    const all = copies(card, [lying(row(many), far, yaw)], true, undefined, true), drawn = (zone?: Zone): number => {
      const cost = { triangles: 0, calls: 0 }
      all.draw(pass, nowhere, eye, NEARBY, cost, { zone })
      return cost.triangles
    }
    const whole = drawn(), parts = [true, false].map((nearer) => drawn({ ahead: [1, 0, 0], upto: 7.2, nearer }))
    if (!whole || parts[0]! + parts[1]! !== whole) lost.push(`${many} at ${far} m, turned by ${yaw}: ${parts.join(' and ')} of ${whole}`)
  }
  expect(lost).toEqual([])
})
