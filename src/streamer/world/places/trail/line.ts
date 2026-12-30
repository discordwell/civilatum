import { add, along, atIn, box, clamp, hex, mix3, smooth, sub, tube, turned, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { gold, honey, ink, lathe, line as rod, oak, puff, sides, white } from '../../../roll/props/kit'
import { line, lineOf, onTop, playing, type LineMe, type Piece, type Room } from '../../isle/lines'
import { hollow } from '../../isle/lines/soft'
import { flies, quiet, spring, throwTo, type Thrown } from '../../isle/lines/spring'
import { say } from '../../ride'
import { STUFF, type Actor, type Body, type Eye, type Rail, type Site, type State, type World } from '../../types'
import { at, part, put } from './bake'
import { HILL, TRACK } from './ground'
import { OX } from './oxen'
import { HATS, peg } from './pegs'
import { gangway, gangwaySolid, roofOf, WAGON } from './river'
import { canvas } from './town'
import { words } from './words'

// Do not touch the ground, from the hill of daisies to the water tower: off the platform onto the wagon train, from roof to roof while it
// goes round the hill; over a few bales onto the backs of the eight at the trough; the last of them gets up, and he flies over the
// whole town onto a raft; along three logs that will not lie still, past Greg; and up the tower with the bucket. The first who gets there
// has got the wheel on it to turn.

const DT = 1 / 60
/** Which piece is which, counted from 0: three wagons after the platform. */
const AT = { last: 3, hay: 4, oxen: 5, raft: 6, tower: 8 }
export const line$ = (s: State): LineMe | undefined => lineOf(s, 'trail')

// ---- the train

/** The bales beside the track, at the end of the row of oxen; and the track where the last wagon stands beside them. */
export const HAY = { x: -213, z: 112, top: 2.35, half: [1.75, 1.15, 2.6] as V3 }
export const HALT_AT: V3 = [-217.4, 6.2, HAY.z]
const RIDE = 8
/** What the train does for whoever is on the line: which wagon it offers him under the platform, and how fast it goes with him to the bales. Null when it is none of
 * its business. `gap`: metres until the last wagon stands beside them. */
export function drives(s: State, on: number, v: number, gap: number, long: number): number | null {
  const l = line$(s)
  if (!playing(l)) return null
  // While he is in the air between two roofs it does not brake.
  if (on < 0) return l!.on > 0 && l!.on <= AT.last ? v : null
  return gap < 0.35 || gap > long - 1.5 ? 0 : Math.min(RIDE, 0.3 + Math.sqrt(3.2 * gap))
}
export const onLine = (s: State): boolean => playing(line$(s))
export const justCame = (s: State): boolean => s.tick - (line$(s)?.came ?? -999) < 34
/** He is still on the platform. */
export const line0 = (s: State): boolean => line$(s)?.on === 0
/** Which of the three he wants to jump to. */
export const nextRoof = (s: State): number => Math.min(2, line$(s)?.on ?? 0)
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
/** Where he comes down: on a raft off the beach. A jetty goes out to it, for whoever has fallen into the river and wants to go on from here. */
export const RAFT = { at: [-222.5, 0.62, 58.4] as V3, yaw: 0.06, half: [3.4, 0.3, 2.7] as V3 }
const FLING = { over: 15, waits: 16 }
/** The first of the row has had enough: he gets up. `up`: the tick at which he began to. */
export interface GetsUp { up: number; way: Thrown }
export function flings(me: GetsUp, s: State, y: number): void {
  if (flies(me.way, s)) return
  const r = s.ride, l = line$(s)
  const on = playing(l) && l!.on === AT.oxen && !s.fall && !r.air && Math.abs(r.at[0] - ROW.x) < 1.15 && Math.abs(r.at[2] - ROW.z) < 1.6 && r.at[1] > y + 1.6
  if (!on) return void (me.up = s.tick - me.up < 60 ? me.up : 0)
  if (!me.up) {
    me.up = s.tick
    say(s, 'moo', 2, [ROW.x, y + 3, ROW.z + 2], 0, 'back')
  }
  // He stays where he is for as long as it takes to breathe in.
  r.v *= 0.8
  if (s.tick - me.up < FLING.waits) return
  throwTo(me.way, s, RAFT.at, FLING.over, RAFT.yaw)
  say(s, 'boing', 4, r.at, 1)
}
/** So much higher than he stands he is then. */
export const rises = (me: GetsUp, tick: number): number | null => (!me.up ? null : me.way.go ? 0.9 * Math.max(0, 1 - (tick - me.up - FLING.waits) / 50) : -0.32 * Math.min(1, (tick - me.up) / 10))

// ---- a blanket

/** Four of them hold it, beyond the track: whoever has fallen between two wagons is thrown back up onto the platform. */
const BLANKET = { at: [HILL.x, 0, HILL.z + TRACK.rz + 7.6] as V3, r: 2.3, high: 0.36 }
function blanket(site: Site, y: number, to: V3): void {
  const o: V3 = [BLANKET.at[0], y, BLANKET.at[2]], { r, high } = BLANKET
  site.actor(spring({ id: 'trail.blanket', at: o, r, high, to, over: 3, face: -Math.PI / 2,
    draw(s, dip, t, shot) {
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
      const far = Math.hypot(o[0] - shot.at[0], o[2] - shot.at[2]) > 60
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2, q = atIn(turned(o, 0), [Math.cos(a + Math.PI / 4) * (r * 1.4 + 0.42), 0, Math.sin(a + Math.PI / 4) * (r * 1.4 + 0.42)])
        const pull = Math.max(0, dip) * 0.12
        peg(s, turned([q[0], q[1] + 0.05 * Math.abs(Math.sin(t * 2.4 + i * 1.7)), q[2]], Math.atan2(q[2] - o[2], o[0] - q[0])), { colour: i + 1, hat: HATS[(i * 2 + 1) % 8]!, squash: pull }, far)
      }
    } }))
}

// ---- the river

/** Three logs up the river, past Greg, end to end but not quite: middle, the way they lie, half their length, and how far and how fast each swings. */
const LOGS: readonly { at: V3; yaw: number; long: number; swings: number; beat: number }[] = [
  { at: [-213.8, 0.72, 58.3], yaw: 0.03, long: 4.7, swings: 0.25, beat: 0.6 },
  { at: [-203.2, 0.72, 58.4], yaw: -0.05, long: 4.6, swings: 0.45, beat: 0.74 },
  { at: [-192.9, 0.72, 57.9], yaw: 0.1, long: 4.3, swings: 0.35, beat: 0.66 },
]
const WIDE = 0.84
interface RiverMe { t: number; load: number[]; turn: number[] }
const logAt = (me: RiverMe, i: number): { f: Frame; v: V3 } => {
  const { at: o, yaw, swings, beat } = LOGS[i]!
  const a = me.t * DT * beat + i * 2.1
  const f = turned(o, yaw)
  const k = swings * Math.sin(a), dv = swings * Math.cos(a) * beat
  return { f: turned([o[0] + f.z[0] * k, o[1] + 0.07 * Math.sin(me.t * 0.05 + i) - 0.16 * (me.load[i] ?? 0), o[2] + f.z[2] * k], yaw + 0.03 * Math.sin(a * 1.3)), v: [f.z[0] * dv, 0, f.z[2] * dv] }
}
const raftAt = (me: RiverMe): Frame => turned([RAFT.at[0], RAFT.at[1] - RAFT.half[1] - 0.02 + 0.06 * Math.sin(me.t * 0.04) - 0.1 * (me.load[3] ?? 0), RAFT.at[2]], RAFT.yaw, 0.012 * Math.sin(me.t * 0.031), 0.012 * Math.sin(me.t * 0.027))
const river: Actor<RiverMe> = {
  id: 'trail.logs', at: [-200, 0, 57], wakes: 110, seen: 260,
  begin: () => ({ t: 0, load: [0, 0, 0, 0], turn: [0, 0, 0] }),
  step(me, s) {
    me.t = s.tick
    const r = s.ride, on = !s.fall && !r.air
    for (let i = 0; i < 4; i++) {
      const f = i < 3 ? logAt(me, i).f : raftAt(me)
      const [dx, dz] = [r.at[0] - f.o[0], r.at[2] - f.o[2]]
      const a = Math.abs(dx * f.x[0] + dz * f.x[2]), b = Math.abs(dx * f.z[0] + dz * f.z[2])
      const mine = on && r.at[1] > f.o[1] - 0.4 && r.at[1] < f.o[1] + 1.4 && a < (i < 3 ? LOGS[i]!.long : RAFT.half[0]) + 0.3 && b < (i < 3 ? 1 : RAFT.half[2])
      if (mine && me.load[i]! < 0.15) say(s, 'splash', 1, [r.at[0], 0.3, r.at[2]], 0.25)
      me.load[i]! += ((mine ? 1 : 0) - me.load[i]!) * 0.12
      if (i < 3) me.turn[i]! += (mine ? 0.6 * Math.sin(me.t * 0.05) : 0.25 * Math.sin(me.t * 0.012 + i)) * DT
    }
  },
  body(me) {
    const { half } = RAFT
    return [...LOGS.map(({ long }, i): Body => {
      const { f, v } = logAt(me, i)
      return { shape: 'box', f: at(f, [0, -0.35, 0]), half: [long, 0.4, WIDE], floor: 'wood', v }
    }), { shape: 'box', f: raftAt(me), half, floor: 'wood' }]
  },
  draw(me, s) {
    LOGS.forEach(({ long }, i) => {
      const { f } = logAt(me, i)
      put(s, part(`river log ${i}`, (k) => log(k, long)), at(at(f, [0, -0.9, 0]), [0, 0, 0], 0, me.turn[i]!))
    })
    put(s, part('raft', raft), raftAt(me))
  },
}
const bark = hex(0x8a4f33), cut = hex(0xf0c07c)
/** Along x, round, with rings at both ends and the stubs of two branches. */
function log(s: Sink, long: number): void {
  const n = 9
  tube(s, along(Array.from({ length: n }, (_, i): V3 => [-long + (2 * long * i) / (n - 1), 0.03 * Math.sin(i * 2.4), 0]), (u) => 0.95 + 0.03 * Math.sin(u * 17), [0, 0, 1]), { c: bark, segs: 11, stuff: STUFF.matt, caps: false })
  for (const x of sides) for (const [r, c, d] of [[0.95, cut, 0], [0.66, mix3(cut, bark, 0.35), 0.006], [0.55, cut, 0.012], [0.18, mix3(cut, bark, 0.4), 0.018]] as const) lathe(s, at(WORLD, [x * long, 0, 0], 0, 0, x * -Math.PI / 2), [[d, r], [d + 0.004, r]], c, 12, 0, 'top')
  rod(s, WORLD, [long * 0.4, 0.2, 0.8], [long * 0.46, 0.3, 1.25], 0.13, bark, 6)
  rod(s, WORLD, [-long * 0.5, 0.1, -0.8], [-long * 0.54, 0.12, -1.2], 0.1, bark, 6)
  // Where it has lost its bark it is pale.
  for (const [x, a] of [[-1.4, 0.4], [1.9, 2.6], [0.2, 4.4]] as const) box(s, at(at(WORLD, [x, 0, 0], 0, a), [0, 0.965, 0]), [0.7, 0.012, 0.18], cut, 0)
}
function raft(s: Sink): void {
  const { half } = RAFT, n = 6
  for (let i = 0; i < n; i++) {
    const z = -half[2] + ((i + 0.5) * 2 * half[2]) / n, long = half[0] + 0.18 * Math.sin(i * 7)
    tube(s, along([[-long, -0.12, z], [0, -0.1 + 0.02 * Math.sin(i * 3), z], [long, -0.12, z]], () => 0.42, [0, 0, 1]), { c: i % 2 ? bark : mix3(bark, honey, 0.25), segs: 9, caps: true })
    for (const x of sides) lathe(s, at(WORLD, [x * long, -0.12, z], 0, 0, x * -Math.PI / 2), [[0.01, 0.36], [0.014, 0.36]], cut, 10, 0, 'top')
  }
  // Straw, for soft landings.
  for (let i = 0; i < 46; i++) box(s, at(WORLD, [2.3 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 46), 0.29 + 0.03 * (i % 3), 1.9 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 46)], i * 1.3, 0.1 * Math.sin(i)), [0.62, 0.03, 0.12], mix3(hex(0xf0b63e), canvas, (i * 7) % 10 / 22), 0)
  for (const x of [-2.9, 2.9]) box(s, at(WORLD, [x, 0.27, 0], 0.03 * x), [0.16, 0.06, half[2] - 0.1], honey, STUFF.wood)
}

// ---- the tower

/** It stands with its feet in the river, between the town and the bridge of the ring road. In its own frame x is the way he comes. */
export const TOWER = { at: [-181.2, 0, 57] as V3, yaw: 0.04, deck: 0.62, top: 11.2, tank: 3.1 }
export const towerFrame: Frame = turned(TOWER.at, TOWER.yaw)
const LIFT_X = -4.1
/** Up its near side goes a bucket for one. */
export const LIFT: Rail = { id: 'trail.lift', kind: 'lift', points: [[LIFT_X, TOWER.deck, 0], [LIFT_X, TOWER.deck + 3, 0], [LIFT_X, TOWER.top - 1.5, 0], [LIFT_X + 0.5, TOWER.top - 0.1, 0], [LIFT_X + 1.6, TOWER.top + 0.12, 0]].map((p) => atIn(towerFrame, p as unknown as V3)), reach: 1.25, push: 4.4, speed: 0.2 }
const PAD = { x: LIFT_X - 0.3, half: [1.7, 0.12, 1.9] as V3 }
const pad = at(towerFrame, [PAD.x, TOWER.deck, 0])
const rim = at(towerFrame, [0, TOWER.top, 0])
const RIM = 3.1

function waterTower(s: Sink): void {
  const f = towerFrame, tin = hex(0xc9a37a)
  const legs: readonly V3[] = [[-2.3, 0, -2.3], [2.3, 0, -2.3], [2.3, 0, 2.3], [-2.3, 0, 2.3]]
  for (const [x, , z] of legs) rod(s, f, [x * 1.35, -3.4, z * 1.35], [x * 0.9, 7.2, z * 0.9], 0.2, oak, 7)
  for (let i = 0; i < 4; i++) for (const [y0, y1] of [[1.2, 4], [4.2, 6.9]] as const) {
    const [a, b] = [legs[i]!, legs[(i + 1) % 4]!]
    const k = (y: number) => 1.35 - (0.45 * (y + 3.4)) / 10.6
    rod(s, f, [a[0] * k(y0), y0, a[2] * k(y0)], [b[0] * k(y1), y1, b[2] * k(y1)], 0.08, oak, 5)
    rod(s, f, [b[0] * k(y0), y0, b[2] * k(y0)], [a[0] * k(y1), y1, a[2] * k(y1)], 0.08, oak, 5)
  }
  for (const z of [-1.7, -0.6, 0.6, 1.7]) box(s, at(f, [0, 7.2, z]), [2.7, 0.16, 0.16], oak, STUFF.wood)
  // The tank: staves and three hoops, and a lid of boards one can stand on.
  const staves = 22
  for (let i = 0; i < staves; i++) {
    const g = at(f, [0, 0, 0], (i / staves) * 6.2832)
    box(s, at(g, [TOWER.tank - 0.18, 9.15, 0]), [0.1, 1.85, 0.43], mix3(tin, i % 2 ? oak : honey, i % 3 ? 0.18 : 0.34), STUFF.matt)
  }
  for (const y of [7.8, 9.2, 10.6]) lathe(s, at(f, [0, y, 0]), [[0, TOWER.tank], [0.16, TOWER.tank]], hex(0x4a5570), 22, 1, 'none')
  for (let i = 0; i < 7; i++) {
    const z = -RIM + ((i + 0.5) * 2 * RIM) / 7
    box(s, at(f, [0, TOWER.top - 0.09, z]), [Math.sqrt(Math.max(0.6, RIM * RIM - z * z)) + 0.25, 0.09, RIM / 7 - 0.02], mix3(honey, canvas, (i * 3) % 5 / 9), STUFF.wood)
  }
  // The deck he comes to, and the arm the bucket hangs from.
  for (let i = 0; i < 5; i++) box(s, at(pad, [-PAD.half[0] + ((i + 0.5) * 2 * PAD.half[0]) / 5, -0.09, 0]), [PAD.half[0] / 5 - 0.02, 0.09, PAD.half[2]], i % 2 ? honey : mix3(honey, canvas, 0.3), STUFF.wood)
  for (const z of sides) rod(s, pad, [-1.3, -0.1, 1.5 * z], [-1.3, -3.6, 1.6 * z], 0.14, oak, 6)
  rod(s, f, [-1.2, TOWER.top, 2.5], [-1.2, TOWER.top + 4.4, 2.5], 0.12, oak, 6)
  rod(s, f, [-1.2, TOWER.top + 4.2, 2.5], [LIFT_X, TOWER.top + 4.5, 0.9], 0.1, oak, 6)
  // Its name, where one reads it from the hill and from the street.
  for (const a of [-2.4, 0.2, -1.2]) {
    const g = at(f, [0, 9.2, 0], a)
    box(s, at(g, [TOWER.tank + 0.03, 0, 0]), [0.06, 0.62, 1.75], canvas, STUFF.matt)
    words(s, at(at(g, [TOWER.tank + 0.11, 0, 0]), [0, 0, 0], Math.PI / 2), 'WATER', { high: 0.95, colour: ink, wide: 3.1 })
  }
  // The mast of the wheel.
  const m = at(f, [1.9, TOWER.top, -1.5])
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [0, 0.6]] as const) rod(s, m, [x, 0, z], [0, 4.6, 0], 0.07, oak, 5)
}
function towerSolid(s: Sink): void {
  box(s, at(towerFrame, [0, TOWER.top - 0.1, 0]), [RIM, 0.1, 2.5], white)
  box(s, at(towerFrame, [0, TOWER.top - 0.1, 0]), [2.4, 0.1, RIM], white)
  box(s, at(towerFrame, [0, 9.1, 0]), [2.3, 1.7, 2.3], white)
  box(s, at(pad, [0, -0.12, 0]), PAD.half, white)
}
/** The wind wheel with its vane; it has stood still for as long as anybody can remember. */
function vane(s: Sink, turn: number, flag: number, t: number): void {
  const m = at(towerFrame, [1.9, TOWER.top + 4.6, -1.5], 0.9)
  rod(s, m, [-1.9, 0, 0], [0.7, 0, 0], 0.08, oak, 5)
  box(s, at(m, [-2.2, 0.05, 0]), [0.55, 0.42, 0.03], hex(0xb5432f), 0)
  const hub = at(m, [0.72, 0, 0], 0, turn)
  puff(s, hub, [0.2, 0.2, 0.2], gold, 8, 1)
  const n = 12
  for (let i = 0; i < n; i++) {
    const g = at(hub, [0, 0, 0], 0, (i / n) * 6.2832)
    const p = (y: number, z: number, x: number): V3 => atIn(g, [x, y, z])
    s.quad(p(0.35, -0.08, 0), p(0.35, 0.1, 0.06), p(1.75, 0.36, 0.16), p(1.75, -0.2, -0.02), g.x, i % 3 ? canvas : hex(0xd8302a), 0)
    s.quad(p(0.35, 0.1, 0.055), p(0.35, -0.08, -0.005), p(1.75, -0.2, -0.025), p(1.75, 0.36, 0.155), [-g.x[0], -g.x[1], -g.x[2]], i % 3 ? canvas : hex(0xd8302a), 0)
  }
  if (flag < 0.02) return
  // A long red rag on the mast, as long as the street is wide.
  const wave = (u: number): V3 => atIn(m, [-0.1 - u * 5.4 * flag, 1.5 - 0.5 * u * u + 0.24 * u * Math.sin(u * 7 - t * 5), 0.4 * u * Math.sin(u * 5 - t * 4)])
  rod(s, m, [0, 0, 0], [0, 2.1, 0], 0.05, oak, 5)
  for (let i = 0; i < 9; i++) {
    const [a, b] = [wave(i / 9), wave((i + 1) / 9)]
    const w = (k: number): number => 0.55 * (1 - 0.75 * (k / 9))
    const up = (p: V3, k: number): V3 => [p[0], p[1] + k, p[2]]
    const c: RGB = i % 2 ? hex(0xd8302a) : hex(0xf2c14a)
    const nrm = unit([-(b[2] - a[2]), 0, b[0] - a[0]])
    s.quad(up(a, -w(i)), up(b, -w(i + 1)), up(b, w(i + 1)), up(a, w(i)), nrm, c, STUFF.cloth)
    s.quad(up(a, w(i)), up(b, w(i + 1)), up(b, -w(i + 1)), up(a, -w(i)), [-nrm[0], 0, -nrm[2]], c, STUFF.cloth)
  }
}
/** What stands on the tower and moves: the wheel; the bucket on its rope, that is where he is. */
const works: Actor<{ turn: number; v: number; high: number }> = {
  id: 'trail.vane', at: TOWER.at, wakes: 170, seen: 420,
  begin: () => ({ turn: 0.3, v: 0, high: 0 }),
  step(me, s) {
    const l = line$(s)
    me.v += ((l?.done ? 2.6 + 0.8 * Math.sin(s.tick * 0.007) : 0) - me.v) * 0.008
    me.turn += me.v * DT
    const to = s.rail?.id === LIFT.id ? s.ride.at[1] - TOWER.deck : l?.on === AT.tower && !l.won ? TOWER.top - TOWER.deck : 0
    me.high += clamp(to - me.high, -0.05, 0.12)
  },
  draw(me, s, st) {
    const l = line$(st)
    vane(s, me.turn, l?.done ? smooth((st.tick - l.done) / 90) : 0, st.tick / 60)
    const b = at(towerFrame, [LIFT_X, TOWER.deck + Math.min(me.high, TOWER.top - TOWER.deck - 0.35), 0])
    box(s, at(b, [0, -0.05, 0]), [0.85, 0.06, 0.8], hex(0xb5432f), STUFF.wood)
    for (const x of sides) for (const z of sides) rod(s, b, [0.75 * x, 0, 0.7 * z], [0.1 * x, 4.4, 0.1 * z + 0.5], 0.03, canvas, 4)
    rod(s, WORLD, atIn(b, [0, 4.4, 0.5]), atIn(towerFrame, [LIFT_X, TOWER.top + 4.5, 0.9]), 0.035, canvas, 4)
    // Two who live up there now, and play.
    if (l?.done) for (const [i, x, z] of [[2, 0.6, 2.2], [5, 1.9, 1.3]] as const) {
      const hop = Math.abs(Math.sin(st.tick * 0.11 + i)) * 0.25
      peg(s, turned(atIn(towerFrame, [x, TOWER.top + hop, z]), TOWER.yaw + 2.6 + 0.4 * Math.sin(st.tick * 0.03 + i)), { colour: i, hat: HATS[i]!, squash: hop < 0.04 ? 0.1 : -0.06 })
    }
  },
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
/** A board up to the bales, for whoever has slipped off an ox. */
export const BOARD = { x: HAY.x + 0.1, from: HAY.z + HAY.half[2] + 6.3, to: HAY.z + HAY.half[2] - 0.2, wide: 2.4 }
function boardUp(s: Sink, solid = false): void {
  const flat = BOARD.from - BOARD.to, f = turned([BOARD.x, Y0 - 0.02, BOARD.from], Math.PI / 2, 0, Math.atan2(HAY.top + 0.04, flat)), long = Math.hypot(flat, HAY.top + 0.04)
  if (solid) gangwaySolid(s, f, long, BOARD.wide)
  else gangway(s, f, long, BOARD.wide)
}
/** So many metres of the platform lie in the top of the hill. */
const OUT = 7

// ---- where one looks from

const from = (off: V3, aim: V3, wide = 0.9) => (s: State): Eye => ({ at: add(s.ride.at, off), aim: add(s.ride.at, aim), up: [0, 1, 0], wide, on: add(s.ride.at, [0, 1.8, 0]) })
const EYES = {
  /** All of it: the train that comes, the oxen, the town, and the tower at the end. */
  start: from([-12.5, 4.6, 9.5], [6.5, -0.4, -4.6], 0.92),
  /** Over their backs, along the row; and high over the town behind him, with the river ahead. */
  backs: (s: State): Eye | null => (s.ride.air > 24 ? from([6.5, 5, 10.5], [-3.6, -2.4, -8.4], 1.02)(s) : from([-7.4, 4.4, 5.8], [4.6, 0.8, -0.6])(s)),
  logs: from([-8.4, 4.1, -4.8], [5, 0.7, 1.2]),
  lift: from([-10.5, 5.5, -8.5], [1.5, 1.8, 1], 0.95),
  /** He, the wheel over him, the town, and the mountain behind all of it. */
  top: (s: State): Eye => ({ at: atIn(towerFrame, [-9.4, TOWER.top + 4.2, -7.4]), aim: atIn(towerFrame, [0.7, TOWER.top + 2, 0.4]), up: [0, 1, 0], wide: 0.9, on: add(s.ride.at, [0, 1.8, 0]) }),
}

// ---- all of it

const JETTY: readonly [V3, V3] = [[-222.4, 1.75, 77.4], [-222.4, 0.72, 62.2]]
export const jetty = JETTY[0]
function pier(s: Sink, solid = false): void {
  const [a, b] = JETTY, flat = Math.hypot(b[0] - a[0], b[2] - a[2]), long = Math.hypot(flat, b[1] - a[1])
  const f = turned(a, Math.atan2(a[2] - b[2], b[0] - a[0]), 0, Math.atan2(b[1] - a[1], flat))
  if (solid) return gangwaySolid(s, f, long, 2.6)
  gangway(s, f, long, 2.6)
  for (const x of [5, 10, long - 0.4]) for (const z of sides) rod(s, WORLD, atIn(f, [x, 0.5, 1.15 * z]), atIn(f, [x, -3.4, 1.25 * z]), 0.15, oak, 6)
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
  site.draw(towerSolid, { solid: 'only', floor: 'wood' })
  blanket(site, site.land(HILL.x, HILL.z + TRACK.rz + 7.6), atIn(plank, [long - 5, 0.1, 0]))
  site.draw(pier, { seen: 260 })
  site.draw((s) => pier(s, true), { solid: 'only', floor: 'wood' })
  // Whoever does not steer goes along the row.
  site.way({ id: 'trail.backs', pull: 2.6, points: [[HAY.x, Y0 + HAY.top, HAY.z], [ROW.x - 7 * ROW.gap, Y0 + OX.back, ROW.z], [ROW.x, Y0 + OX.back, ROW.z]] })
  site.actor(river)
  site.actor(works)
  site.rail(LIFT)
  const top = Y0 + OX.back
  line(site, {
    id: 'trail', voice: 'trail', at: [-212, 6, 98], reach: 70,
    pieces: [
      { rooms: [room(at(plank, [(long + OUT) / 2, 0.5, 0]), [(long - OUT) / 2 + 0.4, 1, 1.9])], wide: 0.42, rind: () => onTop(plank, [[OUT + 0.3, 0.5], [OUT + 5, 0.35], [long - 5, 0.55], [long - 0.9, 0.4]], 0.02), on: () => atIn(plank, [long + 4, 0, 0]), eye: EYES.start },
      ...[0, 1, 2].map((k): Piece => ({ who: 'trail.train', of: (i) => i > k * 4 + 1 && i < k * 4 + 5, wide: 0.3, rind: (s) => roof(s, k), on: (s) => (k < 2 ? roof(s, k + 1)?.[1] ?? null : halted(s) ? hay.o : null) })),
      { rooms: [room(at(hay, [0, 0.5, 0]), [HAY.half[0] + 0.3, 0.8, HAY.half[2] + 0.3])], wide: 0.42, rind: () => onTop(hay, [[-1.4, 0.1], [0, -0.1], [1.5, 0]], 0.02), on: () => [ROW.x - 6 * ROW.gap, top, ROW.z] },
      { who: 'trail.herd', of: (i) => i > 0, wide: 0.24, rind: (s) => backs(s), on: () => [ROW.x, top, ROW.z], eye: EYES.backs },
      { who: 'trail.logs', of: (i) => i === 3, wide: 0.42, rind: (s) => (riverOf(s) ? onTop(raftAt(riverOf(s)!), [[-3, 0.2], [0, -0.1], [3.1, 0]], RAFT.half[1] + 0.04) : null), on: (s) => (riverOf(s) ? logAt(riverOf(s)!, 0).f.o : null), eye: (s) => (s.ride.air > 24 ? EYES.backs(s) : EYES.logs(s)) },
      { who: 'trail.logs', of: (i) => i < 3, wide: 0.16, rind: (s) => (riverOf(s) ? LOGS.flatMap((l, i) => onTop(logAt(riverOf(s)!, i).f, [[-l.long + 0.3, 0], [l.long - 0.3, 0]], 0.07)) : null), on: (s) => next(s), eye: (s) => (s.rail ? EYES.lift(s) : EYES.logs(s)) },
      { rooms: [room(at(rim, [0, 0.6, 0]), [RIM + 0.3, 0.9, RIM + 0.3])], wide: 0.42, rind: () => onTop(rim, [[-2.6, 0], [-0.8, 0.1], [0.7, -0.1]], 0.01), eye: EYES.top },
    ],
    step(s, _w, me) {
      const r = s.ride
      // What lies on the raft is for whoever comes flying: straw, a metre deep.
      if (me.on === AT.raft && !r.air && !s.fall && riverOf(s)) {
        if (s.tick - me.came < 40) Object.assign(r, { v: r.v * 0.7, side: r.side * 0.7 })
        if (!s.input.drive) hollow(s, raftAt(riverOf(s)!), raftAt(riverOf(s)!).o, 0.4)
      }
      if (me.on !== AT.hay || r.air || s.fall) return
      // Hay takes the run out of whoever falls onto it.
      if (Math.abs(r.v) > 1.5 && s.tick - me.came < 26) r.v *= 0.88
      if (!s.input.drive) hollow(s, hay, hay.o, 0.5)
    },
    won,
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
  return f ? onTop(f, [[WAGON.long - 0.7, 0], [0, 0.1], [-WAGON.long + 0.8, 0]], roofOf(t!.sag[k]! * 0.8) + 0.12) : null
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
export { BLANKET, quiet, pad, rim, logAt, raftAt, LOGS, riverOf }

/** Everybody turns to him, and he bows. */
function won(s: State, _w: World, t: number): void {
  if (t === 26) s.act = { kind: 'bow', tick: s.tick }
  if (t === 110 && s.act?.kind === 'bow') s.act = null
  const herd = s.cast['trail.herd'] as { alert: number; y: number } | undefined, greg = s.cast['trail.tower'] as { alert: number; moo: number } | undefined, driver = s.cast['trail.train'] as { wakes: number } | undefined
  if (t !== 8) return
  if (herd) herd.alert = s.tick
  if (greg) Object.assign(greg, { alert: s.tick, moo: s.tick })
  if (driver) driver.wakes = s.tick
}
