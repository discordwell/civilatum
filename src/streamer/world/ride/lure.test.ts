import { expect, it } from 'vitest'
import { thumbed } from '../../cheese/hands'
import { bigCheese } from '../games/bigCheese'
import { buildNow } from '../land/build'
import { GATES } from '../places/ring/gates'
import { along, whereOn } from '../places/ring/road'
import type { Input, State, V3, Wheel } from '../types'
import { create, step } from '.'
import { roadAt } from './pull'

const w = buildNow(bigCheese.map)
const at = (p: V3, yaw: number): State => {
  const s = create(w, { ride: 'wheel', seed: 1, at: { at: p, yaw } })
  s.game = bigCheese.begin(s, w, 0)
  s.saves = 99
  ;(s.ride as Wheel).v = 8
  return s
}
const goes = (s: State, ticks: number, input: Input): void => { for (let i = 0; i < ticks; i++) step(w, s, input) }

// A stranger at his first ride: "I pressed left for the roller coaster and w: he followed the track all the same." It was the seventh time (2026-12-31).
it('lets whoever steers away from the road go, and keeps whoever only holds W on it', () => {
  const p = along(150), start: V3 = [p.x, w.solid.under(p.x, 60, p.z)!.y, p.z]
  const steers = at(start, p.yaw)
  goes(steers, 40, { drive: 1 })
  goes(steers, 25, { drive: 1, lean: -1 })
  goes(steers, 200, { drive: 1 })
  expect(roadAt(w, steers.ride as Wheel)).toBeNull()

  const stays = at(start, p.yaw)
  goes(stays, 265, { drive: 1 })
  expect(roadAt(w, stays.ride as Wheel)).not.toBeNull()
})

it('brings whoever points roughly at a hat and holds only W to it', () => {
  const hat = w.hats.find((h) => h.hat === 'cowboy' && h.also)!, [x, y, z] = hat.at
  const from = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k * Math.PI) / 4).find((a) => {
    const g = w.solid.under(x - Math.cos(a) * 22, y + 3, z + Math.sin(a) * 22)
    return g && Math.abs(g.y - y) < 1.5 && !w.solid.ray([x - Math.cos(a) * 22, g.y + 1.1, z + Math.sin(a) * 22], [x, y + 1.1, z])
  })!
  const o: V3 = [x - Math.cos(from) * 22, 0, z + Math.sin(from) * 22], s = at([o[0], w.solid.under(o[0], y + 3, o[2])!.y, o[2]], from + 0.35)
  // He has just been turned that way.
  goes(s, 6, { drive: 1, lean: 1 })
  goes(s, 300, { drive: 1 })
  expect(s.found).toContain('cowboy')
})

// "I never got into the skate park, the one place I wanted most": road and slope carried him past its gate, and the end of its rim stood in the way of whoever turned to it as soon as he saw it (a player,
// 2026-12-31).
it('takes whoever turns to a gate in at it, and leads whoever only holds W past it', () => {
  for (const [id, , x, z] of GATES) if (id !== 'plate') for (const way of [1, -1]) for (const sees of [null, 0.3, 0.6]) {
    const p = along(whereOn(x, z).s - way * 34, 0.8 * way), s = at([p.x, w.solid.under(p.x, 60, p.z)!.y, p.z], p.yaw + (way < 0 ? Math.PI : 0))
    // Not on his first minute any more, or the arrow has him.
    s.tick = 60 * 60 * 3
    let [keys, near] = [0, Infinity]
    for (let i = 0; i < 600; i++) {
      const r = s.ride, off = Math.atan2(r.at[2] - z, x - r.at[0]) - r.yaw, aside = Math.atan2(Math.sin(off), Math.cos(off))
      const turns = sees !== null && keys < 36 && (keys > 0 || Math.abs(aside) > sees) && Math.abs(aside) > 0.14
      if (turns) keys++
      step(w, s, { drive: 1, lean: turns ? -Math.sign(aside) : 0 })
      near = Math.min(near, Math.hypot(x - s.ride.at[0], z - s.ride.at[2]))
    }
    if (sees === null) expect(near, `${id}, ${way}, only W`).toBeGreaterThan(6)
    else expect(near, `${id}, ${way}, turns when it is ${sees} beside him`).toBeLessThan(4.5)
  }
})

// Between two fronts of the western town W alone had him roll to and fro for fifteen seconds and more: he moved, so nobody took him for stuck (the autopilot, 2026-12-31).
it('turns round by himself to where it is open when he holds nothing but W and gets nowhere', () => {
  for (const [x, z, deg, seed] of [[-185, 100, 315, 8], [-216, 108, 0, 1], [-185, 101.5, 0, 1], [-183.5, 101.5, 0, 1]] as const) {
    const s = create(w, { ride: 'wheel', seed, at: { at: [x, w.solid.under(x, 60, z)!.y, z], yaw: (deg * Math.PI) / 180 } })
    s.game = bigCheese.begin(s, w, 0)
    s.saves = 99
    s.tick = 60 * 60 * 3
    let far = 0
    for (let i = 0; i < 60 * 9 && far < 6; i++) {
      step(w, s, { drive: 1 })
      far = Math.hypot(s.ride.at[0] - x, s.ride.at[2] - z)
    }
    expect(far, `from ${x}, ${z}, facing ${deg}`).toBeGreaterThanOrEqual(6)
  }
})

/** A thumb so many pixels to the right, pushed forward as far as people do. */
const thumb = (px: number): Input => thumbed(px, -52)
/** Degrees to the right since then. */
const turned = (s: State, yaw: number): number => (-Math.atan2(Math.sin(s.ride.yaw - yaw), Math.cos(s.ride.yaw - yaw)) * 180) / Math.PI

// "Thumb slightly left the whole time, yet he turns right, back onto the road; flamingos leave the screen. The game steers me": with seven pixels to the left he had turned 34 degrees to the right in two thirds of a
// second (a stranger on a phone, 2026-12-31).
it('never turns him against a thumb that points to a side, however little, and the more of it the more he turns', () => {
  let whole = 0
  for (const at0 of [120, 260, 385, 560, 700]) for (const side of [1, -1]) {
    let last = 0
    for (const px of [3, 7, 15, 30]) {
      const p = along(at0), s = at([p.x, w.solid.under(p.x, 60, p.z)!.y, p.z], p.yaw + side * 0.2)
      s.tick = 60 * 60 * 3
      goes(s, 10, { drive: 1 })
      const yaw = s.ride.yaw
      let [most, i] = [0, 0]
      for (; i < 70; i++) {
        const was = s.ride.yaw
        goes(s, 1, thumb(px * side))
        // What he runs into may turn him.
        if (s.ride.air || s.fall || Math.abs((s.ride as Wheel).nudge) > 0.05) break
        most = Math.min(most, turned(s, was) * side)
      }
      expect(most, `at ${at0}, ${px * side} px`).toBeGreaterThan(-0.02)
      if (i < 70) break
      whole++
      expect(turned(s, yaw) * side, `at ${at0}, ${px * side} px: more than with less`).toBeGreaterThan(last)
      last = turned(s, yaw) * side
    }
  }
  expect(whole).toBeGreaterThan(25)
})

// "I steer left and land right, back on the very road I had left": whoever wanted off the road is off it, with a tap of a key too.
it('leaves him the way he was given once he has let go', () => {
  // Where the road does not bend his way, and no hat and no toy lies before him, which he may have.
  for (const at0 of [400, 540, 680, 940]) for (const [ticks, input] of [[8, { drive: 1, lean: 1 }], [60, thumb(12)]] as const) {
    const p = along(at0), s = at([p.x, w.solid.under(p.x, 60, p.z)!.y, p.z], p.yaw)
    s.tick = 60 * 60 * 3
    goes(s, 30, { drive: 1 })
    const from = s.ride.yaw
    goes(s, ticks, input)
    goes(s, 15, { drive: 1 })
    const given = turned(s, from)
    // A little is a lane; more, and no road has him again.
    goes(s, ticks < 20 ? 50 : 90, { drive: 1 })
    expect(given, `at ${at0}, ${ticks} ticks`).toBeGreaterThan(4)
    expect(Math.abs(turned(s, from) - given), `at ${at0}, ${ticks} ticks`).toBeLessThan(6)
  }
})

// "Thumb all the way right: for a whole second he does not turn right, he rolls down the hill away from it, the view even turned a little more left" (somebody who tried it out, 2026-12-31).
it('turns where the thumb points also while he pushes on and a slope rolls him back', () => {
  const slope = buildNow({ ...bigCheese.map, id: 'slope', half: 40, sea: null, land: (x) => Math.max(0, x) * 0.85, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], build: undefined, start: { at: [0, 0, 0], yaw: 0 } })
  for (const side of [1, -1]) {
    const s = create(slope, { ride: 'wheel', seed: 1, at: { at: [9, 9 * 0.85, 0], yaw: 0 } })
    s.saves = 99
    ;(s.ride as Wheel).v = -2
    let most = 0
    for (let i = 0; i < 45 && s.ride.v < 0; i++) {
      const was = s.ride.yaw
      step(slope, s, thumb(50 * side))
      most = Math.min(most, turned(s, was) * side)
    }
    expect(most, `to ${side}`).toBeGreaterThan(-0.05)
    expect(turned(s, 0) * side).toBeGreaterThan(5)
  }
})
