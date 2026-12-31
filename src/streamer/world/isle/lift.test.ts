import { expect, test } from 'vitest'
import { cross, dot, sub, unit } from '../../deadwatch/ending/mesh'
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { Sink } from '../../deadwatch/ending/mesh'
import { shotOf, viewOf } from '../draw/eye'
import { outOfTheWay } from '../draw/way'
import { buildNow } from '../land/build'
import { Moving } from '../land/kept'
import { live } from '../land/stage'
import { create, eyeOf, step } from '../ride'
import { mend } from '../saved'
import { along, whereOn } from '../places/ring/road'
import type { Input, State, V3, Wheel } from '../types'
import { lostAt } from './first/comers/scruff'
import { HOME } from './first/errand'
import { goalOf, justThere, liftsOf, meOf, type LiftMe } from './lift'
import { MOST, pileOf, seatsOf, speaker } from './pile'
import { metresTo, wayTo } from './route'
import { steer } from './steer'

const w = buildNow(bigCheese.map)
const me = (s: State, id: string): LiftMe => s.cast[id] as LiftMe
/** On the ring road, so many metres along it, at that pace. */
function on(far: number, v = 0): { s: State; go(n: number, keys?: Input): void } {
  const { x, z, yaw } = along(far), s = create(w, { seed: 3, ride: 'wheel', at: { at: [x, w.solid.under(x, 40, z)!.y, z], yaw } })
  const r = (s.game = bigCheese.begin(s, w, 0)) as Rules
  r.open = null
  ;(s.ride as Wheel).v = v
  const go = (n: number, keys: Input = {}): void => {
    for (let i = 0; i < n; i++) {
      const now = bigCheese.input!(r, s, w, keys)
      step(w, s, now)
      bigCheese.step(r, s, w, now)
    }
  }
  go(2)
  Object.assign(s.cast.first as object, { on: false })
  return { s, go }
}
/** He waits so many metres ahead of him and so many to his right. */
function waits(s: State, id: string, ahead: number, right: number): void {
  const { at, yaw } = s.ride, x = at[0] + Math.cos(yaw) * ahead + Math.sin(yaw) * right, z = at[2] - Math.sin(yaw) * ahead + Math.cos(yaw) * right
  Object.assign(me(s, id), { does: 'waits', at: [x, w.solid.under(x, at[1] + 4, z)!.y, z] as V3, stop: { at: [x, at[1], z], yaw: 0, n: 0, tick: s.tick } })
}

// "I roll past grandma a hand's breadth away, I TOUCH HER, she doesn't get on. I suppose because the cake sits on top, one at a time? SAD" (a stranger's first ride, 2026-12-31).
test('whoever waits gets on although somebody sits there already, and is on top of him', () => {
  const { s, go } = on(330, 8)
  waits(s, 'cake', 8, 3)
  waits(s, 'grandma', 24, -4)
  go(260, { drive: 1 })
  expect(pileOf(w, s).map(({ a, me: m }) => [a.id, m.does])).toEqual([['cake', 'rides'], ['grandma', 'rides']])
  const seats = seatsOf(w, s), tall = liftsOf(w).find((a) => a.id === 'cake')!.lift.tall
  expect(Math.hypot(...[0, 1, 2].map((k) => seats.get('grandma')!.o[k]! - seats.get('cake')!.o[k]!))).toBeCloseTo(tall, 1)
  expect(s.load!.tall).toBeCloseTo(tall + 2.3, 1)
})

test('six are enough: the seventh stays where he is and says so, until somebody has got off; and whoever sat above him comes down', () => {
  const { s, go } = on(330)
  const six = ['ox0', 'ox1', 'ox2', 'cake', 'duck-one', 'green']
  expect(six.length).toBe(MOST)
  six.forEach((id, nth) => Object.assign(me(s, id), { does: 'rides', nth, since: s.tick, rode: 1 }))
  go(2)
  waits(s, 'grandma', 3, 2)
  go(90)
  expect([me(s, 'grandma').does, s.moments.some((m) => m.kind === 'lift-full' && m.what === 'grandma')]).toEqual(['waits', true])
  const high = me(s, 'green').up!
  Object.assign(me(s, 'ox1'), { does: 'there', got: s.tick })
  go(4)
  expect(me(s, 'green').up).toBeLessThan(high)
  go(60)
  expect(me(s, 'green').up).toBeCloseTo(high - liftsOf(w).find((a) => a.id === 'ox1')!.lift.tall, 1)
  go(60 * 12)
  expect(me(s, 'grandma').does).toBe('rides')
})

// "The jelly does not follow. It asked for something, I came, nothing. It taught me the wrong thing first." (2026-12-31)
test('the first one who asks jumps on at once, the green jelly too, however fast one comes', () => {
  const [x, z] = liftsOf(w).find((a) => a.id === 'green')!.lift.at
  for (const v of [2, 7, 11]) {
    const s = create(w, { seed: 2, ride: 'wheel', at: { at: [x - 6, w.solid.under(x - 6, 20, z + 16)!.y, z + 16], yaw: Math.PI / 2 } })
    ;(s.ride as Wheel).v = v
    for (let i = 0; i < 60 * 6 && me(s, 'green')?.does !== 'rides'; i++) step(w, s, { drive: s.ride.v < v ? 1 : 0 })
    expect([v, me(s, 'green').does]).toEqual([v, 'rides'])
  }
})

// "Two who asked me, both lost without a word." - "Grandma is off and stays behind among the papers." (2026-12-31)
test('whoever was left behind a minute and a quarter ago stands by the road ahead of him, and gets on', () => {
  for (const far of [60, 960]) {
    const { s, go } = on(far, 6)
    Object.assign(me(s, 'cake'), { rode: 1, left: s.tick - 75 * 60 })
    let ticks = 0
    for (; ticks < 60 * 50 && me(s, 'cake').does !== 'hops'; ticks++) {
      // Round the island on the ring road.
      const p = along(whereOn(s.ride.at[0], s.ride.at[2]).s + 9)
      go(1, steer(s, [p.x, 0, p.z]))
    }
    // At a bus stop, and not at home on its table, where he may come by as well.
    expect([me(s, 'cake').does, !!me(s, 'cake').stop], `from ${far} m, after ${ticks / 60} s`).toEqual(['hops', true])
  }
})

// "The jelly stands beside me when I leave and does NOT get on. I feel a bit guilty." (the second stranger, 2026-12-31)
test('whoever has had enough of falling off stamps his foot, and comes along all the same', () => {
  const { s, go } = on(330, 4)
  Object.assign(me(s, 'cake'), { does: 'cross', since: s.tick, rode: 1, left: s.tick, falls: Array(9).fill(s.tick), at: [...s.ride.at] })
  go(60)
  expect(me(s, 'cake').does).toBe('cross')
  go(60 * 6, { drive: 1 })
  expect(me(s, 'cake').does).toBe('rides')
})

test('the word has whoever is nearest to where he wants to be', () => {
  const { s, go } = on(20)
  for (const [nth, id] of ['grandma', 'dummy'].entries()) Object.assign(me(s, id), { does: 'rides', nth, since: s.tick, rode: 1 })
  go(12)
  expect(speaker(w, s)!.a.id).toBe('dummy')
  expect(speaker(w, s)!.far).toBeLessThan(260)
})

test('a run saved when there was only one of them at a time goes on: she still sits there, and the next one gets on', () => {
  const { s, go } = on(330, 6), fresh = create(w, { seed: 3, ride: 'wheel' })
  for (const { id } of liftsOf(w)) {
    const old = me(s, id) as Partial<LiftMe>
    for (const k of ['up', 'upV', 'sway', 'swayV', 'saw', 'rode', 'full', 'left', 'stop'] as const) delete old[k]
  }
  Object.assign(me(s, 'grandma'), { does: 'rides', nth: 0, since: s.tick - 400 })
  Object.assign(s, { rider: 'grandma', load: { tall: 2.3, weight: 2 } })
  const saved = JSON.parse(JSON.stringify(s)) as State
  Object.assign(s, saved)
  mend(w, s, fresh)
  go(30, { drive: 1 })
  expect([me(s, 'grandma').does, s.rider, s.load]).toEqual(['rides', 'grandma', { tall: 2.3, weight: 2 }])
  waits(s, 'cake', 8, 3)
  go(200, { drive: 1 })
  expect(pileOf(w, s).map(({ a }) => a.id)).toEqual(['grandma', 'cake'])
})

// "The label jumps 395 -> 260 -> 280 -> 275 within three seconds: off the road it is not to be trusted" (the third stranger, 2026-12-31).
test('the metres on the tag go down and up as he rolls, also across a meadow', () => {
  const goal = w.spots['ring.party']!.at
  for (const [from, to] of [[[95, 150], [20, 200]], [[-110, 120], [-60, 165]], [[140, 40], [60, 160]]] as const) {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1])
    let last: number | null = null
    for (let d = 0; d < long; d++) {
      const [x, z] = [from[0] + ((to[0] - from[0]) * d) / long, from[1] + ((to[1] - from[1]) * d) / long], far = metresTo(w, [x, w.solid.under(x, 40, z)?.y ?? 5, z], goal)
      // A metre on, and down a bank a few more: height counts twice. It had leapt by a hundred.
      if (last !== null) expect(Math.abs(far - last), `at ${x.toFixed(0)}, ${z.toFixed(0)}`).toBeLessThan(13)
      last = far
    }
  }
})

// Round the loop behind the fort the arrow had shown straight on for eighty metres while the number climbed from 638 to 721: each of them knew another way (a stranger, 2026-12-31).
test('the arrow over the picture and the metres on it mean the same way', () => {
  const goal = w.spots['coast.grandma']!.at, round = [[-204, 90], [-217, 99], [-222, 112], [-218, 125], [-225, 141], [-240, 147], [-257, 146], [-273, 135], [-278, 122], [-272, 104], [-256, 94], [-234, 91], [-210, 94]] as const
  let last = -1, was: { to: V3; metres: number; x: number; z: number } | null = null, wrong = 0
  for (let k = 1; k < round.length; k++) {
    const [[a, b], [c, d]] = [round[k - 1]!, round[k]!], long = Math.hypot(c - a, d - b)
    for (let u = 0; u < long; u += 2) {
      const [x, z] = [a + ((c - a) * u) / long, b + ((d - b) * u) / long], now = wayTo(w, [x, w.solid.under(x, 40, z)!.y, z], goal, 20, last)
      if (was) {
        const [dx, dz] = [was.to[0] - was.x, was.to[2] - was.z], ahead = (dx * (x - was.x) + dz * (z - was.z)) / (Math.hypot(dx, dz) * Math.hypot(x - was.x, z - was.z))
        if (ahead > 0.75 && now.metres > was.metres + 0.6) wrong++
      }
      ;[last, was] = [now.from, { ...now, x, z }]
    }
  }
  expect(wrong).toBeLessThan(6)
})

// "I WAS ASHORE, the daisy straight ahead, 75 m, everything right, and then the pointer grabs me and carries me back. VERY ANNOYED" - and once more, 25 m before it (2026-12-31).
test('the arrow does not carry him off who has somebody on top and is nearly there', () => {
  const goal = w.spots['trail.daisies']!.at, at: V3 = [goal[0] - 34, 0, goal[2]], when = { steered: -1e6, thrown: 0, lifted: -1e6 }
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [at[0], w.solid.under(at[0], 40, at[2])!.y, at[2]], yaw: Math.PI } })
  s.game = bigCheese.begin(s, w, 0)
  step(w, s)
  Object.assign(s.ride, { v: 9, yaw: Math.PI })
  Object.assign(s.cast.cursor as object, { on: true, play: null, chase: null, glass: null })
  s.tick = 5000
  const lost: boolean[] = []
  for (const does of ['waits', 'rides'] as const) {
    Object.assign(me(s, 'ox0'), { does, nth: 0, word: true })
    let any = false
    for (let d = 0; d < 40; d++) {
      const x = at[0] - d
      s.ride.at = [x, w.solid.under(x, 40, at[2])?.y ?? 0, at[2]]
      any ||= lostAt(s, w, when)
    }
    lost.push(any)
  }
  expect(lost).toEqual([true, false])
})

// "For the third time I bring grandma to a beach with sand, sea and sun, and for the third time she stays sitting. What does she want?!" (2026-12-31)
// And whoever has the word keeps it: "in mid-air the tag changes its mind: beach, 515 m. Which of the two now?" (another one, the same day)
test('on a beach that is not hers Grandma says once more what she means, and the one with the word keeps it', () => {
  const { s, go } = on(860)
  for (const [nth, id] of ['grandma', 'dummy'].entries()) Object.assign(me(s, id), { does: 'rides', nth, since: s.tick - 600, rode: 1 })
  go(12)
  expect([speaker(w, s)!.a.id, me(s, 'grandma').says]).toEqual(['dummy', undefined])
  // The beach beyond the old west.
  s.ride.at = [-278, w.solid.under(-278, 60, 160)!.y, 160]
  go(12)
  expect([speaker(w, s)!.a.id, me(s, 'grandma').says !== undefined]).toEqual(['dummy', true])
})

// "Dummy delivered, stands proudly on top of his box. Hmm: I expected him to go INTO it." (2026-12-31)
test('the dummy gets into his carton, however high the tower is he jumps down from', () => {
  const foot = w.spots['ring.carton']!.at
  for (const far of [HOME.s, HOME.s + 4.5]) {
    const { s, go } = on(HOME.s - 10), { x, z } = along(far)
    for (const [nth, id] of ['cake', 'grandma', 'dummy'].entries()) Object.assign(me(s, id), { does: 'rides', nth, since: s.tick, rode: 1 })
    s.ride.at = [x, w.solid.under(x, 40, z)!.y, z]
    go(120)
    expect([me(s, 'dummy').does, Math.abs(me(s, 'dummy').at[1] - foot[1]) < 0.5], `from ${Math.hypot(x - foot[0], z - foot[2]).toFixed(1)} m`).toEqual(['there', true])
  }
})

// Up there he is drawn with the mouse, and by himself he had nothing to show: that was kept for a fifth of a second after he had come off, in every fall (2026-12-31).
test('whoever comes off is in the very next picture', () => {
  const { s, go } = on(330)
  Object.assign(me(s, 'cake'), { does: 'rides', nth: 0, since: s.tick, rode: 1 })
  const picture = (): Moving => {
    const eye = eyeOf(w, s, 1.78), sink = new Moving()
    live(sink, w, s, shotOf(eye, viewOf(eye, 1.78), 1000, 560))
    return sink
  }
  for (let i = 0; i < 9; i++) (go(1), picture())
  const at: V3 = [s.ride.at[0] + Math.cos(s.ride.yaw) * 4, s.ride.at[1], s.ride.at[2] - Math.sin(s.ride.yaw) * 4]
  Object.assign(me(s, 'cake'), { does: 'sits', since: s.tick, at })
  go(1)
  expect(picture().kept.some(({ low, high }) => Math.hypot((low[0] + high[0]) / 2 - at[0], (low[2] + high[2]) / 2 - at[2]) < 1 && high[1] - low[1] > 1)).toBe(true)
})

// "The tag's nose points right, her parasol left, at the same moment; 395 m becomes 460 where I turn as it says, and then 150, 145, 150, 155 while I ride on. After that I looked at neither." (a stranger, 2026-12-31)
test('there is one aim: whoever rolls where it points sees the metres go down and never up, until he is there', () => {
  for (const from of [300, 760]) {
    const { s, go } = on(from, 6)
    Object.assign(me(s, 'grandma'), { does: 'rides', nth: 0, since: s.tick, rode: 1 })
    go(12)
    let [last, up] = [s.aim!.left, 0]
    for (let i = 0; i < 60 * 90 && me(s, 'grandma').does === 'rides'; i++) {
      go(1, steer(s, s.aim!.to, 7))
      if (!s.aim) continue
      up = Math.max(up, Math.round(s.aim.left / 5) - Math.round(last / 5))
      last = s.aim.left
    }
    expect([up, me(s, 'grandma').does], `from ${from}`).toEqual([0, 'leaves'])
  }
})

// "The tag: flower, beach, flower, beach" (2026-12-31).
test('whoever has the word keeps it when somebody else comes a little nearer to his goal, and gives it up to one whose place is right there', () => {
  const { s, go } = on(300, 6)
  Object.assign(me(s, 'grandma'), { does: 'rides', nth: 0, since: s.tick, rode: 1 })
  go(12)
  Object.assign(me(s, 'cake'), { does: 'rides', nth: 1, since: s.tick, rode: 1 })
  go(12)
  expect(s.aim!.id).toBe('grandma')
  const at = along(HOME.s - 24)
  Object.assign(me(s, 'dummy'), { does: 'rides', nth: 2, since: s.tick, rode: 1 })
  s.ride.at = [at.x, w.solid.under(at.x, 40, at.z)!.y, at.z]
  go(12)
  expect(s.aim!.id).toBe('dummy')
})

// "I turn round, stumble, stand up again: only the brown box is on my head. Did it fall? Did the cursor delete it? Nobody told me, there was no goodbye and no way to look for it. That made me sad" (a stranger, 2026-12-31)
test('whoever is lost calls once, and soon stands beside the road ahead of him, waving', () => {
  const { s, go } = on(330, 6)
  Object.assign(me(s, 'cake'), { does: 'cross', since: s.tick - 120, rode: 1, falls: Array(9).fill(s.tick), at: [s.ride.at[0], s.ride.at[1], s.ride.at[2] + 30] })
  let calls = 0
  for (let i = 0; i < 60 * 14 && !me(s, 'cake').stop; i++) {
    const p = along(whereOn(s.ride.at[0], s.ride.at[2]).s + 9)
    go(1, steer(s, [p.x, 0, p.z], 7))
    calls += s.moments.filter((m) => m.tick === s.tick && m.kind === 'lift-lost').length
  }
  const { at, does } = me(s, 'cake'), here = whereOn(s.ride.at[0], s.ride.at[2]).s
  expect([calls, does]).toEqual([1, 'waits'])
  const ahead = whereOn(at[0], at[2]).s - here
  expect(ahead).toBeGreaterThan(40)
  expect(ahead).toBeLessThan(170)
})

// The moment one has worked for, and on an upright telephone there had been an empty hillside for three seconds: no mouse, and nobody he had brought (2026-12-31).
test('he and whoever he has brought are both in the picture, also upright', () => {
  const shape = 0.46
  for (const [id, round] of [['pigeon', 0], ['duckling-coast', 2], ['cake', 4]] as const) {
    const a = liftsOf(w).find((l) => l.id === id)!, spot = create(w, { seed: 1, ride: 'wheel' }), goal = goalOf(w, a.lift, spot)!, x = goal[0] + Math.cos(round) * 24, z = goal[2] + Math.sin(round) * 24
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, w.solid.under(x, goal[1] + 14, z)?.y ?? goal[1], z], yaw: Math.atan2(z - goal[2], goal[0] - x) } })
    s.game = bigCheese.begin(s, w, 0)
    s.saves = 99
    Object.assign(s.cast.first as object, { on: false })
    const sees = (): number => {
      const now = bigCheese.input!(s.game as never, s, w, { drive: 1 })
      step(w, s, now)
      bigCheese.step(s.game as never, s, w, now)
      const e = eyeOf(w, s, shape, false, (own) => bigCheese.eye!(s.game as never, s, w, own, shape)), at = s.fall?.him.at ?? s.ride.at
      const z_ = unit(sub(e.aim, e.at)), side = unit(cross(z_, e.up)), up = cross(side, z_), d = sub([at[0], at[1] + 2.6, at[2]], e.at), deep = dot(d, z_), tan = Math.tan(e.wide / 2)
      return deep > 0 && Math.abs(dot(d, side)) < deep * tan * shape && Math.abs(dot(d, up)) < deep * tan ? 0 : 1
    }
    sees()
    const who = meOf(s, id)!
    Object.assign(who, { does: 'rides', nth: 0, since: s.tick, up: 0, upV: 0, rode: 1 })
    for (let i = 0; i < 420 && who.got === undefined; i++) sees()
    expect(who.got, id).toBeDefined()
    let out = 0
    for (let i = 0; i < 240; i++) out += sees()
    expect(out, `${id}: ticks in which he is not in the picture`).toBeLessThan(45)
  }
})

// "Grandma gets to her deck chair, and the picture looks through the legs of a bench for three seconds; he is cut off at its edge" (a stranger, 2026-12-31). On an upright phone he had been out of it nearly always.
test.each([['a window', 16 / 9], ['an upright phone', 390 / 700]])('he who has brought somebody and that one are both in the picture for as long as it lasts, in %s', (_, shape) => {
  for (const [id, side] of [['duckling-plate', 0], ['duckling-plate', 2.1], ['grandma', 1], ['cake', 4.2]] as const) {
    const { s, go } = on(330), l = liftsOf(w).find((a) => a.id === id)!.lift, to = w.spots[l.to as string]!.at, r = (l.near ?? 9) - 1.5
    const x = to[0] + Math.cos(side) * r, z = to[2] + Math.sin(side) * r
    s.ride = { ...(s.ride as Wheel), at: [x, w.solid.under(x, to[1] + 5, z)!.y, z], yaw: Math.atan2(z - to[2], to[0] - x), v: 4 }
    Object.assign(me(s, id), { does: 'rides', nth: 0, rode: 1, at: [x, 30, z] })
    const sink = new Sink()
    let [out, all] = [0, 0]
    for (let i = 0; i < 230; i++) {
      go(1)
      const eye = eyeOf(w, s, shape, false, (own) => bigCheese.eye!(s.game as Rules, s, w, own, shape)), there = justThere(w, s, 240)
      // It takes a moment to go there.
      if (!there || s.tick - there.since < 60) continue
      const view = viewOf(eye, shape), shot = shotOf(eye, view, shape * 900, 900), seen = (p: V3): boolean => { const q = shot.see(p); return !!q && q.x > 0 && q.x < shape * 900 && q.y > 0 && q.y < 900 }
      all++
      // Nor is she left out by the painter because she stands nearer to the eye than he does (draw/way.ts).
      live(sink, w, s, shot)
      if (outOfTheWay.has(id) || !seen([s.ride.at[0], s.ride.at[1] + 2.8, s.ride.at[2]]) || !seen([there.at[0], there.at[1] + there.tall * 0.6, there.at[2]])) out++
    }
    expect(all, id).toBeGreaterThan(100)
    expect(out / all, `${id} from ${side}`).toBeLessThan(0.1)
  }
})

// In the middle of her jump she was not there for a third of a second: she comes past between him and the eye, and what does that is left out of the picture (draw/way.ts).
test('whoever jumps onto his head is seen all the way up', () => {
  const { s, go } = on(330, 6), sink = new Sink()
  waits(s, 'grandma', 16, 1.5)
  let [jumps, gone] = [0, 0]
  for (let i = 0; i < 240; i++) {
    go(1, { drive: s.ride.v < 6 ? 1 : 0 })
    const eye = eyeOf(w, s, 16 / 9, false, (own) => bigCheese.eye!(s.game as Rules, s, w, own, 16 / 9)), view = viewOf(eye, 16 / 9)
    if (me(s, 'grandma').does !== 'hops') continue
    live(sink, w, s, shotOf(eye, view, 1600, 900))
    jumps++
    if (outOfTheWay.has('grandma')) gone++
  }
  expect(jumps).toBeGreaterThan(20)
  expect(gone).toBe(0)
})
