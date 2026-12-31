import { beforeAll, expect, it } from 'vitest'
import { bigCheese } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { create, eyeOf, step } from '../../ride'
import type { Input, State, Wheel, World } from '../../types'
import { mend } from '../../saved'
import { heightAt } from '../../solid'
import { waterAt } from '../../ride/water'
import { cursorOf } from '../cursor/state'
import { storyOf } from '../story'
import { cheese } from '../../../cheese/game'
import { begun, tick } from '../../../cheese/run'
import { forget, remember } from '../../film/memory'
import { worth } from '../../film/worth'
import { beside } from '../../places/heap/way/route'
import { trackAt } from '../../places/rally/line'
import { along } from '../../places/ring/road'
import { roadAt } from '../../ride/pull'
import { newWheel } from '../../ride/state'
import { meOf } from '../lift'
import { metresTo } from '../route'
import { dips, drowns, lostAt } from './comers/scruff'
import { firstOf, send } from './index'

let w: World
beforeAll(() => { w = buildNow(bigCheese.map) })

/** From the plate, W from tick `from` on, and `hangs` while he hangs over the edge; until that is over, or he lies there. */
function opens(from: number, hangs: (side: number) => Input): State {
  const s = create(w, { seed: from, ride: 'wheel' })
  s.game = bigCheese.begin(s, w, 0)
  const r = s.game as Rules
  while (s.tick < from + 540 && !s.fall && firstOf(s)?.had.near === undefined) {
    const near = firstOf(s)?.near, keys = bigCheese.input!(r, s, w, s.tick < from ? {} : near && s.tick - near.tick > 14 ? hangs(near.side) : { drive: 1 })
    step(w, s, keys)
    bigCheese.step(r, s, w, keys)
  }
  return s
}

// Everybody learns within the first seconds what this game is about, and nobody is punished for it. The letters that come down beside him had pulled one in five over (2026-12-30).
it('the letter that shoves him never throws him, whatever he presses', () => {
  for (const from of [48, 64, 104, 112]) for (const [name, keys] of Object.entries({ nothing: () => ({}), W: () => ({ drive: 1 }), 'the wrong key': (side: number) => ({ drive: 1, lean: side }), 'the right one': (side: number) => ({ drive: 1, lean: -side }) })) {
    const s = opens(from, keys)
    expect(s.fall, `${name}, from tick ${from}`).toBe(null)
    expect(firstOf(s)?.had.near, `${name}, from tick ${from}`).toBeGreaterThan(0)
    expect(s.ride.v).toBeGreaterThan(9)
  }
})

// The page goes on where one left it, and what is new in a run comes out of one that has just begun (saved.ts): then the play was on and had never started, and everybody who waits for his
// turn in it, the window, Grandma, the arrow, would have waited for ever (found before it was live, 2026-12-30).
it('a run from before there was a play has its window, its Grandma and its duck', () => {
  const at = { at: [-6, 6, 168] as const, yaw: Math.PI / 2 }, fresh = create(w, { seed: 1, ride: 'wheel' })
  fresh.game = bigCheese.begin(fresh, w, 0)
  const s = create(w, { seed: 3, ride: 'wheel', at: { at: [...at.at], yaw: at.yaw } })
  s.game = bigCheese.begin(s, w, 0)
  Reflect.deleteProperty(s.cast, 'first')
  mend(w, s, fresh)
  const r = s.game as Rules
  s.tick += 3000
  // And he has rolled about for all of that (story/story.ts).
  Object.assign(storyOf(s)!, { rode: 3000 })
  for (let i = 0; i < 1500 && !storyOf(s)?.show; i++) {
    step(w, s, bigCheese.input!(r, s, w, {}))
    bigCheese.step(r, s, w, {})
  }
  expect(storyOf(s)?.show?.text).toBe('"mouse" is still in use.')
  // Her stop is ten metres from there: she has come over to him, and does not wait somewhere far out for her turn in a play that never begins.
  expect((s.cast.grandma as { at: number[] }).at[0]).toBeLessThan(100)
  expect(s.gifts?.away['gift-duck-0-181']).toBeUndefined()
})

// The letters are carried through the air fast asleep, and what sleeps the eye makes room for: it had whipped 50 to 80 degrees round him in a tenth of a second, in everybody's third
// second (2026-12-30).
it('the eye stays where it is while his title flies about him', () => {
  for (const from of [80, 130]) {
    const s = create(w, { seed: from, ride: 'wheel' })
    s.game = bigCheese.begin(s, w, 0)
    const r = s.game as Rules
    let [last, most] = [0, 0]
    while (s.tick < from + 420) {
      const keys = bigCheese.input!(r, s, w, s.tick < from ? {} : { drive: 1 })
      step(w, s, keys)
      bigCheese.step(r, s, w, keys)
      if (s.tick % 6) continue
      const { at } = eyeOf(w, s), a = Math.atan2(at[2] - s.ride.at[2], at[0] - s.ride.at[0])
      if (s.tick > from + 60) most = Math.max(most, Math.abs(Math.atan2(Math.sin(a - last), Math.cos(a - last))))
      last = a
    }
    expect((most * 180) / Math.PI, `degrees in a tenth of a second, from tick ${from}`).toBeLessThan(20)
  }
})

// The arrow fetches whoever rolls into the sea with his hands in his lap. Up a hill the ground before him is over his head, it saw none there and took that for the sea: with W held he was
// lifted off a meadow and set down fifteen metres back (a player, 2026-12-31).
it('nobody who rolls up a hill is fetched back from the sea', () => {
  const s = create(w, { seed: 1, ride: 'wheel' })
  s.game = bigCheese.begin(s, w, 0)
  Object.assign(cursorOf(s)!, { on: true })
  s.tick = 9000
  const [taken, fetched]: [string[], string[]] = [[], []]
  for (let x = -276; x <= 276; x += 23) for (let z = -276; z <= 276; z += 23) for (let a = 0; a < 8; a++) {
    const yaw = (a * Math.PI) / 4, level = waterAt(w, x, z) ?? -9, y = heightAt(w.land, x, z)
    if (!(y > level + 0.5)) continue
    Object.assign(s.ride, { at: [x, y, z], yaw, v: 6, air: 0, wet: 0 })
    if (!lostAt(s, w, { steered: 0, lifted: -1e6 })) continue
    // How far the ground stands over the water there, for as far as it looks ahead. A pond may lie higher than the sea.
    const lowest = Math.min(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => { const [px, pz] = [x + Math.cos(yaw) * d, z - Math.sin(yaw) * d]; return (heightAt(w.land, px, pz) || -9) - (waterAt(w, px, pz) ?? -9) }))
    ;(lowest > 0 ? taken : fetched).push(`${x} ${z} ${a * 45}`)
  }
  expect(taken).toEqual([])
  expect(fetched.length).toBeGreaterThan(5)
})

// "There is no turning round: on the mountain he always faces up, whatever I hold": there had been no way off it but over the top (a player, 2026-12-31).
it('whoever keeps S down on the way up the mountain is set down on the ring road', () => {
  for (const d of [45, 110, 160]) {
    const [a, b] = [beside(d, 0, 0.5), beside(d + 2, 0, 0.5)], s = create(w, { seed: 1, ride: 'wheel', at: { at: a, yaw: Math.atan2(a[2] - b[2], b[0] - a[0]) } })
    s.game = bigCheese.begin(s, w, 0)
    s.saves = 99
    const go = (keys: Input): void => {
      const now = bigCheese.input!(s.game as Rules, s, w, keys)
      step(w, s, now)
      bigCheese.step(s.game as Rules, s, w, now)
    }
    go({})
    Object.assign(cursorOf(s)!, { on: true })
    Object.assign(firstOf(s)!, { on: false, woke: 1 })
    for (let i = 0; i < 60 * 7; i++) go({ drive: -1 })
    expect(Math.abs(Math.hypot(s.ride.at[0], s.ride.at[2]) - 172), `from ${d} m up`).toBeLessThan(14)
  }
})

// Out of the sea beside the race track he came down on the strip before the wall of tyres, too narrow to stand on, and tipped back in: "four times in seventy-seven seconds" (a player, 2026-12-31).
it('the sea beside the race track throws him up to where he can stand', () => {
  for (const [k, side, turn] of [[325, 27, 0], [318, 24, 0], [332, 27, 0.5], [402, 31, 0]] as const) {
    const p = trackAt(k, side).at, q = trackAt(k, 0).at
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [p[0], waterAt(w, p[0], p[2])!, p[2]], yaw: Math.atan2(p[2] - q[2], q[0] - p[0]) + turn } })
    s.game = bigCheese.begin(s, w, 0)
    s.saves = 99
    let dry = 0
    while (s.tick < 60 * 15 && dry < 240) {
      const now = bigCheese.input!(s.game as Rules, s, w, { drive: 1 })
      step(w, s, now)
      bigCheese.step(s.game as Rules, s, w, now)
      dry = s.ride.kind === 'wheel' && s.ride.wet > 0.4 ? 0 : dry + 1
    }
    expect(dry, `from ${k}, ${side} m beside it`).toBe(240)
  }
})

it('whoever falls back into the sea three times is fetched, and nobody who rolls in and out of it on a beach', () => {
  const after = (high: number): boolean => {
    const s = create(w, { seed: 1, ride: 'wheel' }), r = s.ride as Wheel
    s.game = bigCheese.begin(s, w, 0)
    Object.assign(cursorOf(s)!, { on: true })
    let had: ReturnType<typeof dips> | undefined
    for (let i = 0; i < 4; i++) for (const [wet, y] of [[1, 0], [0, high]] as const) for (let t = 0; t < 180; t++) {
      s.tick++
      Object.assign(r, { wet, at: [r.at[0], y, r.at[2]] })
      had = dips(s, had)
      if (drowns(s, had)) return true
    }
    return false
  }
  expect([after(5), after(0.8)]).toEqual([true, false])
})

// "I roll through one beautiful thing after another, and at 27 s I ask for the first time what I am supposed to do." The first passenger had come after 92 s and 80 s (a stranger, 2026-12-31).
it('somebody wants something of him before twenty seconds are over, whatever he does, and is there within a minute', () => {
  const hands: Record<string, (t: number) => Input> = { 'W alone': () => ({ drive: 1 }), 'round in a circle': () => ({ drive: 1, lean: 1 }), 'stands still': (t) => (t < 12 ? { drive: 1 } : {}) }
  for (const [name, keys] of Object.entries(hands)) {
    const s = begun(w, 0)
    let [on, there, asked]: (number | null)[] = [null, null, null]
    forget()
    while (s.tick < 60 * 60 && !(there && s.tick > 42 * 60)) {
      const i = s.tick < 130 ? {} : keys(s.tick - 130), does = meOf(s, 'dummy')?.does
      tick(w, s, i)
      remember(w, cheese, s, { drive: 0, lean: 0, jump: false, squeak: false, ...i })
      if (does === 'rides') on ??= s.tick / 60
      if (does === 'there') there ??= s.tick / 60
      // "Clip what? I have only just learned to push a stick" (the same one, in the seventh second).
      if (worth()?.what) asked ??= (s.tick - firstOf(s)!.woke) / 60
    }
    expect(on, `${name}: on his hats`).toBeLessThan(20)
    expect(there, `${name}: in his carton`).toBeLessThan(60)
    expect(asked ?? 60, `${name}: "clip that?"`).toBeGreaterThan(40)
  }
}, 60_000)

// "He falls off; the arrow takes him by the ear, I was at 65 m and am put down at 105. First time I say oh come on." Six times in ninety seconds (a stranger, 2026-12-31).
// His carton comes to him along the road and stands in the middle of it: whoever simply held W on rode into it, with the dummy in it whom he had just brought, and stuck there for three seconds (2026-12-31).
it('after the first one is home the road goes on, and his carton does not stand in it', () => {
  for (const waits of [0, 45, 135]) {
    const s = create(w, { seed: 1, ride: 'wheel' }), r = (s.game = bigCheese.begin(s, w, 0)) as Rules
    let [since, stood] = [0, 0]
    while (s.tick < waits + 60 * 32 && (!since || s.tick < since + 480)) {
      const keys = bigCheese.input!(r, s, w, s.tick < waits ? {} : { drive: 1 })
      step(w, s, keys)
      bigCheese.step(r, s, w, keys)
      since ||= meOf(s, 'dummy')?.got ?? 0
      if (since && s.tick > since + 260 && Math.abs(s.ride.v) < 1.5) stood++
    }
    expect(since, `keys from ${waits}`).toBeGreaterThan(0)
    expect(stood, `keys from ${waits}`).toBeLessThan(20)
  }
})

it('out of the river the arrow never sets him down farther from where the ox on his head wants to go', () => {
  const goal = w.spots['trail.daisies']!.at, wet: string[] = [], farther: string[] = []
  for (const [x, z] of [[-196, 60], [-205, 66], [-214, 72], [-190, 52], [-222, 82]] as const) {
    const level = waterAt(w, x, z)
    if (level === null || heightAt(w.land, x, z) > level - 0.7) continue
    wet.push(`${x} ${z}`)
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, level, z], yaw: 0 } })
    s.game = bigCheese.begin(s, w, 0)
    step(w, s)
    Object.assign(firstOf(s)!, { on: false, woke: 1 })
    Object.assign(cursorOf(s)!, { on: true })
    Object.assign(meOf(s, 'ox0')!, { does: 'rides', nth: 0, word: true, rode: 1 })
    for (let i = 0; i < 12; i++) step(w, s)
    const before = metresTo(w, s.ride.at, goal)
    send(s, w, 'scruff')
    for (let i = 0; i < 60 * 6 && (i < 60 || s.held); i++) step(w, s)
    if (metresTo(w, s.ride.at, goal) > before + 2 || (s.ride.kind === 'wheel' && s.ride.wet > 0.2)) farther.push(`${x} ${z}: ${before.toFixed(0)} m, then ${metresTo(w, s.ride.at, goal).toFixed(0)} m`)
  }
  expect(wet.length).toBeGreaterThan(1)
  expect(farther).toEqual([])
})

// "My thumb is straight up and he swings off along a path by himself, leaning hard, away from where the parasol pointed. Who is steering?" (the same one)
it('at a fork he takes the arm that goes where he is pointed to', () => {
  const arms = (s: number, aim?: [number, number]): string | undefined => {
    const p = along(s, -1.5), on = roadAt(w, newWheel({ at: [p.x, w.solid.under(p.x, 60, p.z)!.y, p.z], yaw: p.yaw + Math.PI }), aim && [aim[0], 7, aim[1]])
    return Object.values(w.ways).find((v) => v.points === on?.p)?.id
  }
  // Back along the ring from the old west, where the rag road comes in.
  const ring = along(120), out = w.ways['runner.out']!.points.at(-12)!
  for (const s of [157, 158, 159]) expect([arms(s, [ring.x, ring.z]), arms(s, [out[0], out[2]])], `${s} m`).toEqual(['ring', 'runner.out'])
})
