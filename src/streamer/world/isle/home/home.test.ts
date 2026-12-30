import { describe, expect, it } from 'vitest'
import { Sink } from '../../../deadwatch/ending/mesh'
import { bigCheese } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { shotOf, viewOf } from '../../draw/eye'
import { live } from '../../land/stage'
import { create, eyeOf, step, throwOff } from '../../ride'
import type { Input, State, V3 } from '../../types'
import { liftsOf, type LiftMe } from '../lift'
import { joyOf } from './guests'
import { homeOf, outNow } from './out'
import { SEATS } from './seats'
import type { Points } from './signpost'
import { TABLE } from './who'

const w = buildNow(bigCheese.map)
const everybody = liftsOf(w).map((l) => l.id)
const table = w.spots['ring.table']!
/** As the next playtest begins: whom he had brought home in the last one is home. */
function begun(night: boolean, at = table, brought = everybody): State {
  const s = create(w, { seed: 4, ride: 'wheel', at })
  s.game = bigCheese.begin(s, w, 0, { beta: false, brought, day: { now: night ? 0.84 : 0.3, been: ['trail', 'rally'] } })
  ;(s.game as Rules).open = null
  return s
}
function go(s: State, ticks: number, keys: Input = {}): void {
  for (let i = 0; i < ticks; i++) {
    const g = s.game as Rules, input = bigCheese.input!(g, s, w, keys)
    step(w, s, input)
    bigCheese.step(g, s, w, input)
  }
}
const picture = (s: State): number => {
  const sink = new Sink(), eye = eyeOf(w, s, 16 / 9)
  live(sink, w, s, shotOf(eye, viewOf(eye, 16 / 9), 1054, 593))
  return sink.n
}

describe('whoever is home', () => {
  it('is at the long table at night and where he lives by day, and never in two places', () => {
    const night = begun(true), day = begun(false)
    expect(picture(night)).toBeGreaterThan(0)
    go(night, 120)
    go(day, 120)
    expect([...homeOf(night)!.there].sort()).toEqual(['cake', 'ducks', 'dummy', 'flamingo', 'grandma', 'green', 'one', 'ox', 'pigeon'])
    expect(homeOf(day)!.there).toEqual(['cake'])
    for (const id of everybody.filter((i) => i !== 'cake' && !/^ox/.test(i))) {
      expect(outNow(night, id), id).toBe(true)
      expect(outNow(day, id), id).toBe(false)
    }
    // One of the oxen comes; the others lie in their heap.
    expect(everybody.filter((id) => /^ox/.test(id) && outNow(night, id))).toHaveLength(1)
  }, 30000)

  it('comes to the table by day too when somebody new has been brought home', () => {
    const s = begun(false, table, ['grandma', 'pigeon', 'green'])
    go(s, 120)
    expect(homeOf(s)!.there).toEqual([])
    Object.assign(s.cast.dummy as LiftMe, { does: 'there', got: s.tick, since: s.tick })
    go(s, 60)
    expect(homeOf(s)!.there).toContain('grandma')
    go(s, 5 * 3600)
    // As long as he is there nobody leaves.
    expect(homeOf(s)!.there).toContain('grandma')
    go(s, 60, { drive: 1 })
    s.ride.at = [0, 4, 268]
    go(s, 30)
    expect(homeOf(s)!.there).toEqual([])
  }, 60000)

  it('has her audience when he comes back, however he got away: out of the sky too', () => {
    const s = begun(false, w.spots['coast.grandma']!, [])
    go(s, 5)
    Object.assign(s.cast.grandma as LiftMe, { does: 'there', got: s.tick, since: s.tick })
    go(s, 200)
    expect((s.cast['coast.hill'] as { full: boolean }).full).toBe(false)
    s.ride.at = [0, 4, 268]
    go(s, 200)
    s.ride.at = w.spots['coast.grandma']!.at
    go(s, 5)
    expect((s.cast['coast.hill'] as { full: boolean }).full).toBe(true)
  }, 30000)

  it('stays there: the seven oxen lie in their row hours later', () => {
    const s = begun(false, { at: [0, 4, 268], yaw: 0 })
    go(s, 60)
    s.tick += 3 * 3600 * 60
    go(s, 600)
    for (let i = 0; i < 7; i++) expect((s.cast[`ox${i}`] as LiftMe).does).toBe('there')
  }, 30000)
})

// Each playtest the cones had their feast again, and the wagon went out to sea, when he first came by (2026-12-30).
it('nobody makes a feast of what was brought home in an earlier playtest, however late he comes by', () => {
  const s = begun(false, { at: [0, 4, 268], yaw: 0 })
  go(s, 900, { lean: 0.001 })
  const heard: string[] = []
  for (const at of [table.at, w.spots['trail.gate']!.at]) {
    s.ride.at = [at[0], at[1], at[2] + 6]
    for (let i = 0; i < 60; i++) { go(s, 1, { lean: 0.001 }); heard.push(...s.moments.filter((m) => m.tick === s.tick).map((m) => m.kind)) }
  }
  expect(heard).not.toContain('party')
  expect(heard).not.toContain('free')
  expect((s.cast.party as { fed: number }).fed).toBeLessThan(0)
  expect((s.cast['trail.tower'] as { free: number }).free).toBeLessThan(0)
}, 30000)

describe('he', () => {
  // Thrown off by somebody else he had fallen between two ticks, and nobody at the table laughed (2026-12-30).
  it('is laughed at when he falls off near the table, whoever threw him, and not from far away', () => {
    for (const [z, laughed] of [[12, true], [70, false]] as const) {
      const s = begun(true, { at: [TABLE.x, table.at[1] + 0.2, TABLE.z + z], yaw: 0 })
      go(s, 200, { lean: 0.001 })
      throwOff(w, s, [3, 5, 1])
      expect(s.fall).not.toBeNull()
      go(s, 40)
      expect(joyOf(homeOf(s)!, s.tick) > 0.5, `${z} m`).toBe(laughed)
    }
  }, 30000)

  // A stranger parked there at dusk, and the ox was round him: a minute of W, S, A and D did not get him out (2026-12-30).
  it('is never sat down on: whoever stands where the ox or the green thing sits has the place until he has gone', () => {
    for (const g of ['ox', 'green'] as const) {
      const at: V3 = [TABLE.x + SEATS[g].x, table.at[1] + 0.3, TABLE.z + SEATS[g].z], s = begun(false, { at, yaw: 1 })
      go(s, 30)
      // He has got away from the arrow: from then on it is night (story/hour.ts).
      Object.assign(s.cast.cursor as object, { won: 1 })
      ;(s.game as Rules).day!.now = 0.84
      go(s, 300, { lean: 0.001 })
      expect(homeOf(s)!.there).toContain('grandma')
      expect(homeOf(s)!.there, g).not.toContain(g)
      s.ride.at = [TABLE.x, table.at[1] + 0.2, TABLE.z + 9]
      go(s, 30, { lean: 0.001 })
      expect(homeOf(s)!.there, g).toContain(g)
    }
  }, 30000)

  // The cheese stood in the air over the grass (2026-12-30).
  it('does not roll over the back of an ox who is at the table', () => {
    const s = begun(true)
    go(s, 60, { lean: 0.001 })
    s.ride.at = [-240, 9.4, 112]
    go(s, 60)
    expect(everybody.filter((id) => /^ox/.test(id) && outNow(s, id))).toHaveLength(1)
    for (const a of w.actors.filter((q) => /^ox\d/.test(q.id))) {
      const me = s.cast[a.id] as LiftMe, solid = (a.body!(me) as readonly { half: V3 }[]).some((b) => b.half[0] > 0.1)
      expect(solid, a.id).toBe(!outNow(s, a.id))
    }
  }, 30000)

  // W pressed while he got down did nothing for more than a second, and a short tap was lost (2026-12-30).
  it('is on his way back at once when a key is pressed while he gets down', () => {
    const s = begun(true)
    go(s, 60, { lean: 0.001 })
    for (let i = 0; i < 300 && !homeOf(s)!.sits; i++) go(s, 1)
    go(s, 10)
    go(s, 1, { drive: 1 })
    go(s, 12)
    expect([homeOf(s)!.sits, s.held ?? null]).toEqual([null, null])
  }, 30000)

  it('sits down at the table when nothing is pressed there, and is on his cheese where he was with the first key', () => {
    const s = begun(true)
    go(s, 60, { lean: 0.001 })
    const was = [...s.ride.at] as V3
    go(s, 400)
    expect(homeOf(s)!.sits).not.toBeNull()
    expect(s.foot).toBeTruthy()
    go(s, 3000)
    expect(s.held).toBe('home.table')
    go(s, 60, { drive: 1 })
    expect(homeOf(s)!.sits).toBeNull()
    expect([s.held ?? null, s.foot ?? null, s.fall]).toEqual([null, null, null])
    expect(Math.hypot(s.ride.at[0] - was[0], s.ride.at[2] - was[2])).toBeLessThan(4)
    go(s, 120, { drive: 1 })
    expect(Math.hypot(s.ride.at[0] - was[0], s.ride.at[2] - was[2])).toBeGreaterThan(1)
  }, 30000)
})

it('the dummy is right at every crossing: each board says what lies that way, and how far', () => {
  const names = { 'CAR GAME (1)': 'plate', trail_west_OLD: 'trail', 'last exit DO NOT DELETE': 'exit', 'flamingos (made by ai)': 'coast', 'fliplot final FINAL 2': 'flips', 'cone rally': 'rally' } as const
  const ring = w.ways.ring!.points
  for (const place of ['plate', 'trail', 'exit', 'coast', 'flips', 'rally'] as const) {
    // From a ninth of the way round before it, going towards it; to the plate from the other side, for on this one stands his carton, and there he is seen.
    const on = place === 'plate' ? -1 : 1
    const gate = w.spots[`ring.gate-${place}`]!.at, i = ring.reduce((b, p, k) => (Math.hypot(p[0] - gate[0], p[2] - gate[2]) < Math.hypot(ring[b]![0] - gate[0], ring[b]![2] - gate[2]) ? k : b), 0)
    const k = (i - on * Math.round(ring.length / 9) + ring.length) % ring.length, [a, b] = [ring[k]!, ring[(k + on + ring.length) % ring.length]!]
    const s = begun(false, { at: [a[0], a[1] + 0.2, a[2]], yaw: Math.atan2(a[2] - b[2], b[0] - a[0]) }, ['dummy'])
    go(s, 90)
    const me = s.cast.dummy as LiftMe, own = me.own as Points
    expect(Math.hypot(me.at[0] - gate[0], me.at[2] - gate[2]), place).toBeLessThan(45)
    for (const [side, text] of [[1, own.right], [-1, own.left]] as const) {
      const [name, far] = text.split('|') as [keyof typeof names, string], to = w.spots[`ring.gate-${names[name]}`]!.at
      // The way his arm goes, and the way to that place.
      const arm = [Math.sin(me.yaw) * side, Math.cos(me.yaw) * side] as const, way = [to[0] - me.at[0], to[2] - me.at[2]] as const
      expect(arm[0] * way[0] + arm[1] * way[1], `${place}: ${name}`).toBeGreaterThan(0)
      expect(parseInt(far), `${place}: ${name}`).toBeGreaterThan(Math.hypot(...way) * 0.75)
      expect(parseInt(far), `${place}: ${name}`).toBeLessThan(Math.hypot(...way) * 1.35)
    }
  }
}, 60000)
