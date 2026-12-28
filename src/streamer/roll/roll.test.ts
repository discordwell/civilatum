// What nobody who plays or steps the climb can see coming.
import { expect, it } from 'vitest'
import { startAt, step } from './engine'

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

// Coming down fast right in front of a step he bumped into it for ever, and sank through the way meanwhile (2026-12-28).
it('nobody falls through the way in front of a step', () => {
  for (let x = 35.9; x < 36; x += 0.013) for (let vy = -13; vy < -5; vy += 1) for (let up = 0; up < 0.3; up += 0.07) {
    const s = Object.assign(startAt({ seed: 3, course: 'test' }, x), { x, height: 2.2 + up, vy, speed: 3.9, air: 0.8, jumping: true })
    for (let i = 0; i < 60 && !s.fall; i++) step(s, { drive: 1 })
    expect(s.height).toBeGreaterThan(2.1)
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
