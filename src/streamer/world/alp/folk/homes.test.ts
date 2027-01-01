import { expect, it } from 'vitest'
import { game } from '../../games/alp'
import { liftsOf, meOf } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { heightAt } from '../../solid'
import type { Input, V3 } from '../../types'

const w = buildNow(game.map), flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2]), turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

// The places of the alp are built by many at once, and one day a log of three metres lay where the hedgehog's child lives: he stood on top of it, and whoever had brought him stood before it (2027-01-01).
it.each(['snail', 'frog', 'dormouse', 'hedgehog', 'marmot'])('nothing lies where the %s lives: he stands there, and one gets on from there', (id) => {
  const s = create(w, { ride: 'wheel', seed: 1, at: w.spots[`alp.${id}`]! }), rules = (s.game = game.begin(s, w, 0, undefined)) as never
  const go = (i: Input): void => { const k = game.input!(rules, s, w, i); step(w, s, k); game.step(rules, s, w, k) }
  go({})
  const { lift } = liftsOf(w).find((l) => l.id === id)!, home = w.spots[lift.to as string]!.at, me = meOf(s, id)!
  // From where nothing stands between them, fourteen metres away.
  const ground = (x: number, z: number): number => w.solid.under(x, home[1] + 20, z)?.y ?? 1e9, open = (a: number): number => Math.max(...[5, 7, 9, 11, 14].flatMap((r) => [-0.1, 0, 0.1].map((b) => Math.abs(ground(home[0] + Math.cos(a + b) * r, home[2] + Math.sin(a + b) * r) - heightAt(w.land, home[0] + Math.cos(a + b) * r, home[2] + Math.sin(a + b) * r)))))
  const side = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2).sort((a, b) => open(a) - open(b))[0]!, x = home[0] + Math.cos(side) * 14, z = home[2] + Math.sin(side) * 14
  Object.assign(s.ride, { at: [x, ground(x, z), z], yaw: Math.atan2(z - home[2], home[0] - x), v: 5 })
  Object.assign(me, { does: 'rides', nth: 0, rode: 1, at: [x, ground(x, z) + 3, z] })
  for (let t = 0; t < 900 && me.does !== 'there'; t++) go({ drive: 1, lean: Math.max(-1, Math.min(1, -2 * turn(Math.atan2(s.ride.at[2] - home[2], home[0] - s.ride.at[0]) - s.ride.yaw))) })
  expect(me.does).toBe('there')
  // (The snail lives on the best head of lettuce, and is meant to.)
  if (id !== 'snail') expect(Math.abs(me.at[1] - heightAt(w.land, me.at[0], me.at[2]))).toBeLessThan(0.6)
  const stood = s.ride.at
  for (let t = 0; t < 900 && flat(s.ride.at, stood) < 6; t++) go({ drive: 1, lean: 0.25 })
  expect(flat(s.ride.at, stood)).toBeGreaterThan(6)
})
