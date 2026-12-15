import { expect, it } from 'vitest'
import { botInput } from './bot'
import type { Camera } from './camera'
import { step } from './engine'
import { add, cross, norm, qAxisAngle, qMul, rotate, scale, sub, type Quat, type Vec3 } from './math'
import { BoxList, blockTop, fallHole, groundGrid, groundHides, pictureCamera, pictureOf, shownPx } from './picture'
import { startPlaytest } from './playtest'
import type { Tier } from './types'

// The raster the engine counts a bug on screen by (picture.ts shownPx), held to a ray cast: a different way of asking
// the same question. For each pixel a ray leaves the eye, and the nearest box face it enters in front of the near
// plane owns the pixel; a box round the eye shows only its inside, which gl.ts culls, so it owns none.

const NEAR = 0.1

function rayCastPx(cam: Camera, mirror: Camera | null, w: number, h: number, boxes: { c: Vec3; h: Vec3; q: Quat }[], thing: number): number {
  const p = pictureOf(w, h, cam, mirror, { near: 1e6, far: 2e6 })
  const views: { cam: Camera; vp: number[]; cover: number[] | null }[] = [
    { cam, vp: [0, 0, w, h], cover: mirror ? [p.mirrorAt[0] - 4, p.mirrorAt[1] - 4, p.mirrorAt[2] + 4, p.mirrorAt[3] + 4] : null },
  ]
  if (mirror) views.push({ cam: mirror, vp: [...p.mirrorAt], cover: null })
  let px = 0
  for (const v of views) {
    const fwd = norm(sub(v.cam.target, v.cam.eye))
    const right = norm(cross(fwd, [0, 1, 0]))
    const up = cross(right, fwd)
    const tan = Math.tan((v.cam.fov * Math.PI) / 360)
    const [x0, y0, x1, y1] = v.vp as [number, number, number, number]
    const aspect = (x1 - x0) / (y1 - y0)
    for (let Y = y0 + 0.5; Y < y1; Y++) {
      for (let X = x0 + 0.5; X < x1; X++) {
        if (v.cover && X >= v.cover[0]! && X < v.cover[2]! && Y >= v.cover[1]! && Y < v.cover[3]!) continue
        const nx = ((X - x0) / (x1 - x0)) * 2 - 1
        const ny = 1 - ((Y - y0) / (y1 - y0)) * 2
        // Along this ray, the distance t is the depth along the view.
        const dir = add(fwd, add(scale(right, nx * tan * aspect), scale(up, ny * tan)))
        let best = Infinity
        let owner = -1
        boxes.forEach((b, i) => {
          const inv: Quat = [-b.q[0], -b.q[1], -b.q[2], b.q[3]]
          const o = rotate(inv, sub(v.cam.eye, b.c))
          const d = rotate(inv, dir)
          let t0 = -Infinity
          let t1 = Infinity
          for (let k = 0; k < 3; k++) {
            if (Math.abs(d[k]) < 1e-12) {
              if (Math.abs(o[k]) > b.h[k]) t0 = Infinity
              continue
            }
            const ta = (-b.h[k] - o[k]) / d[k]
            const tb = (b.h[k] - o[k]) / d[k]
            t0 = Math.max(t0, Math.min(ta, tb))
            t1 = Math.min(t1, Math.max(ta, tb))
          }
          if (t0 <= t1 && t0 >= NEAR && t0 < best) {
            best = t0
            owner = i
          }
        })
        if (owner === thing) px++
      }
    }
  }
  return px
}

/** A seeded scene: boxes of every size and turn ahead of a camera, some cut by its near plane, one round its eye. */
function scene(seed: number) {
  let n = seed * 7919 + 17
  const r = () => {
    n = (Math.imul(n, 1103515245) + 12345) >>> 0
    return n / 2 ** 32
  }
  const cam: Camera = { eye: [r() * 4, 2 + r() * 3, r() * 4], target: [r() * 6 - 3, r() * 3, 30], fov: 50 + r() * 20 }
  const boxes: { c: Vec3; h: Vec3; q: Quat }[] = []
  for (let i = 0; i < 14; i++) {
    const near = i < 3
    const c: Vec3 = near ? add(cam.eye, [r() * 0.8 - 0.4, r() * 0.6 - 0.3, r() * 0.6]) : [r() * 30 - 15, r() * 12 - 4, 4 + r() * 50]
    const h: Vec3 = near ? [0.05 + r() * 0.3, 0.05 + r() * 0.3, 0.05 + r() * 0.6] : [0.2 + r() * 3, 0.2 + r() * 3, 0.2 + r() * 3]
    const q = qMul(qAxisAngle([0, 1, 0], r() * 6), qAxisAngle(norm([r() - 0.5, r() - 0.5, r() - 0.5]), r() * 2))
    boxes.push({ c, h, q })
  }
  boxes.push({ c: add(cam.eye, [0.2, -0.1, 0.1]), h: [1.5, 1.5, 1.5], q: [0, 0, 0, 1] })
  const mirror: Camera | null = seed % 2 ? { eye: [cam.eye[0], cam.eye[1], 40], target: [cam.eye[0], cam.eye[1], 0], fov: 55 } : null
  return { cam, mirror, boxes }
}

it.each([1, 2, 3, 4, 5, 6])('the raster and a ray cast agree on how much of each box shows (scene %i)', (seed) => {
  const W = 160
  const H = 108
  const { cam, mirror, boxes } = scene(seed)
  const pic = pictureOf(W, H, cam, mirror, { near: 1e6, far: 2e6 })
  let total = 0
  let off = 0
  boxes.forEach((b, i) => {
    const thing = new BoxList()
    thing.add(b.c, b.h, b.q, 0)
    // Every box stands in the way, the thing's own too: it never hides itself.
    const others = new BoxList()
    boxes.forEach((o) => others.add(o.c, o.h, o.q, 0))
    const got = shownPx(pic, thing, 1, () => ({ boxes: others }), 0.9, Infinity, Infinity)[0]!
    const want = rayCastPx(cam, mirror, W, H, boxes, i)
    total += want
    off += Math.abs(got - want)
    // A pixel or so along each edge may fall either way; never a patch.
    expect(Math.abs(got - want), `box ${i}`).toBeLessThanOrEqual(Math.max(6, want * 0.06))
  })
  expect(total).toBeGreaterThan(2000)
  expect(off / total).toBeLessThan(0.02)
})

// The engine does not draw the ground's thousands of blocks: it walks their grid along each line of sight
// (groundHides). Held here to the blocks themselves, as the scene draws them, and a segment test against each.
it.each([
  ['the lot, with fallThrough\'s hole open', 2],
  ['the baseplate', 1],
  ['the highway', 4],
  ['the storm highway', 6],
] as [string, Tier][])('the ground walk hides exactly what the ground blocks hide: %s', (_name, tier) => {
  const s = startPlaytest({ tier, seed: 7, bugs: tier === 2 ? ['fallThrough'] : [] })
  for (let i = 0; i < 60 * 30 && (tier === 2 ? !fallHole(s) : s.phase !== 'drive'); i++) step(s, botInput(s))
  for (let i = 0; i < 60; i++) step(s, botInput(s))
  const g = groundGrid(s, pictureCamera(s).eye)
  if (tier === 2) expect(g.hole).not.toBeNull()
  const blocks: { c: Vec3; h: Vec3 }[] = []
  for (let i = 0; i < g.nx; i++) {
    for (let k = 0; k < g.nz; k++) {
      const top = blockTop(g, i, k)
      if (!Number.isNaN(top)) blocks.push({ c: [g.x0 + (i + 0.5) * g.t, top - g.depth / 2, g.z0 + (k + 0.5) * g.t], h: [g.t / 2, g.depth / 2, g.t / 2] })
    }
  }
  const through = (e: Vec3, p: Vec3) => {
    const d = sub(p, e)
    const end = 1 - 0.02 / Math.hypot(...d)
    return blocks.some((b) => {
      const o = sub(e, b.c)
      if (Math.abs(o[0]) < b.h[0] && Math.abs(o[1]) < b.h[1] && Math.abs(o[2]) < b.h[2]) return false
      let t0 = 0
      let t1 = end
      for (let k = 0; k < 3; k++) {
        if (Math.abs(d[k]) < 1e-12) {
          if (Math.abs(o[k]) >= b.h[k]) return false
          continue
        }
        const ta = (-b.h[k] - o[k]) / d[k]
        const tb = (b.h[k] - o[k]) / d[k]
        t0 = Math.max(t0, Math.min(ta, tb))
        t1 = Math.min(t1, Math.max(ta, tb))
      }
      return t0 < t1
    })
  }
  let n = 99
  const r = () => {
    n = (Math.imul(n, 1103515245) + 12345) >>> 0
    return n / 2 ** 32
  }
  const span = (lo: number, k: number) => lo + r() * k * g.t
  let hidden = 0
  let off = 0
  for (let i = 0; i < 1500; i++) {
    const pick = (lift: number): Vec3 => {
      const x = span(g.x0, g.nx)
      const z = span(g.z0, g.nz)
      const top = blockTop(g, Math.floor((x - g.x0) / g.t), Math.floor((z - g.z0) / g.t))
      return [x, (Number.isNaN(top) ? 0 : top) + lift, z]
    }
    const e = pick(i % 10 === 0 ? -0.5 - r() : 0.3 + r() * 12)
    const p = pick(-3 + r() * 14)
    const want = through(e, p)
    if (want) hidden++
    if (groundHides(g, e, p) !== want) off++
  }
  expect(hidden).toBeGreaterThan(200)
  expect(off).toBe(0)
})
