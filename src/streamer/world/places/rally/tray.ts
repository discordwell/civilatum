import { add, box, mul, Sink, stamp, turned, within, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { block, lathe, metal, tyreBlack, white } from '../../../roll/props/kit'
import { find } from '../../isle/finds'
import { hatOf } from '../../hero/hats'
import { clamp } from '../../land/noise'
import { say } from '../../ride/moments'
import { sign, write } from '../../signs'
import { STUFF, type Actor, type Body, type Site, type State, type Wheel } from '../../types'
import { bankAt, LAP, trackAt } from './line'
import { heightOf, RACERS, STOP, type Racers } from './racers'

// The filing cabinet draws a letter tray behind it, IN. It still stops at its STOP sign, and beside that is a ledge as high as
// the tray: roll over, and you are filed. Whoever stays on it rides a whole lap, through the cone and over the gap.

export const TRAY = 'rally.tray'
const LONG = 1.75, WIDE = 1.25, FLOOR = 0.92
/** Behind the middle of the cabinet. */
const BEHIND = 3.6

interface Tray {
  /** The way the cabinet has come lately: metres, to which side, and how high, one after the other. */
  trail: [gone: number, side: number, y: number, fly: number][]
  at: V3
  yaw: number
  roll: number
  nose: number
  /** Ticks he has stood on it, 0 for not at all. */
  on: number
  v: V3
}
const frame = (me: Tray): Frame => turned(me.at, me.yaw, me.roll, me.nose)
/** He is on it, and goes where the cabinet goes. */
export const onTray = (s: State): boolean => ((s.cast[TRAY] as Tray | undefined)?.on ?? 0) > 0

export function buildTray(site: Site): void {
  site.actor(tray)
  find(site, 'duck', ...flat(trackAt(STOP - BEHIND - 1, -4.1).at), {
    given: (s) => {
      const me = s.cast[TRAY] as Tray | undefined
      return me && me.on > 40 ? within(frame(me), turned(PLACE, 0)).o : null
    },
    draws: (sink, s) => {
      const me = s.cast[TRAY] as Tray | undefined
      if (!me) return
      if (!duckHat.n) hatOf('duck').draw(duckHat)
      stamp(sink, duckHat, within(frame(me), turned(PLACE, 0.4)), 1.5)
    },
  })
  // The ledge, on the side of the pond, and the sign the cabinet obeys.
  const side = -6.95, s0 = STOP - BEHIND - 2.1, s1 = STOP - BEHIND + 2.4
  const y = site.land(...flat(trackAt((s0 + s1) / 2, -5).at))
  site.draw((s) => {
    const a = trackAt((s0 + s1) / 2, side)
    const f = turned([a.at[0], y, a.at[2]], a.yaw)
    block(s, within(f, turned([0, FLOOR - 0.66, 0], 0)), [2.3, 0.62, 1.15], [0.87, 0.6, 0.32], 0.06, STUFF.wood)
    // Up from behind, along the road.
    const p = (x: number, h: number, z: number): V3 => within(f, turned([x, h, z], 0)).o
    const low = -8.6
    s.quad(p(low, -0.12, 1.15), p(-2.3, FLOOR - 0.04, 1.15), p(-2.3, FLOOR - 0.04, -1.15), p(low, -0.12, -1.15), [-f.x[0] * 0.16, 0.98, -f.x[2] * 0.16], [0.93, 0.68, 0.38], STUFF.wood)
    for (const z of [-1.15, 1.15]) s.quad(p(low, -0.6, z), p(-2.3, -0.6, z), p(-2.3, FLOOR - 0.04, z), p(low, -0.12, z), mul(f.z, Math.sign(z)), [0.6, 0.36, 0.22], STUFF.wood)
    for (let i = 1; i < 6; i++) box(s, turned(p(low + i * 1.05, -0.09 + i * 1.05 * 0.158, 0), a.yaw, 0, 0.157), [0.05, 0.02, 1.1], [0.6, 0.36, 0.22], STUFF.wood)
  }, { solid: true, floor: 'wood', seen: 260 })
  // Clear of the crates behind it.
  const post = trackAt(STOP + 1.4, 5.5)
  sign(site, 'STOP', 'red', post.at[0], post.at[2], { yaw: post.yaw + Math.PI })
}
const flat = (p: V3): [number, number] => [p[0], p[2]]
const duckHat = new Sink()
const PLACE: V3 = [0.75, FLOOR + 0.12, 0]

const tray: Actor<Tray> = {
  id: TRAY, at: [220, 5, 108], wakes: 330, seen: 260,
  begin: () => ({ trail: [], at: [0, -50, 0], yaw: 0, roll: 0, nose: 0, on: 0, v: [0, 0, 0] }),
  step(me, s) {
    const r = (s.cast[RACERS] as Racers | undefined)?.all.find((o) => o.who === 'cabinet')
    if (!r) return
    const last = me.trail[me.trail.length - 1]
    if (!last || r.gone - last[0] > 0.12) me.trail.push([r.gone, r.side, r.fly === null ? 0 : r.y, r.fly === null ? 0 : 1])
    while (me.trail.length > 2 && me.trail[1][0] < r.gone - BEHIND - 0.6) me.trail.shift()
    const old = frame(me), was = { at: me.at, yaw: me.yaw }
    // Where the cabinet was, so many metres ago.
    const want = r.gone - BEHIND
    let k = me.trail.findIndex((p) => p[0] >= want)
    if (k < 1) k = Math.min(1, me.trail.length - 1)
    const [a, b] = [me.trail[k - 1] ?? me.trail[0], me.trail[k]]
    const u = clamp((want - a[0]) / (b[0] - a[0] || 1))
    const here = ((want % LAP) + LAP) % LAP, side = a[1] + (b[1] - a[1]) * u
    const road = trackAt(here, side)
    const flies = a[3] && b[3]
    const y = flies ? a[2] + (b[2] - a[2]) * u : heightOf(here, side)
    const step = Math.hypot(road.at[0] - was.at[0], road.at[2] - was.at[2])
    const slope = flies ? 0 : Math.atan2(heightOf(here + 0.8, side) - heightOf(here - 0.8, side), 1.6)
    Object.assign(me, { at: [road.at[0], y, road.at[2]], yaw: road.yaw, roll: flies ? me.roll * 0.96 : Math.atan(bankAt(here)) })
    me.nose += (clamp(slope, -0.22, 0.22) - me.nose) * 0.3
    if (was.at[1] < -40 || step > 3) return void (me.on = 0)
    me.v = mul(add(me.at, was.at, -1), 60)
    carry(me, s, old, was.yaw)
  },
  body: (me): Body[] => {
    const f = frame(me)
    // Whoever is on it is carried by `carry`; for whoever rolls into it from behind it drives.
    return [{ shape: 'box', f: { ...f, o: add(f.o, f.y, FLOOR / 2 + 0.05) }, half: [LONG, FLOOR / 2 - 0.05, WIDE], floor: 'metal', v: me.on ? undefined : me.v }]
  },
  draw(me, sink, _s, shot) {
    const far = Math.hypot(me.at[0] - shot.at[0], me.at[2] - shot.at[2])
    if (far < 220) drawTray(sink, frame(me), far > 60)
  },
}
/** He goes along with it as if he were glued to where he stands, and is thrown off as fast as it goes. */
function carry(me: Tray, s: State, old: Frame, yaw: number): void {
  const r = s.ride
  if (r.kind !== 'wheel' || s.held || s.rail) return void (me.on = 0)
  const d = add(r.at, old.o, -1)
  const p = [old.x, old.y, old.z].map((a) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2])
  const on = !s.fall && !r.air && Math.abs(p[1] - FLOOR) < 0.3 && Math.abs(p[0]) < LONG + 0.35 && Math.abs(p[2]) < WIDE + 0.3
  if (on !== me.on > 0) shares(r, me.v, on ? -1 : 1, s)
  if (!on) return void (me.on = 0)
  if (!me.on) say(s, 'clack', 2, r.at, 0.7)
  me.on++
  const keys = s.input.drive || s.input.lean
  const x = keys ? p[0] : clamp(p[0], -LONG + 0.5, LONG - 0.5) * 0.99, z = keys ? p[2] : clamp(p[2], -WIDE + 0.45, WIDE - 0.45) * 0.99
  const f = frame(me)
  r.at = add(add(add(f.o, f.x, x), f.y, FLOOR), f.z, z)
  r.yaw += Math.atan2(Math.sin(me.yaw - yaw), Math.cos(me.yaw - yaw))
  // One lap of it is balance enough without the bends.
  r.lean *= 0.985
}
function shares(r: Wheel, v: V3, way: number, s: State): void {
  if (s.fall) {
    s.fall.him.v = add(s.fall.him.v, v, 0.8)
    s.fall.thing.v = add(s.fall.thing.v, v, 0.8)
    return
  }
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  r.v = clamp(r.v + (v[0] * c - v[2] * n) * way, -11, 18)
  r.side += (v[0] * n + v[2] * c) * way
}

const STEEL: RGB = [0.32, 0.36, 0.47], PAPER: RGB = [1, 0.98, 0.94]
function drawTray(s: Sink, f: Frame, far: boolean): void {
  const at = (x: number, y: number, z: number, g: Frame = turned([0, 0, 0], 0)): Frame => within(f, { ...g, o: [x, y, z] })
  box(s, at(0, FLOOR - 0.25, 0), [LONG, 0.06, WIDE], STEEL, STUFF.metal)
  // A pile of paper is its floor.
  for (let i = 0; i < 4; i++) box(s, at((i % 2) * 0.05 - 0.02, FLOOR - 0.17 + i * 0.045, (i % 3) * 0.04 - 0.03, turned([0, 0, 0], (i % 3 - 1) * 0.02)), [LONG - 0.12, 0.022, WIDE - 0.1], PAPER, STUFF.paper)
  for (const z of [-1, 1]) box(s, at(-0.1, FLOOR - 0.12, z * WIDE), [LONG - 0.1, 0.17, 0.05], STEEL, STUFF.metal)
  box(s, at(LONG, FLOOR - 0.02, 0), [0.05, 0.28, WIDE], STEEL, STUFF.metal)
  box(s, at(LONG + 1, FLOOR - 0.45, 0), [1, 0.05, 0.07], metal, STUFF.metal)
  for (const x of [-1.1, 1.1]) for (const z of [-0.95, 0.95])
    lathe(s, at(x, 0.32, z, turned([0, 0, 0], 0, Math.PI / 2, 0)), [[-0.1, 0.3], [0.1, 0.3]], tyreBlack, far ? 6 : 10)
  if (far) return
  for (const z of [-1, 1]) {
    const g = at(-0.5, FLOOR - 0.1, z * (WIDE + 0.07))
    box(s, g, [0.5, 0.2, 0.02], white, STUFF.paper)
    const face: Frame = { o: add(g.o, g.z, z * 0.03), x: mul(g.x, z), y: g.y, z: mul(g.z, z) }
    write(s, face, 'IN', { high: 0.26, seed: 5 + z })
  }
}
