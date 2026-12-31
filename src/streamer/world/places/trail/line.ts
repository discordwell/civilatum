import { add, atIn, box, dot, hex, lerp, mix3, smooth, sub, turned, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { line as rod, oak, sides, wheat, white } from '../../../roll/props/kit'
import { line, lineOf, onTop, playing, type LineMe, type Piece, type Room } from '../../isle/lines'
import { groove, hollow, plank as worn } from '../../isle/lines/soft'
import { flies, quiet, spring, throwTo, type Thrown } from '../../isle/lines/spring'
import { say } from '../../ride'
import { STUFF, type Eye, type Site, type State, type World } from '../../types'
import { at } from './bake'
import { HILL, TRACK } from './ground'
import { OX } from './oxen'
import { HATS, peg } from './pegs'
import { canvasAt, gangway, gangwaySolid, roofOf, WAGON } from './river'
import { JETTY, JETTY_WIDE, logAt, LOGS, RAFT, raftAt, river, type RiverMe } from './logs'
import { canvas } from './town'
import { LIFT, pad, RIM, rim, TOWER, towerFrame, struts, towerSolid, waterTower, works } from './watertower'

// Do not touch the ground, from the hill of daisies to the water tower: off the platform onto the wagon train, from roof to roof while it
// goes round the hill; over a few bales onto the backs of the eight at the trough; the last of them gets up, and he flies over
// FORT SUNDOWN and the beach onto a raft; along three logs that will not lie still, past Greg; and up the water tower. Whoever gets there has
// got the wheel on it to turn.

/** Which piece is which, counted from 0: three wagons after the platform. */
const AT = { last: 3, hay: 4, oxen: 5, raft: 6, tower: 8 }
export const line$ = (s: State): LineMe | undefined => lineOf(s, 'trail')

// ---- the train

/** The bales beside the track, at the end of the row of oxen; and the track where the last wagon stands beside them. */
export const HAY = { x: -213, z: 112, top: 2.35, half: [1.75, 1.15, 2.6] as V3 }
export const HALT_AT: V3 = [-217.4, 6.2, HAY.z]
/** So fast it drives with him; and while he still has a roof to jump to. */
const RIDE = 16, HOPS = 3
/** What the train does for whoever is on the line: which wagon it offers him under the platform, and how fast it goes with him to the bales. Null when it is none of
 * its business. `gap`: metres until the last wagon stands beside them. */
export function drives(s: State, on: number, v: number, gap: number, long: number): number | null {
  const l = line$(s)
  if (!playing(l)) return null
  // While he is in the air between two roofs it does not brake.
  if (on < 0) return l!.on > 0 && l!.on <= AT.last ? v : null
  return gap < 0.35 || gap > long - 1.5 ? 0 : Math.min(on < 2 ? HOPS : RIDE, 0.3 + Math.sqrt(7 * gap))
}
export const onLine = (s: State): boolean => playing(line$(s))
export const justCame = (s: State): boolean => s.tick - (line$(s)?.came ?? -999) < 34
/** He is still on the platform. */
export const line0 = (s: State): boolean => line$(s)?.on === 0
/** Which of the three he wants to jump to. */
export const nextRoof = (s: State): number => Math.min(2, line$(s)?.on ?? 0)
/** On the last of them he hops over what comes: and comes down in the middle of it again. */
export const hopsOn = (s: State): boolean => playing(line$(s)) && line$(s)!.on === AT.last
export const springs = (s: State): boolean => {
  const l = line$(s)
  return playing(l) && l!.on > 0 && l!.on < AT.last
}
/** The first one comes to the platform, so that there are two behind it to jump to. */
export const offers = (s: State): readonly number[] => (line$(s)?.won ? [0, 1, 2] : [0])

// ---- the oxen

export const ROW = { x: -193, z: 112, gap: 2.4, n: 8 }
/** He is on the hay or on them, and it plays: they breathe so that one sees it. */
export const breathes = (s: State): boolean => {
  const l = line$(s)
  return playing(l) && l!.got >= AT.hay + 1 && l!.got <= AT.oxen + 1
}
const FLING = { over: 15, waits: 16 }
/** The first of the row has had enough: he gets up. `up`: the tick at which he began to. */
export interface GetsUp { up: number; way: Thrown }
export function flings(me: GetsUp, s: State, y: number): void {
  if (flies(me.way, s)) return
  const r = s.ride, l = line$(s)
  const on = playing(l) && l!.on === AT.oxen && !s.fall && !r.air && Math.abs(r.at[0] - ROW.x) < 1.5 && Math.abs(r.at[2] - ROW.z) < 2 && r.at[1] > y + 1.5
  if (!on) return void (me.up = s.tick - me.up < 60 ? me.up : 0)
  if (!me.up) {
    me.up = s.tick
    say(s, 'moo', 2, [ROW.x, y + 3, ROW.z + 2], 0, 'back')
  }
  // He stays where he is for as long as it takes to breathe in.
  Object.assign(r, { v: r.v * 0.7, side: r.side * 0.7 })
  if (s.tick - me.up < FLING.waits) return
  throwTo(me.way, s, RAFT.at, FLING.over, RAFT.yaw)
  say(s, 'boing', 4, r.at, 1)
}
/** So much higher than he stands he is then. He gets up right behind whoever he throws, and not through him: every fifth had bumped his head on the ox (2026-12-31). */
export const rises = (me: GetsUp, tick: number): number | null => {
  if (!me.up) return null
  const low = -0.32 * Math.min(1, (tick - me.up) / 10), u = tick - me.up - FLING.waits
  return me.way.go ? low + (0.9 * Math.max(0, 1 - u / 50) - low) * Math.min(1, Math.max(0, u / 6)) : low
}

// ---- a blanket

/** Four of them hold it, beyond the track: whoever has fallen between two wagons is thrown back up onto the platform. */
const BLANKET = { at: [HILL.x, 0, HILL.z + TRACK.rz + 7.6] as V3, r: 2.3, high: 0.36 }
function blanket(site: Site, y: number, to: V3): void {
  const o: V3 = [BLANKET.at[0], y, BLANKET.at[2]], { r, high } = BLANKET
  site.actor(spring({ id: 'trail.blanket', at: o, r, high, to, over: 3, face: -Math.PI / 2,
    draw(s, dip, t) {
      const f = turned(o, Math.PI / 4), n = 6
      const p = (i: number, k: number): V3 => {
        const [a, b] = [(i / n) * 2 - 1, (k / n) * 2 - 1]
        const mid = (1 - a * a) * (1 - b * b)
        return atIn(f, [a * r * 0.98, high + 0.42 * (a * a + b * b) * 0.5 * (1 + 0.1 * Math.sin(t * 3 + i)) - 0.03 - mid * (0.12 + 0.35 * dip), b * r * 0.98])
      }
      for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
        const c = (i + k) % 2 ? hex(0xb5432f) : canvas
        s.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), [0, 1, 0], c, STUFF.cloth)
        s.quad(p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), p(i, k), [0, -1, 0], c, STUFF.cloth)
      }
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2, q = atIn(turned(o, 0), [Math.cos(a + Math.PI / 4) * (r * 1.4 + 0.42), 0, Math.sin(a + Math.PI / 4) * (r * 1.4 + 0.42)])
        const pull = Math.max(0, dip) * 0.12
        peg(s, turned([q[0], q[1] + 0.05 * Math.abs(Math.sin(t * 2.4 + i * 1.7)), q[2]], Math.atan2(q[2] - o[2], o[0] - q[0])), { colour: i + 1, hat: HATS[(i * 2 + 1) % 8]!, squash: pull })
      }
    } }))
}

/** Bales of hay, one tied with red string. */
function bales(s: Sink): void {
  const hay = hex(0xf0b63e), string = hex(0xb5432f)
  const f = turned([HAY.x, 0, HAY.z], 0)
  const bale = (g: Frame, c: RGB): void => {
    box(s, g, [0.83, 0.56, 0.82], c, STUFF.matt)
    for (const x of [-0.42, 0.42]) box(s, at(g, [x, 0, 0]), [0.035, 0.575, 0.835], string)
    for (let i = 0; i < 9; i++) box(s, at(g, [0.8 * Math.sin(i * 2.3), 0.5 * Math.cos(i * 1.9), 0.8 * Math.sin(i * 3.7)], i, i * 0.7), [0.2, 0.012, 0.02], canvas)
  }
  for (const y of [0, 1]) for (const x of sides) for (const z of [-1, 0, 1]) bale(at(f, [x * 0.86, Y0 + 0.58 + y * 1.17, z * 1.72], 0.05 * Math.sin(x * 3 + z * 5 + y)), (x + z + y) % 2 ? hay : mix3(hay, canvas, 0.2))
}
let Y0 = 6.2
/** A board up to the bales from either side, for whoever has slipped off an ox: so far from their middle it begins, and there it ends. */
export const BOARD = { x: HAY.x + 0.1, from: HAY.half[2] + 6.3, to: HAY.half[2] - 0.2, wide: 3.4 }
function boardUp(s: Sink, solid = false): void {
  const flat = BOARD.from - BOARD.to, long = Math.hypot(flat, HAY.top + 0.04)
  for (const k of sides) {
    const f = turned([BOARD.x, Y0 - 0.02, HAY.z + k * BOARD.from], (k * Math.PI) / 2, 0, Math.atan2(HAY.top + 0.04, flat))
    if (solid) gangwaySolid(s, f, long, BOARD.wide)
    else gangway(s, f, long, BOARD.wide)
  }
}
/** So many metres of the platform lie in the top of the hill. */
const OUT = 7

// ---- where one looks from

const from = (off: V3, aim: V3, wide = 0.9) => (s: State): Eye => ({ at: add(s.ride.at, off), aim: add(s.ride.at, aim), up: [0, 1, 0], wide, on: add(s.ride.at, [0, 1.8, 0]) })
/** On the tower one looks past him first, at everybody he came by, and he bows to them: Greg is where he faces, and behind him are the eight, the train and its hill. Then he turns to whoever looks. */
const BACK = atIn(towerFrame, [1.5, TOWER.top + 4.4, -10]), OVER = atIn(towerFrame, [-6.5, TOWER.top + 1.1, 1.5]), CROWD: V3 = [-210, 8, 65]
const FRONT = atIn(towerFrame, [-9.4, TOWER.top + 4.2, -7.4])
/** Ticks after the last chord until the eye has gone round to his back; and when it begins to come round again, and how long that takes. */
const TURNS = { there: 50, back: 128, long: 60 }
const EYES = {
  /** All of it: the train that comes, the oxen, the town, and the tower at the end. */
  start: from([-12.5, 4.6, 9.5], [6.5, -0.4, -4.6], 0.92),
  /** Over their backs, along the row; and high over the town behind him, with the river ahead. */
  backs: (s: State): Eye | null => (s.ride.air > 24 ? from([6.5, 5, 10.5], [-3.6, -2.4, -8.4], 1.02)(s) : from([-7.4, 4.4, 5.8], [4.6, 0.8, -0.6])(s)),
  /** Over the wagon he has come from. */
  hay: from([-4.2, 5.8, 6.6], [5, -0.3, -1.6], 0.95),
  logs: from([-8.4, 4.1, -4.8], [5, 0.7, 1.2]),
  lift: from([-10.5, 5.5, -8.5], [1.5, 1.8, 1], 0.95),
  /** Past him the hill he set out from, the train, the eight at the trough, Greg and the six on him. And then he, the wheel over him, the town, and the mountain behind all of it. */
  top(s: State): Eye {
    const t = s.tick - (line$(s)?.won || s.tick), u = 1 - smooth(t / TURNS.there) + smooth((t - TURNS.back) / TURNS.long), o = rim.o
    const far = (p: V3): number => Math.hypot(p[0] - o[0], p[2] - o[2]), way = (p: V3): number => Math.atan2(p[2] - o[2], p[0] - o[0])
    // Round the tower and not through it.
    const [r, a, y] = [lerp(far(BACK), far(FRONT), u), lerp(way(BACK), way(FRONT), u), lerp(BACK[1], FRONT[1], u)]
    return { at: [o[0] + Math.cos(a) * r, y, o[2] + Math.sin(a) * r], aim: mix3(OVER, atIn(towerFrame, [0.7, TOWER.top + 2, 0.4]), u), up: [0, 1, 0], wide: 0.9, on: add(s.ride.at, [0, 1.8, 0]) }
  },
}

// ---- all of it

/** Which of the wagons is nearest to the end of the platform, and how far from it its middle is. */
const nearest = (t: Train): readonly [k: number, far: number] => [0, 1, 2].map((k) => [k, Math.hypot(t.f[k + 1]!.o[0] - HILL.x, t.f[k + 1]!.o[2] - HILL.z - TRACK.rz)] as const).reduce((a, b) => (b[1] < a[1] ? b : a))
/** One stands under it. */
const under = (s: State): boolean => {
  const t = train(s)
  return !!t?.f.length && Math.abs(t.v) < 0.6 && nearest(t)[1] < 1.3
}
/** The strip along the platform, and down onto the roof as far as it has rolled out. */
function overPlatform(s: State, f: Frame, long: number, out: number): V3[] {
  const lies = onTop(f, [[OUT + 0.3, 0.5], [OUT + 5, 0.35], [long - 5, 0.55], [long - 1.5, 0.1]], 0.02), t = train(s)
  if (out < 0.02 || !t?.f.length) return lies
  const [k] = nearest(t), edge = atIn(f, [long, 0.02, 0]), over = atIn(t.f[k + 1]!, [0, roofOf(t.sag[k]! * 0.8) + 0.14, 0])
  return out < 0.5 ? [...lies, mix3(lies.at(-1)!, edge, out * 2)] : [...lies, edge, mix3(edge, over, out * 2 - 1)]
}
/** Gravel lies on none of these: he rolls as he likes. */
const FREE = 99
export const jetty = JETTY[0]
function pier(s: Sink, solid = false): void {
  const [a, b] = JETTY, flat = Math.hypot(b[0] - a[0], b[2] - a[2]), long = Math.hypot(flat, b[1] - a[1])
  const f = turned(a, Math.atan2(a[2] - b[2], b[0] - a[0]), 0, Math.atan2(b[1] - a[1], flat))
  // Nobody swims in between its legs: whoever did had his cheese in the planks for the whole length of it (2026-12-31).
  if (solid) return box(s, at(f, [long / 2, -1.8, 0]), [long / 2 + 0.12, 1.8, JETTY_WIDE / 2], white)
  gangway(s, f, long, JETTY_WIDE)
  // One sees why: boards along its legs, for the boats.
  for (const [y, tone] of [[-0.62, 1], [-1.12, 0.86]] as const) {
    for (const z of sides) box(s, at(f, [long / 2 + 1.6, y, 1.6 * z], 0, 0, 0.004 * z), [long / 2 - 1.5, 0.2, 0.06], mix3(oak, wheat, tone - 0.6), STUFF.wood)
    box(s, at(f, [long - 0.05, y - 0.03, 0], 0, 0.01), [0.06, 0.2, 1.58], mix3(oak, wheat, tone - 0.55), STUFF.wood)
  }
  for (const x of [5, 10, long - 0.4]) for (const z of sides) rod(s, WORLD, atIn(f, [x, 0.5, 1.55 * z]), atIn(f, [x, -3.4, 1.65 * z]), 0.15, oak, 6)
}
const room = (f: Frame, half: V3): Room => ({ f, half })
export function theLine(site: Site): void {
  Y0 = site.land(HAY.x, HAY.z)
  const high = site.land(HILL.x, HILL.z + TRACK.rz) + WAGON.roof + 0.9
  const [z0, z1] = [HILL.z + 2.5, HILL.z + TRACK.rz - 1.1]
  const start = site.land(HILL.x, z0) + 0.1
  const plank = turned([HILL.x, start, z0], -Math.PI / 2, 0, Math.atan2(high - start, z1 - z0)), long = Math.hypot(z1 - z0, high - start)
  const hay = turned([HAY.x, Y0 + HAY.top, HAY.z], 0)
  site.draw(bales, { seen: 260 })
  site.draw(boardUp, { seen: 260 })
  site.draw((s) => boardUp(s, true), { solid: 'only', floor: 'wood' })
  site.draw((s) => box(s, at(hay, [0, -HAY.half[1], 0]), HAY.half, white), { solid: 'only', floor: 'cloth' })
  site.draw(waterTower, { seen: 600 })
  site.put(struts, TOWER.at[0], TOWER.at[2], { yaw: TOWER.yaw, y: TOWER.at[1], abs: true })
  site.draw(towerSolid, { solid: 'only', floor: 'wood' })
  blanket(site, site.land(HILL.x, HILL.z + TRACK.rz + 7.6), atIn(plank, [long - 5, 0.1, 0]))
  site.draw(pier, { seen: 260 })
  site.draw((s) => pier(s, true), { solid: 'only', floor: 'wood' })
  // Whoever does not steer goes along the row.
  site.way({ id: 'trail.backs', pull: 2.6, points: [[HAY.x, Y0 + HAY.top, HAY.z], [ROW.x - 7 * ROW.gap, Y0 + OX.back, ROW.z], [ROW.x, Y0 + OX.back, ROW.z]] })
  site.way({ id: 'trail.logs', pull: 2.6, points: [RAFT.at, ...LOGS.map((l) => l.at), pad.o] })
  site.actor(river)
  site.actor(works)
  site.rail(LIFT)
  const top = Y0 + OX.back
  line(site, {
    id: 'trail', voice: 'trail', at: [-212, 6, 98], reach: 70, crowd: CROWD, faces: FRONT, mark: atIn(rim, [-0.2, 0, 1.3]),
    pieces: [
      { rooms: [room(at(plank, [(long + OUT) / 2, 0.5, 0]), [(long - OUT) / 2 + 0.4, 1, 1.9])], wide: 0.42, rind: (s, _w, out) => overPlatform(s, plank, long, out), leads: FREE, comes: under, rest: 7, on: () => atIn(plank, [long + 4, 0, 0]), eye: EYES.start },
      ...[0, 1, 2].map((k): Piece => ({ who: 'trail.train', of: (i) => i > k * 4 + 1 && i < k * 4 + 5, carries: (s) => train(s)?.f[k + 1] ?? null, wide: 0.3, rind: (s, _w, out) => (k < 2 ? roof(s, k) : overLast(s, hay, out)), over: (s) => onCanvas(s, k), leads: FREE, ...(k === 2 && { comes: halted }), on: (s) => (k < 2 ? roof(s, k + 1)?.[1] ?? null : halted(s) ? hay.o : null) })),
      { rooms: [room(at(hay, [0, 0.5, 0]), [HAY.half[0] + 0.3, 0.8, HAY.half[2] + 0.3])], wide: 0.42, rind: () => onTop(hay, [[-1.4, 0.1], [0, -0.1], [1.5, 0]], 0.02), leads: FREE, on: () => [ROW.x - 6 * ROW.gap, top, ROW.z], eye: EYES.hay },
      { who: 'trail.herd', of: (i) => i > 0, wide: 0.24, rind: (s) => backs(s), on: () => [ROW.x, top, ROW.z], eye: EYES.backs },
      { who: 'trail.logs', of: (i) => i === 3, again: true, wide: 0.42, rind: (s) => (riverOf(s) ? onTop(raftAt(riverOf(s)!), [[-3, 0.2], [0, -0.1], [3.1, 0]], RAFT.half[1] + 0.04) : null), on: (s) => (riverOf(s) ? logAt(riverOf(s)!, 0).f.o : null), eye: (s) => (s.ride.air > 24 ? EYES.backs(s) : EYES.logs(s)) },
      { who: 'trail.logs', of: (i) => i < 3, wide: 0.16, rind: (s) => (riverOf(s) ? LOGS.flatMap((l, i) => onTop(logAt(riverOf(s)!, i).f, [[-l.long + 0.3, 0], [l.long - 0.3, 0]], 0.07)) : null), on: (s) => next(s), eye: (s) => (s.rail ? EYES.lift(s) : EYES.logs(s)) },
      { rooms: [room(at(rim, [0, 0.6, 0]), [RIM + 0.3, 0.9, RIM + 0.3])], wide: 0.42, rind: () => onTop(rim, [[-2.6, 0], [-0.8, 0.1], [0.7, -0.1]], 0.01), eye: EYES.top },
    ],
    step(s, _w, me) {
      const r = s.ride
      // What lies on the raft is for whoever comes flying: straw, a metre deep.
      if (me.on === AT.raft && !r.air && !s.fall && riverOf(s)) {
        if (s.tick - me.came < 40) Object.assign(r, { v: r.v * 0.7, side: r.side * 0.7 })
        if (!s.input.drive) hollow(s, raftAt(riverOf(s)!), raftAt(riverOf(s)!).o, 0.4)
        // Two of its logs lie a little lower: they lead to where it goes on.
        else if (r.at[0] > RAFT.at[0] - 1.4) groove(s, [0, 0, 1], r.at[2] - logAt(riverOf(s)!, 0).f.o[2], 1.4)
      }
      // The platform is worn in the middle: many have waited here.
      if (me.on === 0 && !r.air && !s.fall && s.input.drive) groove(s, [1, 0, 0], r.at[0] - HILL.x, 0.5)
      if (me.on !== AT.hay || r.air || s.fall) return
      // Hay takes the run out of whoever falls onto it.
      if (Math.abs(r.v) > 1.5 && s.tick - me.came < 26) r.v *= 0.88
      if (!s.input.drive) hollow(s, hay, hay.o, 0.5)
      // Towards the oxen it is trodden down in the middle.
      else if (r.at[0] > HAY.x - 0.4) groove(s, [0, 0, 1], r.at[2] - HAY.z, 0.7)
    },
    won,
    // Nailed to the tank under his feet, on the side from which one looks at him then.
    time: turned(atIn(towerFrame, [-0.786 * (RIM + 0.12), TOWER.top - 0.75, -0.619 * (RIM + 0.12)]), TOWER.yaw + Math.atan2(-0.786, -0.619)),
    // Off the raft or a log by the jetty, off an ox by one of the boards to the hay.
    back(s) {
      worn(s, ...JETTY, JETTY_WIDE)
      for (const k of sides) worn(s, [BOARD.x, Y0, HAY.z + k * BOARD.from], [BOARD.x, Y0 + HAY.top, HAY.z + k * BOARD.to], BOARD.wide)
    },
  })
}
const riverOf = (s: State): RiverMe | undefined => s.cast['trail.logs'] as RiverMe | undefined
interface Train { v: number; f: Frame[]; sag: number[]; on: number }
const train = (s: State): Train | undefined => s.cast['trail.train'] as Train | undefined
export const halted = (s: State): boolean => {
  const t = train(s), f = t?.f[3]
  return !!t && !!f && t.v < 0.6 && Math.hypot(f.o[0] - HALT_AT[0], f.o[2] - HALT_AT[2]) < 1.6
}
/** Along the top of a wagon's canvas. */
export const roof = (s: State, k: number): V3[] | null => {
  const t = train(s), f = t?.f[k + 1]
  return f ? onTop(f, [[WAGON.long - 0.7, 0], [0, 0.1], [-WAGON.long + 0.8, 0]], roofOf(t!.sag[k]! * 0.8) + 0.16) : null
}
/** A point of the strip, down onto the canvas: beyond that it hangs over to wherever it goes on. */
function onCanvas(s: State, k: number): ((p: V3) => V3) | null {
  const t = train(s), f = t?.f[k + 1]
  if (!f) return null
  const sag = t!.sag[k]! * 0.8
  return (p) => {
    const d = sub(p, f.o), [x, y, z] = [dot(d, f.x), dot(d, f.y), dot(d, f.z)], on = canvasAt(sag, x, z) + 0.012
    return Math.abs(x) > WAGON.long || Math.abs(z) > 1.5 || y < on - 1 || y > on + 0.7 ? p : add(p, f.y, on - y)
  }
}
/** Along the last one to a little beyond its middle, where he lies while they drive; and where it stands beside the hay, down its side onto that. */
function overLast(s: State, hay: Frame, out: number): V3[] | null {
  const t = train(s), f = t?.f[3]
  if (!f) return null
  const y = roofOf(t!.sag[2]! * 0.8) + 0.16, lies = onTop(f, [[WAGON.long - 0.7, 0], [0, 0.1], [-1.5, 0]], y)
  if (out < 0.02) return lies
  const over = atIn(hay, [-1.2, 0.04, 0]), k = Math.sign(dot(sub(over, f.o), f.z)), edge = atIn(f, [-1.7, y - 0.15, 0.95 * k])
  return out < 0.5 ? [...lies, mix3(lies.at(-1)!, edge, out * 2)] : [...lies, edge, mix3(edge, over, out * 2 - 1)]
}
const backs = (s: State): V3[] => {
  const h = s.cast['trail.herd'] as { y: number; oxen: { sink: number; up?: number }[] } | undefined
  return Array.from({ length: ROW.n }, (_, i): V3 => {
    const k = ROW.n - 1 - i, o = h?.oxen[k]
    return [ROW.x - k * ROW.gap, (h?.y ?? Y0) + OX.back + 0.06 - (o?.sink ?? 0) + (o?.up ?? 0), ROW.z]
  })
}
/** The end of the log he is on, and what comes after it. */
export function next(s: State): V3 | null {
  const r = riverOf(s)
  if (!r) return null
  const ahead = [...LOGS.map((_, i) => logAt(r, i).f.o), pad.o]
  return ahead.find((p) => p[0] - s.ride.at[0] > 3.4) ?? pad.o
}
export { BLANKET, quiet, riverOf }

/** Everybody turns to him, and he bows. */
function won(s: State, _w: World, t: number): void {
  const herd = s.cast['trail.herd'] as { alert: number; y: number } | undefined, greg = s.cast['trail.tower'] as { alert: number; moo: number } | undefined, driver = s.cast['trail.train'] as { wakes: number } | undefined
  if (t !== 8 && t !== 70) return
  if (herd) herd.alert = s.tick
  if (greg) Object.assign(greg, { alert: s.tick, moo: s.tick })
  if (driver) driver.wakes = s.tick
}
