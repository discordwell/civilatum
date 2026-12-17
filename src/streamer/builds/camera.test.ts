import { expect, it } from 'vitest'
import { botInput } from './bot'
import { DT } from './core'
import { step } from './engine'
import { qYaw, rotate, sub, type Quat, type Vec3 } from './math'
import { startPlaytest } from './playtest'
import { STRIDE, buildScene, type Scene } from './render/scene'
import type { Tier } from './types'

// What the chase camera shows: the car, not the back of whatever stands between them.

/** Something drawn lies between the camera and the car: a box clear of the car and too wide to see past. */
function carHidden(scene: Scene, car: Vec3): boolean {
  const eye = scene.camera.eye
  const to: Vec3 = [car[0], car[1] + 0.4, car[2]]
  const mid: Vec3 = [(eye[0] + to[0]) / 2, (eye[1] + to[1]) / 2, (eye[2] + to[2]) / 2]
  const reach = Math.hypot(to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]) / 2
  const a = scene.boxes
  for (let i = 0; i < scene.count; i++) {
    const o = i * STRIDE
    const c: Vec3 = [a[o]!, a[o + 1]!, a[o + 2]!]
    if (Math.hypot(c[0] - mid[0], c[1] - mid[1], c[2] - mid[2]) > reach + a[o + 3]! + a[o + 4]! + a[o + 5]!) continue
    const h = [a[o + 3]!, a[o + 4]!, a[o + 5]!].sort((x, y) => x - y)
    // The car's own boxes, and thin things (a post, a raindrop) that a car shows round.
    if (Math.hypot(c[0] - car[0], c[1] - car[1], c[2] - car[2]) < 3.2 || h[1]! < 0.5) continue
    const inv: Quat = [-a[o + 6]!, -a[o + 7]!, -a[o + 8]!, a[o + 9]!]
    const p = rotate(inv, sub(eye, c))
    const d = rotate(inv, sub(to, eye))
    let t0 = 0
    let t1 = 1
    for (let k = 0; k < 3 && t0 <= t1; k++) {
      const half = a[o + 3 + k]!
      if (Math.abs(d[k]) < 1e-9) {
        if (Math.abs(p[k]) > half) t0 = 2
        continue
      }
      const ta = (-half - p[k]) / d[k]
      const tb = (half - p[k]) / d[k]
      t0 = Math.max(t0, Math.min(ta, tb))
      t1 = Math.min(t1, Math.max(ta, tb))
    }
    if (t0 <= t1) return true
  }
  return false
}

// verify-builds-r2 found the clean Flip Lot's chase camera behind a tree for a third of a second, the car hidden. The
// camera now moves in front of anything solid, as Roblox's does, and the bus is solid from end to end, so the car
// cannot drive into it either.
// The two lots, and the release's highway with its wrecks, poles, trees and rocks.
it.each([2, 3, 6] as Tier[])('tier %i: the chase camera never loses the car behind something', (tier) => {
  const s = startPlaytest({ tier, seed: 7, bugs: [] })
  let run = 0
  let worst = 0
  let at = 0
  for (let i = 0; i < 60 * 90 && s.phase !== 'over'; i++) {
    step(s, botInput(s))
    // Every other frame, with the highway's coarse ground: the scene is the slow part, and a car hidden for longer
    // than a blink still shows.
    if (i % 2 === 1) continue
    const scene = buildScene(s, i * DT, { tile: 6 })
    if (s.phase !== 'drive') continue
    run = carHidden(scene, s.car.pos) ? run + 1 : 0
    if (run > worst) {
      worst = run
      at = s.t
    }
  }
  expect(worst, `hidden for ${worst * 2} ticks, up to ${at.toFixed(2)} s`).toBeLessThanOrEqual(2)
})

it('the bus is solid from one end to the other', () => {
  const s = startPlaytest({ tier: 3, seed: 7, bugs: [] })
  const bus = s.props.find((p) => p.kind === 'bus')!
  // Drive at the bus's end, a metre in from its tip, square on to its side.
  const end = rotate(qYaw(bus.yaw), [0, 0, 4.5])
  const side = rotate(qYaw(bus.yaw), [1, 0, 0])
  s.car.pos = [bus.pos[0] + end[0] + side[0] * 8, 0.95, bus.pos[2] + end[2] + side[2] * 8]
  s.car.yaw = Math.atan2(-side[0], -side[2])
  s.car.rot = qYaw(s.car.yaw)
  s.car.vel = [-side[0] * 12, 0, -side[2] * 12]
  s.phase = 'drive'
  const axis = rotate(qYaw(bus.yaw), [0, 0, 1])
  let deepest = Infinity
  for (let i = 0; i < 60 * 2; i++) {
    step(s, { ...botInput(s), throttle: 1, steer: 0 })
    const d: [number, number] = [s.car.pos[0] - bus.pos[0], s.car.pos[2] - bus.pos[2]]
    const along = Math.abs(d[0] * axis[0] + d[1] * axis[2])
    // Beside the bus (its spine runs 4.2 m each way, with 1.3 m of bus round it), how close the car's middle comes.
    if (along < 4.2 + 1.3) deepest = Math.min(deepest, d[0] * side[0] + d[1] * side[2])
  }
  // The car's middle stays its own half width out from the bus's side. A car pressed against the round end may
  // scrape off round it (engine.ts bump), but never into the bus.
  expect(deepest).toBeGreaterThan(1.3 + 1)
})

// play-w3d's Flip Lot was "an almost empty orange screen with a small car": with gravityQuits the car floated level at
// full speed off the map, the camera following it level into an empty sky.
it('looks down past a car that gravity let go of, at the lot it floats over', () => {
  const s = startPlaytest({ tier: 3, seed: 7, bugs: ['gravityQuits'] })
  while (s.t < 9 && s.phase === 'drive') step(s, botInput(s))
  expect(s.glitch.noGravity).toBe(true)
  expect(s.car.pos[1]).toBeGreaterThan(40)
  // Still over the lot, and the camera looks steeply down at it.
  expect(Math.max(Math.abs(s.car.pos[0]), Math.abs(s.car.pos[2]))).toBeLessThan(120)
  const cam = buildScene(s, s.t).camera
  const look = sub(cam.target, cam.eye)
  expect(-look[1] / Math.hypot(look[0], look[2])).toBeGreaterThan(1)
})
