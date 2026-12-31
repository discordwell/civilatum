import { beforeAll, expect, test } from 'vitest'
import { cones } from '../../builds/worldGame.testkit'
import { Sink } from '../../deadwatch/ending/mesh'
import { moves, seen, stands } from '../film/coarse'
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create, eyeOf, step } from '../ride'
import type { Actor, Frame, Game, Input, Spot, State, World } from '../types'
import { aparts, type Rect } from './aparts'
import { pauseEye } from './eyes'
import type { MachineMe } from './machine'
import { stepRound } from './round'
import { onTheWay } from './route'
import { fallIn } from './sky'

let w: World
beforeAll(() => { w = buildNow(bigCheese.map) })

function run(at: Spot, bugs: string[] = []): { s: State; r: Rules; go(n: number, keys?: Input): void } {
  const s = create(w, { seed: 3, ride: 'wheel', at, bugs })
  const r = (s.game = bigCheese.begin(s, w, 0)) as Rules
  return { s, r, go(n, keys = {}) {
    for (let i = 0; i < n; i++) {
      if (!bigCheese.holds!(r, s)) step(w, s, bigCheese.input!(r, s, w, keys))
      bigCheese.step(r, s, w, keys)
    }
  } }
}

// Six places set a machine down, and each has land of its own round it.
test('out of every arcade machine he comes down on the ground before it', () => {
  const machines = w.actors.filter((a) => a.id.startsWith('machine-')) as unknown as { id: string; machine: { base: Frame } }[]
  expect(machines.length).toBe(6)
  for (const { id, machine: { base: { o, x } } } of machines) {
    const { s, go } = run({ at: [o[0] + x[0] * 6, o[1] + 0.3, o[2] + x[2] * 6], yaw: Math.atan2(x[2], -x[0]) })
    const me = () => s.cast[id] as MachineMe
    for (let i = 0; i < 400 && !me()?.coins; i++) go(1, { drive: 1 })
    expect(me().coins, id).toBe(1)
    go(300)
    expect([me().does, s.fall, s.held], id).toEqual(['waits', null, null])
    expect(Math.abs(s.ride.at[1] - w.solid.under(s.ride.at[0], o[1] + 3, s.ride.at[2])!.y), id).toBeLessThan(0.1)
  }
})

// It had ears of its own: whatever was typed at Claude steered the car in it (2026-12-29).
test('the game in a machine gets the keys the island gets, and Esc is the way out of it', () => {
  const { s, r, go } = run(w.spots['ring.gate-rally']!)
  const field = buildNow(cones.map)
  const round = create(field, { seed: 1, ride: 'wheel' })
  round.game = cones.begin(round, field, 0)
  const machine = w.actors.find((a) => a.id === 'machine-coneRally') as Actor<MachineMe>
  const me: MachineMe = { ...machine.begin(() => 0), does: 'plays', open: true, round }
  s.cast[machine.id] = me
  Object.assign(s, { held: machine.id, inside: true })
  const both = (n: number, keys: Input) => { for (let i = 0; i < n; i++) (go(1, keys), stepRound(cones as Game, field, round, s)) }
  both(60, {})
  expect(round.ride.v).toBe(0)
  both(60, { drive: 1 })
  expect(round.ride.v).toBeGreaterThan(2)
  bigCheese.key!(r, 'p', s, w)
  expect([me.typed, r.pause]).toEqual([['p'], null])
  bigCheese.key!(r, 'Escape', s, w)
  expect([s.inside, me.open, me.round]).toEqual([false, false, null])
})

// In the stream's window he and his sign were cut off by its edge (2026-12-29): the button said Empty Trash, and nobody saw him say no.
test('in the pause, while no tick goes by, the eye gets to where he and his sign are in what the window leaves free', () => {
  // The whole stream, two thirds of it, half of it; and half of it with the streamer's face in the corner.
  for (const [wide, high, room] of [[1054, 593, undefined], [1054, 593, { x: 0.76, y: 0, w: 0.24, h: 0.42 }], [703, 593, { x: 0.66, y: 0, w: 0.34, h: 1 }],
    [527, 593, { x: 0.65, y: 0, w: 0.35, h: 1 }], [527, 593, { x: 0.65, y: 0, w: 0.35, h: 0.42 }], [351, 593, { x: 0, y: 0.6, w: 1, h: 0.4 }]] as const) {
    const { s, r, go } = run(w.spots['ring.gate-rally']!)
    const eye = () => eyeOf(w, s, wide / high, false, (own) => bigCheese.eye!(r, s, w, own, wide / high))
    for (let i = 0; i < 60; i++) (go(1, { drive: 1 }), eye())
    bigCheese.key!(r, 'p', s, w)
    r.pause!.room = room
    for (let i = 0; i < 60; i++) (go(1), eye())
    const from = eye()
    const { see } = lens(from, wide, high)
    const { at } = s.ride
    const l = Math.hypot(at[0] - from.at[0], at[2] - from.at[2])
    const [x, z] = [(at[2] - from.at[2]) / -l, (at[0] - from.at[0]) / l]
    const { x: left, y: top, w: long, h: tall } = room ?? { x: 0.76, y: 0, w: 0.24, h: 1 }
    // His cheese, his helmet, and the far edge of what he holds up.
    for (const [aside, up] of [[-0.9, 0.2], [0.9, 0.2], [0, 3.2], [2.2, 3.6]]) {
      const p = see([at[0] + x! * aside!, at[1] + up!, at[2] + z! * aside!])!
      const where = `${wide} by ${high}, room ${JSON.stringify(room)}, ${aside} m aside, ${up} m up`
      expect(p.x / wide, where).toBeGreaterThan(left - 0.01)
      expect(p.x / wide, where).toBeLessThan(left + long + 0.01)
      expect(p.y / high, where).toBeGreaterThan(top - 0.01)
      expect(p.y / high, where).toBeLessThan(top + tall + 0.02)
    }
  }
})

// Among the tall flowers of the meadow there was a petal as large as the window over all of him (2026-12-31): nothing solid, and only what is solid had been asked.
test('in the pause one sees his face, also among flowers taller than he is', () => {
  for (const [x, z, yaw] of [[-45.6, 149.8, 74], [-68.9, 113.5, 555], [139.5, -78.1, 1554], [-132.4, -69.5, 1073]] as const) for (const [shape, room] of [[1.6, { x: 0.65, y: 0, w: 0.35, h: 1, bare: true }], [0.46, { x: 0, y: 0.72, w: 1, h: 0.28, bare: true }]] as const) {
    const { s, go } = run({ at: [x, w.solid.under(x, 60, z)!.y, z], yaw })
    go(70)
    const own = eyeOf(w, s, shape), eye = pauseEye(w, s, own, shape, room)!, [a, y, b] = s.ride.at
    const about = [...stands(w, s.ride.at, 40, new Map()), ...moves(w, bigCheese, s, own, new Sink(), new Set())]
    expect(seen(eye, about, { foot: [a, y + 2.1, b], top: [a, y + 3.5, b], half: 0.7, under: 0 }, shape).hid, `${x}, ${z}, ${shape}`).toBeLessThan(0.2)
  }
})

// He pushed against the letters of the title he had just knocked over, and against the post of a folder, until he was lifted out (2026-12-29).
test('the autopilot gets through the title and out of the trail\'s folder without being lifted out', () => {
  for (const [seconds, from, yaw] of [[70, w.ways['plate.tour']!.points[0]!, 0], [40, [-148, 7.9, 118] as const, 2.2]] as const) {
    const { s, r, go } = run({ at: from, yaw })
    const g = r as Rules
    g.open = null
    bigCheese.bot(g, s, w)
    // On the leg that goes by there, whichever number it has.
    Object.assign(g.tour!, { round: 2, leg: -1, since: s.tick, began: s.tick })
    go(1, bigCheese.bot(g, s, w))
    const { leg } = g.tour!
    let [stood, at] = [0, s.ride.at]
    for (let i = 0; i < seconds * 60; i++) {
      go(1, bigCheese.bot(g, s, w))
      const { cue, play } = g.tour!
      if (cue || play.gaze || s.fall || Math.hypot(s.ride.at[0] - at[0], s.ride.at[2] - at[2]) > 1.5) [stood, at] = [i, s.ride.at]
      expect(i - stood, `leg ${g.tour!.leg}, tick ${i}, at ${s.ride.at.map(Math.round)}`).toBeLessThan(240)
      expect(s.held, `leg ${g.tour!.leg}, tick ${i}`).not.toBe('sky')
    }
    expect(g.tour!.leg).toBeGreaterThan(leg)
  }
})

// A road runs through the porch between the two sheds of the wooden town, and every passenger pointed along it (2026-12-29).
test('nobody on top of his hats points through a wall', () => {
  const ducklings = Object.keys(w.spots).filter((id) => id.endsWith('.duckling')).map((id) => [id, 'rally.mother'])
  expect(ducklings.length).toBeGreaterThan(3)
  for (const [from, to] of [...ducklings, ['ring.gate-plate', 'coast.grandma']]) {
    const goal = w.spots[to!]!.at
    let at = w.spots[from!]!.at
    for (let i = 0; i < 400 && Math.hypot(goal[0] - at[0], goal[2] - at[2]) > 25; i++) {
      const next = onTheWay(w, at, goal, 5)
      expect(w.solid.ray([at[0], at[1] + 1.3, at[2]], [next[0], next[1] + 1.3, next[2]]), `${from} to ${to}, from ${at.map(Math.round)} to ${next.map(Math.round)}`).toBeNull()
      at = next
    }
    expect(Math.hypot(goal[0] - at[0], goal[2] - at[2]), `${from} to ${to}`).toBeLessThan(26)
  }
})

test('Esc shuts the window called Trash, and where that is broken it is still the way out of the game', () => {
  const { s, r, go } = run(w.spots['ring.gate-rally']!, ['pauseSoftlock'])
  bigCheese.key!(r, 'p', s, w)
  expect(bigCheese.esc!(r, s)).toBe(true)
  bigCheese.key!(r, 'Escape', s, w)
  expect([r.pause, bigCheese.esc!(r, s)]).toEqual([null, false])
  r.odd.stuck = true
  go(1)
  expect([r.pause !== null, bigCheese.esc!(r, s)]).toEqual([true, false])
})

test('who cannot fall slides off a wall and does not lie down before it again and again', () => {
  for (const turn of [0, 1.5, 3, 4.5]) {
    const { s, go } = run({ at: w.spots['plate.machine']!.at, yaw: turn }, ['cannotFall'])
    let falls = 0
    for (let i = 0; i < 1200; i++) {
      go(1, { drive: 1 })
      falls += s.moments.filter((m) => m.tick === s.tick && m.kind === 'fall').length
    }
    expect(falls).toBeLessThan(25)
  }
})

// He had his place in the sky back each time he hit the ground, and sank from there for half a minute (2026-12-29).
test('who cannot fall is down once he has landed out of the sky', () => {
  const { s, go } = run({ at: w.spots['rally.land']!.at, yaw: 0 }, ['cannotFall'])
  fallIn(s, 178, 166)
  go(60 * 8, { drive: 1 })
  expect(s.held).toBe(null)
  expect(s.ride.at[1]).toBeLessThan(20)
})

test('a gift lies on no name of a folder in the pause, and on no other gift, but as near as it can to where he finds it', () => {
  const name = { left: 100, right: 210, top: 40, bottom: 62 }
  // The rubber duck behind the first gate, the brick and the pen beside it.
  const mine = [{ x: 155, y: 52, half: 10 }, { x: 158, y: 66, half: 10 }, { x: 156, y: 90, half: 10 }]
  const boxes = aparts(mine, [name]).map(([dx, dy], i) => ({ left: mine[i]!.x + dx - 10, right: mine[i]!.x + dx + 10, top: mine[i]!.y + dy - 10, bottom: mine[i]!.y + dy + 10 }))
  const on = (a: Rect, b: Rect): boolean => a.left < b.right - 0.01 && b.left < a.right - 0.01 && a.top < b.bottom - 0.01 && b.top < a.bottom - 0.01
  boxes.forEach((a, i) => [name, ...boxes.slice(0, i)].forEach((b) => expect(on(a, b), `gift ${i}`).toBe(false)))
  expect(Math.abs((boxes[0]!.top + boxes[0]!.bottom) / 2 - 52)).toBeLessThan(40)
})
