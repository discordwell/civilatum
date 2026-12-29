import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, eyeOf, step } from '../../ride'
import { person } from '../../ride/people'
import type { Input, State } from '../../types'

const island = MAPS.island!
const w = buildNow({ ...island, places: island.places.filter((p) => p.id === 'trail' || !p.rx) })
const start = (x: number, y: number, z: number, yaw: number, seed = 1): State => create(w, { seed, ride: 'wheel', at: { at: [x, y, z], yaw } })
const wet = (s: State): number => (s.ride.kind === 'wheel' ? s.ride.wet : 0)

// No Way ran over it, its ropes held nobody, and a bend at its head threw out who came down to it: it is the only road to THE WEST.
it('whoever holds W is led over the footbridge to THE WEST and back, and a beginner gets over it dry', () => {
  for (const [x, y, z, yaw, there] of [[-232, 5, 87, 2.03, (s: State) => s.ride.at[0] < -290], [-296, 7.3, 11, 0.5, (s: State) => s.ride.at[2] > 82]] as const) for (const seed of [1, 2, 3]) {
    const s = start(x + (seed - 2) * 0.6, y, z, yaw, seed)
    let most = 0
    for (let t = 0; t < 1500 && !there(s); t++) {
      step(w, s, { drive: 1 })
      most = Math.max(most, wet(s))
    }
    expect([there(s), most]).toEqual([true, 0])
  }
  for (let seed = 1; seed <= 6; seed++) {
    const s = start(-236, 3.4, 79, Math.PI / 2, seed)
    const keys = person('beginner', seed, { points: [[-236, 76], [-236, 66], [-236, 56], [-236, 46], [-236, 38], [-236, 30]], leaps: [], loop: false })
    let most = 0
    for (let t = 0; t < 1800 && s.ride.at[2] > 40; t++) {
      step(w, s, keys(s))
      most = Math.max(most, wet(s))
    }
    expect([s.ride.at[2] <= 40, most]).toEqual([true, 0])
  }
})

// The planks came between the two, and the eye jumped into his face.
it('the eye keeps its distance while the current carries him under the footbridge', () => {
  for (const [z, yaw, keys] of [[62, -2.36, { jump: true }], [62, 0, { drive: 1, lean: 1 }], [50, 3.14, { jump: true }], [48, 2.8, { drive: 1 }]] as readonly [number, number, Input][]) {
    const s = start(-230, -0.4, z, yaw)
    let near = 99
    for (let t = 0; t < 420; t++) {
      step(w, s, keys)
      const { at } = eyeOf(w, s), him = s.fall?.him.at ?? s.ride.at
      near = Math.min(near, Math.hypot(at[0] - him[0], at[2] - him[2]))
    }
    expect(near).toBeGreaterThan(5)
  }
})

// Half out of the water he was turned along the rock, and swam past it out to sea.
it('whoever has fallen off the footbridge and holds W gets up on the other side', () => {
  for (const x of [-232, -240]) for (const z of [46, 50, 54]) for (const yaw of [Math.PI / 2, Math.PI / 2 + 0.3]) {
    const s = start(x, -0.4, z, yaw, 5)
    let t = 0
    for (; t < 1500 && (s.fall || s.ride.air || s.ride.at[1] < 4.8); t++) step(w, s, { drive: 1 })
    expect(t).toBeLessThan(1500)
  }
})
