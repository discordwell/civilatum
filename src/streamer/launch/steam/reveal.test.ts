import { beforeAll, expect, test } from 'vitest'
import { add, atIn, Sink, turned, type V3 } from '../../deadwatch/ending/mesh'
import { buildNow } from '../../world/land/build'
import { lens } from '../../world/land/lens'
import { create } from '../../world/ride/engine'
import type { World } from '../../world/types'
import { launch } from '../timing'
import { PLACES } from './layout'
import { REVEALS } from './Reveal'

let world: World
beforeAll(async () => {
  world = buildNow(await REVEALS.map())
}, 60_000)

const screens = [16 / 9, 600 / 1300]
const up: V3 = [0, 1, 0]

// From the pivot of Greg's head to the left eye and the horn tip in the resting head frame (shapes/ox).
const rest = turned([0, 0, 0], 0, 0, -0.6)
const socket = atIn(rest, [3.3, 0.3, -1.6])
const horn = atIn(rest, [2.5, 6, -5.9])

test.each(screens)('clear travel and sight lines between cuts at aspect %f', shape => {
  const show = REVEALS.director(world, create), sink = new Sink()
  let previous: V3 | undefined
  for (let frame = launch.over * 60; frame < launch.release * 60; frame++) {
    const t = frame / 60, note = `at ${t.toFixed(3)} s`
    const { eye, s, look, more } = show(t, t, shape)
    const cut = t === launch.over || t === launch.rim || t === launch.withGreg
    expect(look.cut, note).toBe(cut)
    if (!cut && previous) expect(world.solid.ray(previous, eye.at), note).toBeNull()
    previous = eye.at
    const shot = lens(eye, shape, 1)
    for (const h of [0.6, 2, 3]) {
      const mark = add(s.ride.at, up, h), p = shot.see(mark)!
      if (t < launch.rim && (p.x < 0 || p.x > shape || p.y < 0 || p.y > 1)) continue
      expect(world.solid.ray(eye.at, mark), `${note}, ${h} m above the ground`).toBeNull()
    }
    if (t < launch.rim || t > launch.back) continue
    const foot = shot.see(s.ride.at)!, ears = shot.see(add(s.ride.at, up, 3.65))!
    expect(foot.y, note).toBeLessThan(1)
    expect(ears.y, note).toBeGreaterThan(0)
    expect(foot.x / shape, note).toBeGreaterThan(0)
    expect(foot.x / shape, note).toBeLessThan(1220 / 1600)
    if (t < launch.withGreg) continue
    sink.clear()
    const { head } = more!(sink)
    expect(shot.see(atIn(head, socket))!.x / shape, note).toBeGreaterThan(0.08)
    if (t >= launch.title) {
      expect(foot.y - ears.y, note).toBeGreaterThanOrEqual(0.4)
      expect(shot.see(atIn(head, horn))!.y, note).toBeGreaterThan(0.15)
    }
  }
})

test.each(screens)('the two faces survive the Release and shop crops at aspect %f', shape => {
  const show = REVEALS.director(world, create), sink = new Sink()
  for (const [t, box, position] of [[launch.release, PLACES.ready, 0.5], [launch.turned, PLACES.shop, 0.24]] as const) {
    const width = box.w / box.h, scale = Math.max(1, width / shape)
    for (let tick = 0; tick <= 600; tick += 6) {
      const { s, eye, more } = show(t, t + tick / 60, shape)
      const shot = lens(eye, shape, 1)
      sink.clear()
      const { head } = more!(sink)
      for (const point of [atIn(head, socket), s.ride.at, add(s.ride.at, up, 3.65)]) {
        const p = shot.see(point)!
        const x = (p.x * scale - position * (shape * scale - width)) / width
        const y = 0.5 + (p.y - 0.5) * scale
        expect(Math.min(x, 1 - x, y, 1 - y)).toBeGreaterThan(0.05)
      }
    }
  }
})

test('he looks round before the title and holds the same pose when seeking back to the still', () => {
  const show = REVEALS.director(world, create)
  const pose = (t: number) => show(t, t, 16 / 9).s.lead?.pose
  const still = launch.title + 1
  const held = pose(still)!
  expect(pose(launch.pass)).toBeUndefined()
  expect(pose(launch.withGreg)!.you).toBe(0)
  expect(pose(launch.title)!.you).toBe(1)
  expect(pose(still)).toEqual(held)
})
