import { expect, test } from 'vitest'
import { add, FLOATS, Sink, type V3 } from '../../deadwatch/ending/mesh'
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { along } from '../places/ring/road'
import { create, step } from '../ride'
import { STUFF } from '../types'
import { liftsOf, meOf } from './lift'
import { seatsOf } from './pile'
import { crownOf } from './tower'
import { wishLarge } from './wish'

const w = buildNow(bigCheese.map)

// "The wish hides his face for a full second of the two in which the passenger gets on: the best joke of the place is behind a white plate" (an art director, 2026-12-31). And on a tower of hats the paper was cut off by the
// edge of the picture (a stranger, the same day).
test('what a passenger wants is all in the picture, and before nobody\'s face: from every side, on a phone, on a tower of hats', () => {
  let seen = 0
  for (const id of ['duckling-trail', 'grandma', 'cake']) for (const hats of [[], ['duck', 'cowboy', 'teapot', 'pancakes', 'viking']]) {
    const { x, z, yaw } = along(330), s = create(w, { seed: 3, ride: 'wheel', at: { at: [x, w.solid.under(x, 40, z)!.y, z], yaw } })
    s.game = bigCheese.begin(s, w, 0)
    ;(s.game as Rules).open = null
    s.hats = hats
    s.sway = hats.map(() => [0, 0])
    step(w, s, {})
    const tall = liftsOf(w).find((a) => a.id === id)!.lift.tall
    for (const [wide, high] of [[1600, 900], [390, 844], [846, 390]] as const) for (let round = 0; round < 12; round++) for (const t of [0.62, 0.8, 1.2, 1.6]) {
      const since = s.tick - Math.round(t * 60)
      Object.assign(meOf(s, id)!, { does: 'rides', nth: 0, since, rode: since, falls: [], up: 0 })
      const seats = seatsOf(w, s), crown = crownOf(s), a = (round / 12) * Math.PI * 2, back = hats.length ? 9 : 6
      const shot = lens({ at: add(crown.o, [Math.cos(a) * back, -1, Math.sin(a) * back]), aim: add(crown.o, [0, hats.length ? 0.6 : -0.9, 0]), up: [0, 1, 0], wide: 0.9 }, wide, high)
      const sink = new Sink(), px = high / (2 * Math.tan(0.45))
      wishLarge(sink, w, s, shot, seats)
      const face = shot.see(add(crown.o, crown.y, -0.5))!, guest = shot.see(add(seats.get(id)!.o, seats.get(id)!.y, tall * 0.6))!
      for (let i = 0; i < sink.n; i += FLOATS) {
        // The stick may lead to whoever holds it.
        if (sink.data[i + 9] !== STUFF.flat) continue
        const p = shot.see([sink.data[i]!, sink.data[i + 1]!, sink.data[i + 2]!] as unknown as V3)!, where = `${id}, ${hats.length} hats, ${wide} x ${high}, side ${round}, ${t} s`
        seen++
        if (p.x < 0 || p.x > wide || p.y < 0 || p.y > high) expect.fail(`out of the picture: ${where}`)
        if (Math.hypot(p.x - face.x, p.y - face.y) < (0.5 * px) / face.far) expect.fail(`before his face: ${where}`)
        if (Math.hypot(p.x - guest.x, p.y - guest.y) < (Math.min(0.5, tall * 0.3) * px) / guest.far) expect.fail(`before the face of whoever wants it: ${where}`)
      }
    }
  }
  expect(seen).toBeGreaterThan(1e5)
})
