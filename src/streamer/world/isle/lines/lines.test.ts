import { describe, expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { atIn, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { houseFrame } from '../../places/exit/home'
import { board as billboard, ridge, SPRING, top } from '../../places/exit/line'
import { STORM } from '../../places/exit/sleeper'
import { HILL } from '../../places/trail/ground'
import { ROW } from '../../places/trail/line'
import { JETTY, RAFT } from '../../places/trail/logs'
import { LIFT } from '../../places/trail/watertower'
import { board, create, eyeOf, step } from '../../ride'
import type { Input, State } from '../../types'
import { GOALS } from './goals'
import { hand } from './hands'
import { lineOf } from './index'
import { MOST, note, pack, unpack, WIDTH } from './track'

const into = (f: Frame, p: V3): V3 => { const d = p.map((v, k) => v - f.o[k]!); return [f.x, f.y, f.z].map((a) => d.reduce((sum, v, k) => sum + v * a[k]!, 0)) as unknown as V3 }

describe('his best run', () => {
  /** 90 seconds of somebody who wanders, hops and falls. */
  const run = (): number[] => {
    const now: number[] = []
    let [x, y, z, a] = [-203.4, 12, -132, 0.4]
    for (let i = 0; i < 450; i++) {
      a += Math.sin(i * 0.21) * 0.35
      x += Math.cos(a) * 1.3
      z -= Math.sin(a) * 1.3
      y = 12 + Math.max(0, Math.sin(i * 0.3)) * 2 - (i > 300 ? 11.6 : 0)
      note(now, [x, y, z], Math.sin(i * 0.7) * 0.5, i % 90 > 80)
    }
    return now
  }
  it('comes back from the end of an address as it was, and fits into one', () => {
    const now = run(), text = pack(now)
    expect(unpack(text)).toEqual(now)
    expect(text).toMatch(/^[\w-]+$/)
    expect(text.length).toBeLessThan(1500)
  })
  it('is nothing when somebody has written something else there', () => {
    for (const text of ['', 'A', 'hello world', '<script>', 'zzzzzzzz']) expect(unpack(text)?.length ?? 0).toBeLessThanOrEqual(MOST * WIDTH)
  })
})

// Roads, wagons, oxen and the ride belong to others, and a line hangs on all of them: somebody good still gets to its end.
describe('the lines', () => {
  const w = buildNow(MAPS.island!)
  it.each(['exit', 'trail'])('%s can be ridden from the first piece to the last', (id) => {
    const plan = GOALS[id]!
    const s: State = create(w, { seed: 3, ride: 'wheel', at: plan.start })
    const me = hand('good', 3, (st) => plan.goal(st, w))
    for (let i = 0; i < 60 * 400 && !lineOf(s, id)?.won; i++) step(w, s, me(s))
    const l = lineOf(s, id)!
    expect(l.won).toBeGreaterThan(0)
    expect(unpack(l.best)?.length).toBeGreaterThan(5 * 30 * WIDTH)
  }, 60000)

  /** He stands there, and has so many bars of it. */
  const at = (id: string, got: number, o: V3, yaw: number, v = 0): State => {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: o, yaw } })
    for (let i = 0; i < 20; i++) step(w, s)
    Object.assign(s.ride, { at: o, yaw, v, side: 0 })
    Object.assign(lineOf(s, id)!, { got, on: got - 1, came: s.tick, since: s.tick, off: 0 })
    return s
  }
  const lets = (s: State, seconds: number, key: Input = {}): void => { for (let i = 0; i < seconds * 60; i++) step(w, s, key) }

  // Every second one had rolled round the roll and off the roof before the family was there, and off the end of the platform before a wagon was under it; and whoever stood there for more than four seconds
  // was lifted out as if he were stuck (2026-12-30).
  it.each([['exit', atIn(billboard, [3, 0.1, 0]), Math.atan2(-billboard.x[2], billboard.x[0])], ['trail', [HILL.x, 13, HILL.z + 7], -Math.PI / 2]] as const)('with W alone he waits for whoever takes him on: %s', (id, [x, y, z], yaw) => {
    const got = [1, 2, 3, 4].map((k) => {
      const s = create(w, { seed: k, ride: 'wheel', at: GOALS[id]!.start })
      for (let i = 0; i < k * 430; i++) step(w, s)
      Object.assign(s.ride, { at: [x, w.solid.under(x, y + 2, z)!.y + 0.05, z], yaw, v: 4, side: 0 })
      for (let i = 0; i < 60 * 40; i++) {
        step(w, s, { drive: 1 })
        const l = lineOf(s, id)!
        if (l.off || s.fall) return s.fall?.kind ?? 'down'
        if (l.got > (id === 'exit' ? 2 : 1)) break
      }
      return lineOf(s, id)!.got > 1
    })
    expect(got).toEqual([true, true, true, true])
  }, 60000)

  // With W held he had crept off the deck in his own triumph, behind the board with his time (2026-12-31).
  it('whoever has done it stays on his mark, W held or not', () => {
    for (const drive of [0, 1]) {
      const s = at('exit', 7, atIn(ridge, [0, 0.05, 3]), Math.atan2(-ridge.z[2], ridge.z[0]), 2), l = lineOf(s, 'exit')!
      for (let i = 0; i < 400 && !l.won; i++) step(w, s, { drive: Math.abs(s.ride.v) < 3 ? 1 : 0 })
      // As long as he holds it: whoever is not moving for five seconds had been lifted out as if he were stuck.
      lets(s, drive ? 9 : 3.5, { drive })
      const [x, , z] = into(top, s.ride.at)
      expect([l.won > 0, Math.hypot(x + 1, z - 0.35) < 0.5], `W ${drive}: ${x.toFixed(2)}, ${z.toFixed(2)}`).toEqual([true, true])
    }
  }, 30000)
  // The eye had been in the cheek of the storm behind whoever came to the trampoline along its face, and for a quarter of a second after it had thrown him (2026-12-31).
  it('the eye keeps out of the face of the storm', () => {
    let there = 0
    for (const far of [15, 18, 21, 24]) for (const round of [2.49, 2.618]) {
      const [x, y, z] = SPRING.at, o: V3 = [x + Math.cos(round) * far, y + 0.4, z - Math.sin(round) * far]
      const s = create(w, { seed: 1, ride: 'wheel', at: { at: o, yaw: round + Math.PI } }), sp = () => s.cast['exit.spring'] as { hit: number } | undefined
      s.saves = 99
      for (let i = 0; i < 700 && !(sp()?.hit && s.tick - sp()!.hit > 60); i++) {
        const off = Math.atan2(s.ride.at[2] - z, x - s.ride.at[0]) - s.ride.yaw, a = Math.atan2(Math.sin(off), Math.cos(off))
        step(w, s, sp()?.hit ? {} : { drive: 1, lean: Math.abs(a) > 0.12 ? -Math.sign(a) : 0 })
        const eye = eyeOf(w, s, 1.78, false, (own) => own).at
        if (!sp()?.hit) continue
        for (const [cx, cy, cz, rx, ry, rz] of [[10.6, 5.1, 9.4, 6.2, 5.4, 5.3], [13, 7.9, 3, 4.5, 3.1, 4]] as const) {
          const [ex, ey, ez] = into(turned(STORM.at, STORM.yaw), eye)
          expect(Math.hypot((ex - cx) / rx, (ey - cy) / ry, (ez - cz) / rz), `from ${far} m, tick ${s.tick}: the eye in its face`).toBeGreaterThan(1)
        }
      }
      there += Number(!!sp()?.hit)
    }
    // Not everybody gets there: the storm lies in the way, and somebody waves at him from beside it.
    expect(there).toBeGreaterThan(3)
  }, 30000)
  // Sixteen of forty had come down three metres before the raft, or had bumped their heads on the ox (2026-12-31).
  it('the ox throws whoever sits on him onto the raft, wherever on him he sits', () => {
    for (const [x, z, drive] of [[-1.1, -0.9, 0], [1.1, 0.8, -1], [0.9, 0.2, 1], [-0.8, 0.9, 1], [0, 0, 0]] as const) {
      const s = at('trail', 6, [ROW.x + x, 10, ROW.z + z], 0.4), gets = () => (s.cast['trail.herd'] as { gets: { way: { hit: number } } }).gets.way.hit
      for (let i = 0; i < 420 && (!gets() || s.tick < gets() + 30 || s.ride.air); i++) step(w, s, { drive: gets() ? drive : 0 })
      expect([!!gets(), s.fall, Math.hypot(s.ride.at[0] - RAFT.at[0], s.ride.at[2] - RAFT.at[2]) < 1.6], `from ${x}, ${z}: ${s.ride.at.map((v) => v.toFixed(1))}`).toEqual([true, null, true])
    }
  }, 30000)
  // Whoever had fallen in beside the raft swam along between the legs of the jetty, his cheese in its planks (2026-12-31).
  it('nobody swims through the jetty', () => {
    const [x, , z] = JETTY[1]
    for (const [dx, dz, yaw] of [[-0.6, -0.6, -Math.PI / 2], [0.4, -0.5, -1.2], [-3.4, 3, 0], [3.4, 4, Math.PI]] as const) {
      const s = create(w, { seed: 2, ride: 'wheel', at: { at: [x + dx, 0, z + dz], yaw } })
      for (let i = 0; i < 20; i++) step(w, s)
      Object.assign(s.ride, { at: [x + dx, -0.6, z + dz], yaw, v: 0, vy: 0, wet: 1 })
      for (let i = 0; i < 300; i++) {
        step(w, s, { drive: 1 })
        const [px, py, pz] = s.ride.at, deck = JETTY[1][1] + ((JETTY[0][1] - JETTY[1][1]) * (pz - z)) / (JETTY[0][2] - z)
        expect(!s.fall && Math.abs(px - x) < 1.1 && pz > z + 0.6 && pz < z + 9 && py < deck - 0.4 && py + 2 > deck, `tick ${i}: ${px.toFixed(1)}, ${py.toFixed(1)}, ${pz.toFixed(1)}`).toBe(false)
      }
    }
  }, 30000)
  // The old telephone wires begin on the same roof: the tune had died on them after eight seconds, high up in the air (2026-12-30).
  it('only the ground pulls the plug, and not another wire', () => {
    const s = at('exit', 2, [-178, 19.1, -159], 2.5)
    board(w, s, 'exit.wire-1', 1)
    lets(s, 15)
    expect([s.rail?.id, lineOf(s, 'exit')!.off]).toEqual(['exit.wire-1', 0])
    s.rail = null
    Object.assign(s.ride, { at: [-190, 12.1, -140], v: 0 })
    lets(s, 1)
    expect(lineOf(s, 'exit')!.off).toBeGreaterThan(0)
  })
  // It had thrown off whoever came slower than 3.2 m/s, again and again, and nobody got up there any more (2026-12-30).
  it('the lift at the water tower takes up whoever comes slowly', () => {
    const [x, y, z] = LIFT.points[0]!, s = at('trail', 8, [x - 0.9, y + 0.05, z], 0, 1)
    lets(s, 7)
    expect(s.ride.at[1]).toBeGreaterThan(10)
  })
  // Whoever had slipped off the ridge and pushed on under the deck was in the attic, for good (2026-12-30).
  it('whoever comes off the ridge comes down or gets up again, wherever he pushes on', () => {
    const up = Math.atan2(houseFrame.x[2], -houseFrame.x[0]), ends = [-1, 1.2, 2.6, 3.8, 5, 6.2].flatMap((z) => [-0.6, 0.3].map((aside) => {
      const s = at('exit', 7, atIn(houseFrame, [2.6, 7.6, z]), up + aside, 2)
      lets(s, 5, { drive: 1 })
      lets(s, 7)
      // On the wire again is up again.
      return s.rail ? 21 : s.ride.at[1]
    }))
    // The lawn is at 12, the deck at 20.7.
    expect(ends.filter((y) => y > 14 && y < 20.5)).toEqual([])
  }, 30000)
})
