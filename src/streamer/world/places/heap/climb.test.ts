import { expect, test } from 'vitest'
import { island } from '../../land/island'
import { buildNow } from '../../land/build'
import { bigCheese as game, bigCheeseBeta } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { create, eyeOf, step } from '../../ride'
import { len, Sink, sub } from '../../../deadwatch/ending/mesh'
import { bot } from '../../../roll/bot'
import { cheeseOf, framesOf } from '../../hero/bones'
import { lens } from '../../land/lens'
import { himself, live } from '../../land/stage'
import { outOfTheWay } from '../../draw/way'
import type { Eye, Input, State, V3 } from '../../types'
import { buildOfTier } from '../../../builds/ladder'
import { reportBug } from '../../../builds/playtest'
import type { PlaytestInput } from '../../../builds/types'
import { createWorldTest, stepWorldTest } from '../../../builds/worldGame'
import { createGame, dispatch } from '../../../sim/core'
import { buildTo, carried } from '../../../sim/systems/build'
import { heap } from '.'
import { someone } from './awake'
import { climbFrom, climbOf, GATE, gateOf, partOf, PARTS } from './gate'
import { stripAt } from './ring'
import { ACTS } from './way/acts'
import { beside, locate } from './way/route'

// Esc and midnight had put him back at the foot of the mountain, a minute's ride before the gap he was at (2026-12-29).
test('he goes on with the climb in the part of it he had got to, and the parts he gets behind him count', () => {
  const w = buildNow(island)
  const begin = (kept?: unknown): State => {
    const s = create(w, { ride: game.ride, seed: 3 })
    s.game = game.begin(s, w, 0, kept)
    return s
  }
  const play = (s: State, ticks: number, drive: number): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, s, { drive })
      game.step(s.game as Rules, s, w, { drive })
    }
  }
  const s = begin()
  climbFrom(s, 1)
  play(s, 60, 0)
  expect(partOf(s)).toBe(1)
  // Up to the next part by his own bot.
  for (let i = 0; i < 60 * 60 && partOf(s) < 2; i++) {
    const keys = game.bot(s.game as Rules, s, w)
    step(w, s, keys)
    game.step(s.game as Rules, s, w, keys)
  }
  expect(game.marks!(s.game as Rules, s)).toBeGreaterThan(0)
  const again = begin(JSON.parse(JSON.stringify(game.keep!(s.game as Rules, s))))
  play(again, 120, 0)
  expect(climbOf(again)!.x).toBeCloseTo(PARTS[2], 0)
  // And so he does on the road up to it: 100 s of a newcomer's were gone at midnight (2026-12-29).
  const up = begin()
  const at = beside(120, 0, 0.4)
  Object.assign(up.ride, { at, yaw: locate(at)!.yaw })
  play(up, 90, 0)
  const next = begin(JSON.parse(JSON.stringify(game.keep!(up.game as Rules, up))))
  expect(locate(next.ride.at)!.d).toBeCloseTo(ACTS[2]!.from - 2.4, 0)
})

// At the button his cheese had turned by a quarter from one picture to the next, and he stood half a metre further on and looked away (2026-12-30).
test('nothing about him jumps where the climb takes him over from the island, nor where it gives him back', () => {
  const w = buildNow(island), sink = new Sink()
  const seen = (s: State): V3[] => {
    const own = () => eyeOf(w, s, 1.78), take = heap.takes!(w, s, own, {}, 1054, 593), shot = lens(take?.eye ?? own(), 1054, 593)
    sink.clear()
    if (take) take.him(sink, shot)
    else himself(sink, w, s, shot)
    const cheese = cheeseOf(sink)!, he = framesOf(sink)!
    // Where the cheese is and which way it has turned, his head and which way it looks, and the eye.
    return [cheese.o, cheese.x, he[0]!.o, he[0]!.x, shot.at]
  }
  /** The most that any of it goes off the line it was on, from one tick to the next. */
  const jumps = (s: State, keys: (s: State) => Input, over: (s: State) => boolean, done: (s: State) => boolean): number => {
    let [most, on, was] = [0, false, [] as V3[][]]
    for (let left = 2000; left > 0 && !(on && done(s)); left--) {
      step(w, s, keys(s))
      if (!(on ||= over(s))) continue
      const now = seen(s), [p, q] = was
      if (p && q) now.forEach((v, i) => (most = Math.max(most, len(sub(sub(v, p[i]!), sub(p[i]!, q[i]!))))))
      was = [now, ...was].slice(0, 2)
    }
    return most
  }
  const top = create(w, { ride: 'wheel', seed: 3 })
  climbFrom(top, 6)
  // From the middle of his dance on.
  const dances = (s: State): boolean => !!climbOf(s)?.goal && climbOf(s)!.tick - climbOf(s)!.goalTick! > 100
  expect(jumps(top, (s) => (climbOf(s) ? bot(climbOf(s)!) : {}), dances, (s) => s.tick - (gateOf(s)?.top ?? s.tick) > 110)).toBeLessThan(0.15)
  expect(climbOf(top)).toBeNull()
  // They stay awake in there until he is far away.
  expect(someone(top)).toBe(true)
  Object.assign(top.ride, { at: [0, 4, 172] })
  step(w, top, {})
  expect(someone(top)).toBe(false)
  const gate = create(w, { ride: 'wheel', seed: 3 })
  Object.assign(gate.ride, { at: [-29.5, 44.4, 6.2], yaw: -1 })
  expect(jumps(gate, () => ({ drive: 1 }), (s) => (gateOf(s)?.glide?.d ?? 0) > 28, (s) => (climbOf(s)?.x ?? 0) > 1)).toBeLessThan(0.2)
  expect(climbOf(gate)).not.toBeNull()
})

// Until 2026-12-30 the picture closed here for a moment, and a run is saved at any of them.
test('a run that was saved in the dark between the island and the climb goes on, in there and out here', () => {
  const w = buildNow(island)
  for (const to of ['in', 'out', 'top'] as const) {
    const s = create(w, { ride: game.ride, seed: 3 })
    if (to !== 'in') climbFrom(s, 0)
    step(w, s, {})
    Object.assign(s.cast['heap.gate'] as object, { iris: { to, tick: s.tick } })
    for (let i = 0; i < 300; i++) step(w, s, {})
    expect([to, climbOf(s) !== null, s.held ?? null]).toEqual([to, to === 'in', to === 'in' ? 'heap.gate' : null])
  }
})

// The world was never told that it had been reported: the menu stood there until Escape ended the playtest (2026-12-29).
test.each([['on the island', undefined], ['in the climb', 3]])('the menu without a way out is gone once it is reported, %s', (_, part) => {
  const g = { game, w: buildNow(island), create, step }
  const input = { tier: 8, seed: 5, bugs: ['pauseSoftlock'], memory: { seen: ['plate'], brought: [], part } } as PlaytestInput
  const s = createWorldTest(buildOfTier(8), input, g)
  const stuck = (): boolean => !!climbOf(s.world)?.menu || !!(s.world.game as Rules).pause
  for (let i = 0; i < 3600 && !stuck(); i++) stepWorldTest(s, g, { drive: 1 }, false)
  for (let i = 0; i < 30; i++) stepWorldTest(s, g, { drive: 1 }, false)
  expect(stuck()).toBe(true)
  expect(reportBug(s)).toEqual(['pauseSoftlock'])
  for (let i = 0; i < 60; i++) stepWorldTest(s, g, { drive: 1 }, false)
  expect(stuck()).toBe(false)
})

// Which places have their colour, and where he has been, comes from the stream. Without either of them he begins before the title again, and nothing says what is missing.
test('after the first playtest of a build he falls out of the sky, each time over a place in colour where he has not been', () => {
  const w = buildNow(island)
  const s = createGame(3)
  dispatch(s, { type: 'clock/skipTutorial' })
  buildTo(s, 7_000)
  s.build.features.wheel.stamped = s.build.features.mouse.stamped = true
  const lands = (tier: 7 | 8): string | null => {
    const g = { game: tier === 7 ? bigCheeseBeta : game, w, create, step }
    const drive = createWorldTest(buildOfTier(tier), { tier, seed: 5, bugs: [], ...carried(s, tier) }, g)
    for (let i = 0; i < 480; i++) stepWorldTest(drive, g, {}, false)
    for (const m of drive.moments) if (m.kind === 'memory') s.build.memory[drive.build] = m.memory
    return drive.world.place
  }
  expect([lands(7), lands(7), lands(7), lands(8), lands(8), lands(8)]).toEqual(['plate', 'trail', 'plate', 'plate', 'rally', 'coast'])
})

// "Hat, teapot and carton are gone from my head. Stuck to the tape? Not shown; I looked for them" (a stranger, 2026-12-31): what stood between the eye and him was taken out of the picture, and that was they.
test('one sees his hats stay behind on the tape, with whoever rode along, and then his face', () => {
  const w = buildNow(island), s = create(w, { ride: 'wheel', seed: 3, found: ['cowboy', 'teapot', 'box'] })
  Object.assign(s.ride, { at: [-29.5, 44.4, 6.2], yaw: -1, v: 6 })
  let [hang, ticks] = [0, 0]
  while (!climbOf(s) && s.tick < 900) {
    step(w, s, { drive: 1 })
    const me = gateOf(s)!, age = me.glide?.age ?? 0
    if (!age || age > 90) continue
    ticks++
    const own = (): Eye => eyeOf(w, s, 1.78), take = heap.takes!(w, s, own, {}, 1054, 593)!, shot = lens(take.eye, 1054, 593)
    live(new Sink(), w, s, shot, undefined, (m, _, o) => take.him(m, o))
    expect(outOfTheWay.has(GATE), `${age} ticks after they stuck to it`).toBe(false)
    // Where they hang by now, all three of them in the picture.
    const them = [-0.32, 0.54, -0.68].map((u) => shot.see(stripAt(u, me, s).o)).filter((p) => p && p.x > 0 && p.x < 1054 && p.y > 0 && p.y < 593)
    if (age > 20 && them.length === 3) hang++
    // Never through the strip.
    const { o } = stripAt(0, me, s), at = take.eye.at
    if (Math.hypot(at[0] - o[0], at[2] - o[2]) < 1.2) expect(o[1] - 0.42 - at[1]).toBeGreaterThan(0.3)
  }
  expect(ticks).toBeGreaterThan(60)
  expect(hang).toBeGreaterThan(12)
  expect(s.hats).toEqual([])
  expect(s.stays).toBeTruthy()
})
