import { beforeAll, expect, it } from 'vitest'
import { atIn, FLOATS, Sink, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { bigCheese } from '../../games/bigCheese'
import { buildNow } from '../../land/build'
import { TOP } from '../../places/plate/ground'
import { create, step } from '../../ride'
import { frameAt, loosen } from '../../ride/loose'
import { heightAt } from '../../solid'
import { frameOf, onStuds, smalls } from '../../things/small'
import type { World } from '../../types'

let w: World
beforeAll(() => { w = buildNow(bigCheese.map) })

// Of all that lies near anybody who moves the ride had looked at the first two hundred only, and near anybody meant all of the island as soon as a duck drove at its other end: he rolled
// through every small thing in the meadows, and through whatever else came late in the list (2026-12-30).
it('whatever lies about is hit by whoever rolls over it, wherever on the island', () => {
  const through: string[] = []
  w.loose.forEach(({ kind, at }, i) => {
    if (!kind.id.startsWith('bit ') || i % 5) return
    // From one side another one may lie before it, or something else may stand there: from any will do.
    let tried = false
    for (const yaw of [0.4, 2, 3.5, 5]) {
      const x = at[0] - Math.cos(yaw) * 3, z = at[2] + Math.sin(yaw) * 3, ground = w.solid.under(x, at[1] + 2, z)
      if (!ground || Math.abs(ground.y - at[1]) > 1.2) continue
      tried = true
      const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, ground.y, z], yaw } })
      s.ride.v = 7
      for (let k = 0; k < 40; k++) {
        step(w, s, { drive: 1 })
        if (s.loose.some((l) => l.i === i)) return
      }
    }
    if (tried) through.push(`${kind.id} at ${at.map(Math.round).join(' ')}`)
  })
  expect(through).toEqual([])
})

const studOff = (x: number, z: number): number => Math.hypot(x - Math.floor(x) - 0.5, z - Math.floor(z) - 0.5) - 0.3
/** The corners of what is drawn, where they are in the world. */
function cornersOf(draw: (s: Sink) => void, f: Frame): V3[] {
  const s = new Sink()
  draw(s)
  return Array.from({ length: s.n / FLOATS }, (_, i) => atIn(f, [s.data[i * FLOATS]!, s.data[i * FLOATS + 1]!, s.data[i * FLOATS + 2]!]))
}
// The game set them down a hand above the land, for the sake of the grass, and on the toy plate wherever the list said, so that they hung over the gaps between the studs; one saw their shadows lie apart below them (2026-12-30).
it('whatever lies about touches what it lies on: the land, or a stud of the plate', () => {
  const wrong: string[] = []
  w.loose.forEach(({ kind, at, q }) => {
    if (!kind.id.startsWith('bit ')) return
    const all = cornersOf(kind.draw, frameAt(at, q)), onPlate = Math.abs(at[0]) < 64 && at[2] > 191 && at[2] < 279
    const gap = Math.min(...all.map(([x, y, z]) => y - (onPlate ? TOP : heightAt(w.land, x, z))))
    if (Math.abs(gap + 0.006) > (onPlate ? 0.02 : 0.12) || gap > 0.02) wrong.push(`${kind.id} at ${at.map(Math.round).join(' ')}: ${gap.toFixed(3)}`)
    if (onPlate && !all.some(([x, y, z]) => y < TOP + 0.03 && studOff(x, z) < 0)) wrong.push(`${kind.id} at ${at.map(Math.round).join(' ')} hangs over a gap`)
  })
  expect(wrong).toEqual([])
})
it('each of them finds studs that hold it, wherever on the plate one asks for it', () => {
  for (const [name, t] of Object.entries(smalls)) {
    const all = cornersOf(t.far!, frameOf(onStuds(t, 13.2, 255.8, 0.7, TOP))).filter(([, y]) => y < TOP + 0.03)
    expect(all.some(([x, , z]) => studOff(x, z) < 0), name).toBe(true)
  }
})
it('what has been knocked about on the plate comes to rest on a stud and not over a gap', () => {
  const s = create(w, { seed: 1, ride: 'wheel', at: w.spots.start }), some = w.loose.flatMap(({ kind }, i) => (/^bit (coin|die|key.|nut|button.*|screw|note.*)$/.test(kind.id) ? [i] : [])).slice(0, 24)
  some.forEach((i, k) => loosen(w, s, i, { at: [30 + (k % 6) * 3.21, TOP + 1.2, 236 + Math.floor(k / 6) * 3.37], v: [2 - (k % 5), 1, (k % 3) - 1], w: [k % 4, 2, 1] }))
  for (let k = 0; k < 400; k++) step(w, s, {})
  const lies = s.loose.filter((l) => some.includes(l.i) && l.at[1] < TOP + 0.6)
  expect(lies.length).toBeGreaterThan(18)
  expect(lies.filter((l) => studOff(l.at[0], l.at[2]) > 0).map((l) => `${w.loose[l.i]!.kind.id} ${l.at.map((v) => v.toFixed(2)).join(' ')}`)).toEqual([])
})
