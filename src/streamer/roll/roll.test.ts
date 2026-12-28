// What nobody who plays or steps the climb can see coming.
import { expect, it } from 'vitest'
import { atIn } from '../deadwatch/ending/mesh'
import { startAt, step } from './engine'
import { tumbling } from './tumble'

// A key held on through a fall threw him over again within a second of landing, and he got nowhere (2026-12-28).
it('a lean key still down after a fall does not throw him over again', () => {
  for (const x of [10, 38, 75, 125, 225, 245]) for (const lean of [-1, 1]) {
    const s = startAt({ seed: 3 }, x)
    while (!s.fall) step(s, { drive: 1, lean })
    while (s.fall) step(s, { drive: 1, lean })
    for (let i = 0; i < 150; i++) step(s, { drive: 1, lean: i < 75 ? lean : 0 })
    expect({ x, lean, falls: s.falls.length }).toEqual({ x, lean, falls: 1 })
  }
})

// Leaning into the parked car in the air put him inside it, and he fell through the road for ever (2026-12-28).
it('nobody falls through the way beside the parked car', () => {
  for (let x = 85; x < 91; x += 0.5) for (let z = -2.4; z < 1.7; z += 0.2) for (const lean of [-1, 1]) {
    const s = Object.assign(startAt({ seed: 3 }, x), { z, speed: 4, air: 0.1, jumping: true })
    s.height += 1.5
    for (let i = 0; i < 180 && !s.fall; i++) step(s, { drive: 1, lean })
    expect(s.height).toBeGreaterThan(4)
  }
})

// Suitcases and gusts ran on behind a menu, and stood on top of him when it closed (2026-12-28).
it('a menu stops the whole climb', () => {
  const s = startAt({ seed: 1 }, 188)
  for (let i = 0; i < 60; i++) step(s, { drive: 1 })
  const { menu: _, ...before } = structuredClone(s)
  s.menu = { kind: 'pause', age: 0, pick: 0 }
  for (let i = 0; i < 90; i++) step(s, { drive: 1 })
  const { menu, ...after } = s
  expect(menu?.age).toBe(90)
  expect(after).toEqual(before)
})

// Every fall began with him inside his cheese, and it flew through him all the way (2026-12-28). Its arcs find their own way
// round whatever the course puts there.
it('he and his cheese are never in each other in a fall', () => {
  for (const [x, lean] of [[12, 1], [45, 1], [45, -1], [76, 1], [92, 1], [125, -1], [190, 1], [207, -1], [225, 1], [240, -1], [252.5, 1], [51, 0], [96.5, 0], [146, 0],
    [165, 0], [211.6, 0]] as const) for (const seed of [1, 2, 3]) {
    const s = Object.assign(startAt({ seed }, x), { speed: 3.8 })
    while (!s.fall) step(s, { drive: 1, lean: lean || (Math.abs(s.lean) > 0.1 ? -Math.sign(s.lean) : 0) })
    while (s.fall) {
      const f = s.fall
      // First and last he stands on it.
      if (f.time > f.hang + 0.1 && f.time < f.scoop - 0.1) {
        const { foot, wheel } = tumbling(s, f)
        const [m, w] = [atIn(foot, [0, 0.9, 0]), wheel.o]
        expect(Math.hypot(m[0] - w[0], m[1] - w[1], m[2] - w[2]), `${f.by} from ${x}, seed ${seed}, at ${f.time.toFixed(2)} s`).toBeGreaterThan(1.3)
      }
      step(s)
    }
  }
})
