import { expect, it } from 'vitest'
import { dot, Sink, sub, unit } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create, eyeOf, step } from '../ride'
import { park } from '../ride/park'
import { framesOf } from './bones'
import { camera, example, world } from './demo'
import { hero } from './index'
import { deep } from './through'

// An art director had looked at forty pictures nobody had chosen: fingers came through his helmet, his helmet through his ear, and at the end of a fall he showed us his back (2026-12-31).

it('no hand is in his helmet, and no ear, whatever he does and to whichever side he leans', () => {
  for (const pose of ['Wobble', 'Lean', 'crane', 'snack', 'tail', 'toss', 'polish', 'knock', 'yawn', 'flee', 'hang', 'cheer', 'Crouch']) for (const lean of [-0.35, 0.35]) for (let t = 0.12; t < 3; t += 0.4) {
    const found = deep(new Sink(), example(pose, t, lean, 0), world, camera(-0.93, 0.2)), when = `${pose}, leaning ${lean}, after ${t.toFixed(2)} s`
    if (!found) continue
    expect(found['hand in helmet'], when).toBeLessThan(0.05)
    expect(found['ear in helmet'], when).toBeLessThan(0.01)
  }
})

it('a fall ends on his face: he sits turned to whoever looks, to whichever side he fell and wherever his wheel lies', () => {
  const field = buildNow({ ...park, id: 'field', half: 200, sea: null, land: () => 0, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], build: undefined, start: { at: [0, 0, 0], yaw: 0 } })
  for (const lean of [1, -1]) for (const long of [90, 200]) {
    const s = create(field, { seed: 1, ride: 'wheel', at: field.map.start }), sink = new Sink()
    s.saves = 99
    for (let i = 0; i < long; i++) step(field, s, { drive: 1 })
    for (let i = 0; i < 400 && !s.fall; i++) step(field, s, { drive: 1, lean })
    expect(s.fall, 'he falls').toBeTruthy()
    let sees = 0
    while (s.fall && s.tick < s.fall.up) {
      step(field, s, {})
      const e = eyeOf(field, s)
      sink.clear()
      hero(sink, s, field, lens(e, 1600, 900))
      const head = framesOf(sink)![0]!
      if (s.fall && s.tick > s.fall.still + 30 && s.tick < s.fall.up - 8 && dot(unit(head.x), unit(sub(e.at, head.o))) > 0.8) sees++
    }
    // Half a second of it, after the helmet has gone up again.
    expect(sees, `fell to ${lean} after ${long} ticks`).toBeGreaterThan(24)
  }
})
