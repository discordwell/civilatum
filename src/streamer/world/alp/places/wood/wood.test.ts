import { expect, it } from 'vitest'
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import { eyeOf } from '../../../ride/eye'
import { heightAt } from '../../../solid'
import type { V3 } from '../../../types'
import { FLOATS, Sink } from '../../../../deadwatch/ending/mesh'
import { CORNER, Plant } from '../../flora/leafage'
import { footOf, girth, leanAt, trunk } from './bark'
import { lies } from './floor'
import { FOREST } from '../alp/forest'
import { inLog, LOG, LOGWAY, TRUNKS } from './plan'
import { KINDS } from './sprigs'
import { WOODEN_PART } from './strips'

/** From where, which way, and the key to the side, another one every 50 ticks. The first ten of four thousand who had got right into a trunk, the others of 262 who had stood in the foot of one. */
const CAME: readonly (readonly [x: number, z: number, yaw: number, ...lean: number[]])[] = [
  [-199.75, -261.25, -2.36, 1], [-199.12, -256.57, 0.39, 1], [-201.03, -261.19, 0.05, 0], [-200.2, -264.5, -0.17, -1], [-280, -231.4, 1.57, 0], [-256, -294.5, 1.57, 0], [-256.93, -293.69, 1.51, 0], [-260.24, -294.28, -2.42, 1],
  [-208.56, -334.09, -0.95, 0], [-236.84, -210.17, -1.79, 1],
  [-215.7, -324.99, -0.05, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], [-184.88, -309.59, 2.52, 0, -1, 1, 0, 1, -1, 1, 0, 0, -1], [-293.52, -196.2, 1.06, 0, 0, 0, 0, 0, -1, 0, 0, 0, 1], [-159.47, -184.22, 2.54, 0, 0, 0, 0, 0, -1, 0, 1, 1, 0],
  [-159.85, -316.15, 1.86, 0, 0, 0, 0, 0, -1, 0, 0, -1, -1], [-290.39, -296.13, 1.47, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0], [-299.24, -201.25, -0.09, -1, 1, 0, 0, 0, 0, 0, 0, -1, 0], [-278.52, -161.38, 2.34, 0, 0, 0, 0, 0, 1, -1, 1, 0, 0],
]
// A stranger had ridden into a spruce and stood in it, bark all round him (2027-01-01): in the corner between two roots the trunk, solid as it is drawn, let him in. And when what one bumps into was round, its foot was so flat that he rolled up it, into the roots, with nothing to be seen of him but his nose.
it('lets nobody into the bark of a trunk as it is drawn', () => {
  const w = buildNow(MAPS.alp!), foot = TRUNKS.map((t) => footOf(t, (x, z) => heightAt(w.land, x, z))), inside: string[] = []
  const deep = ([x, y, z]: V3): number => Math.max(...TRUNKS.map((t, i) => {
    const h = y + 0.6 - foot[i]!, [lx, , lz] = leanAt(t, h), [dx, dz] = [x - t.x - lx, z - t.z - lz]
    return girth(t, Math.atan2(dz, dx), h) - Math.hypot(dx, dz)
  }))
  for (const [x, z, yaw, ...lean] of CAME) {
    const s = create(w, { ride: 'wheel', at: { at: [x, w.solid.under(x, 130, z)!.y, z], yaw }, seed: 1 })
    s.saves = 99
    for (let i = 0; i < 540; i++) {
      step(w, s, { drive: 1, lean: lean[Math.floor(i / 50) % lean.length]! })
      if (s.fall || s.held || deep(s.ride.at) < 1) continue
      inside.push(`${deep(s.ride.at).toFixed(1)} m deep after ${i} ticks, from ${x} ${z}`)
      break
    }
  }
  expect(inside).toEqual([])
}, 120_000)

// Every trunk had its outer side inside: the sun lit the side away from it, and the moss of the north grew in the south (2027-01-01).
it('has the outer side of a trunk outside', () => {
  for (const t of TRUNKS) {
    const s = new Sink()
    trunk(s, t, 0)
    let inward = 0
    for (let i = 0; i < s.n; i += FLOATS) {
      const [x, y, z, nx, , nz] = s.data.subarray(i, i + 6), [lx, , lz] = leanAt(t, y!)
      // At its foot it runs out into its roots, and there a corner looks along the trunk.
      if (y! > 10 && (x! - t.x - lx) * nx! + (z! - t.z - lz) * nz! <= 0) inward++
    }
    expect(inward).toBe(0)
  }
})

// Every twig in the wood had its outer side inside, and was lit from below: what lay there was a black zigzag in the middle of the sun (2027-01-01).
it('has the outer side of a twig outside', () => {
  const p = new Plant()
  KINDS.young.draw(p, 0)
  let [out, inside] = [0, 0]
  for (let i = 0; i < p.data.length; i += CORNER) {
    const [x, y, z, , nx, , nz, part] = p.data.slice(i, i + 8) as [number, number, number, number, number, number, number, number]
    // The foot of its stem: that stands upright over where the plant does. (Its lowest branches hang down beside it.)
    if (part === WOODEN_PART.bark && y < 0 && Math.hypot(x, z) < 0.5) x * nx + z * nz > 0 ? out++ : inside++
  }
  expect(out).toBeGreaterThan(10)
  expect(inside).toBe(0)
})

// From below a crown had been a funnel on a pole: its lowest boughs were the shorter the lower they grew (two art directors, 2027-01-01).
it('has crowns that are broadest where they begin', () => {
  const w = buildNow(MAPS.alp!), work = w.map.places.find((p) => p.grove)!.grove!(w)
  let made = work.next()
  while (!made.done) made = work.next()
  const boughs = made.value.standing.bough!, trees = [...TRUNKS, ...FOREST].map((t) => ({ t, all: [] as [y: number, long: number][] }))
  for (let i = 0; i < boughs.length; i += 8) {
    const [x, y, z, long] = boughs.subarray(i, i + 4) as unknown as [number, number, number, number], far = ({ t }: (typeof trees)[number]): number => Math.hypot(t.x - x, t.z - z)
    trees.reduce((a, b) => (far(b) < far(a) ? b : a)).all.push([y, long])
  }
  for (const { t, all } of trees) {
    const low = Math.min(...all.map(([y]) => y)), high = Math.max(...all.map(([y]) => y)), tenth = Array.from({ length: 10 }, () => [] as number[])
    for (const [y, long] of all) tenth[Math.min(9, Math.floor(((y - low) / (high - low)) * 10))]!.push(long)
    const broad = tenth.filter((longs) => longs.length).map((longs) => longs.reduce((a, b) => a + b, 0) / longs.length)
    expect(broad[0], `the spruce at ${t.x}, ${t.z}`).toBeGreaterThan(0.93 * Math.max(...broad))
  }
})

// At both its mouths there was a step of two thirds of a metre: whoever held W stood before a dark pipe with his back to us, and nobody knew that one can ride through it (two art directors, 2027-01-02).
it('lets him through the hollow trunk from both its ends with W alone, and in there one sees his face before the light', () => {
  const w = buildNow(MAPS.alp!)
  for (const way of [1, -1]) {
    const end = way > 0 ? LOG.from : LOG.to, x = end[0] - LOGWAY.dx * way * 9, z = end[1] - LOGWAY.dz * way * 9
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, w.solid.under(x, 90, z)!.y, z], yaw: Math.atan2(-LOGWAY.dz * way, LOGWAY.dx * way) } })
    let [before, inside, t] = [0, 0, 0]
    const gone = (): number => { const [ahead] = inLog(s.ride.at[0], s.ride.at[2]); return way > 0 ? ahead : LOGWAY.l - ahead }
    for (; t < 600 && gone() < LOGWAY.l + 3; t++) {
      step(w, s, { drive: 1 })
      const e = eyeOf(w, s), on = gone()
      if (on < 3 || on > LOGWAY.l - 4) continue
      inside++
      if ((Math.cos(s.ride.yaw) * (e.at[0] - s.ride.at[0]) - Math.sin(s.ride.yaw) * (e.at[2] - s.ride.at[2])) > 4) before++
    }
    expect(t, `way ${way}`).toBeLessThan(600)
    expect(before / inside).toBeGreaterThan(0.95)
  }
}, 30000)

// Before the mouth of the fallen trunk the needles had ended in a dead straight line across the way, a hand deep (somebody who had never seen it, 2027-01-02).
it('has a carpet of needles that runs out before the hollow trunk and is not cut off there', () => {
  for (const aside of [-2, -1, 0, 1, 2]) for (const [from, way] of [[LOG.from, -1], [LOG.to, 1]] as const) {
    const on = (out: number): number => lies(from[0] + LOGWAY.dx * way * out + LOGWAY.dz * aside, from[1] + LOGWAY.dz * way * out - LOGWAY.dx * aside, 0, 0)
    for (let out = -2; out < 6; out += 0.1) expect(Math.abs(on(out + 0.1) - on(out)), `${out.toFixed(1)} m out, ${aside} aside`).toBeLessThan(0.05)
    expect(on(5)).toBeGreaterThan(0.03)
    expect(on(-2)).toBeLessThan(0)
  }
})
