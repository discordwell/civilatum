import { expect, it } from 'vitest'
import { FLOATS, hex, Sink, type V3 } from '../../deadwatch/ending/mesh'
import { camera } from '../camera'
import { COURSES, floor } from '../course'
import { startAt, step } from '../engine'
import { begin } from '../fall'
import { point } from '../model'
import type { FallKind, Shot, State } from '../types'
import { heap } from './index'
import { fitPicture } from './picture'

const SIZE = [1054, 593] as const
const c = COURSES.full
function look(s: State, eye = camera()): Shot {
  const shot = eye(s, ...SIZE)
  fitPicture(shot, s, SIZE[0] / SIZE[1])
  return shot
}

// Until 2026-12-28 a guess at what the mountain hides left the covered wagon, the back of the road and half the flank out of it.
it('has the whole Heap in the picture that shows the whole Heap, from every side', () => {
  const { mesh, seen, live } = heap(c)
  const drawn = [0, 30, 60, 85, 110, 140, 200].map((x) => {
    const s = startAt({}, x)
    s.still = 10
    const shot = look(s)
    const things = new Sink()
    live(things, new Sink(), s, {}, shot)
    return [seen(shot), things.n]
  })
  const [still] = drawn[0][0] as [number, number][]
  expect(still[1]).toBe(mesh.n / 10)
  for (const d of drawn) expect(d).toEqual([[still], drawn[0][1]])
})

/** A run from x, tick by tick: a fall first, or none, and then the way up with W held. */
function* run(x: number, ticks: number, kind?: FallKind) {
  const s = startAt({}, x)
  const eye = camera()
  s.speed = 3.9
  if (kind) {
    s.lean = 1
    begin(s, kind)
  }
  for (let i = 0; i < ticks; i++) {
    if (!s.fall) s.lean = s.omega = s.z = 0
    step(s, { drive: 1 })
    yield { s, shot: look(s, eye) }
  }
}
const RUNS: [number, number, FallKind?][] = [[217, 700], [225, 160, 'slip'], [254, 330, 'well']]

// Until 2026-12-28 the station wagon was left out while he was above it, and stood there from one picture to the next in a fall.
it('has the station wagon in every picture that shows its place', () => {
  const { mesh, seen } = heap(c)
  // The corners of the mesh that lie on its roof, up close and coarse.
  const top = point(c, 208, floor(c, 208) + 5.98, -0.5)
  const corner = (i: number): V3 => [mesh.data[i * FLOATS], mesh.data[i * FLOATS + 1], mesh.data[i * FLOATS + 2]]
  const roof = Array.from({ length: mesh.n / FLOATS }, (_, i) => i).filter((i) => {
    const [x, y, z] = corner(i)
    return Math.abs(y - top[1]) < 0.6 && Math.hypot(x - top[0], z - top[2]) < 3.6
  })
  let shown = 0
  for (const args of RUNS) for (const { s, shot } of run(...args)) {
    const { vp } = shot
    const inside = roof.some((i) => {
      const [x, y, z] = corner(i)
      return [0, 1].every((k) => Math.abs(vp[k] * x + vp[4 + k] * y + vp[8 + k] * z + vp[12 + k]) < 1)
    })
    if (!inside) continue
    shown++
    expect(seen(shot).some(([a, b]) => roof.some((i) => i >= a && i < b)), `at x ${s.x}`).toBe(true)
  }
  expect(shown).toBeGreaterThan(300)
})

// It hung where he fell until he was up again, and then over him.
it('has the storm cloud go after him in a fall, and not jump', () => {
  const { live } = heap(c)
  const storm = hex(0x686299)
  const things = new Sink()
  let from: V3 | null = null, moved = 0
  for (const { s, shot } of run(225, 160, 'slip')) {
    things.clear()
    live(things, new Sink(), s, {}, shot)
    const sum = [0, 0, 0, 0]
    for (let i = 0; i < things.n; i += FLOATS) {
      if (storm.some((v, k) => Math.abs(things.data[i + 6 + k] - v) > 0.002)) continue
      for (let k = 0; k < 3; k++) sum[k] += things.data[i + k]
      sum[3]++
    }
    const at: V3 | null = sum[3] ? [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]] : null
    if (at && from) {
      const far = Math.hypot(at[0] - from[0], at[1] - from[1], at[2] - from[2])
      expect(far, `${s.fall?.time} s into it`).toBeLessThan(0.6)
      moved += far
    }
    from = at
  }
  expect(moved).toBeGreaterThan(4)
})
