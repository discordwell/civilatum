import { clamp } from '../../../deadwatch/ending/mesh'
import { LATER } from '../../ride/fall'
import { say } from '../../ride/moments'
import { newWheel } from '../../ride/state'
import { leaning, spun, toQuat } from '../../ride/turns'
import { heightAt } from '../../solid'
import { carried, fetched, holds, over } from '../../solid/cuts'
import { MOST_CUTS, type Cut, type State, type V3, type World } from '../../types'
import { fallIn, SKY } from '../sky'
import { ease } from './arrow'
import { DEEP } from './rim'
import { busyAt, firmAt, onRing } from './ringroad'
import { CURSOR, secs, type Box, type Chase, type Cursor } from './state'

// What it does with a box. Each of these is a thing somebody can call, whoever has the arrow in hand:
//
//   mark(me, s, w, id, { at, yaw, half })   it is blue from here on; called again, it has grown
//   erase(me, s, w, id, 12)                 what was in it is gone, down to nothing, for so many seconds
//   carry(me, s, w, id, by, turn)           what was in it is so far from there now, he too if he is on it; called every tick
//   setDown(me, s, w, id, 12)               it stands where it is now, for so many seconds
//   putBack(me, s, w, id)                   it is where it was again, as if nothing had been

/** Metres a box goes up over the ground, and how long it takes to come back. */
export const HIGH = 6.5
const BACK = 0.42

export interface Plan { at: V3; yaw: number; half: readonly [along: number, across: number]; high?: number; thing?: boolean; /** A thing is cut off so far under it (1.5). */ deep?: number }
export const cutOf = (s: State, id: string): Cut | undefined => s.cuts?.find((c) => c.id === id)
export const boxOf = (me: Cursor, id: string): Box | undefined => me.boxes.find((b) => b.id === id)

/** False if it has its hands full: it does nothing then. */
export function mark(me: Cursor, s: State, w: World, id: string, { at, yaw, half, high = HIGH, thing, deep = 1.5 }: Plan): boolean {
  const all = (s.cuts ??= [])
  const known = cutOf(s, id)
  if (!known && all.length >= MOST_CUTS) return false
  const ground = thing ? at[1] - deep : (heightAt(w.land, at[0], at[2]) || at[1]) - DEEP + 2
  const top = at[1] + high
  const cut: Cut = { id, at: [at[0], (ground + top) / 2, at[2]], half: [half[0], (top - ground) / 2, half[1]], yaw, blue: 1, floor: at[1], ...(thing && { thing }) }
  if (known) Object.assign(known, cut)
  else {
    all.push(cut)
    me.boxes.push({ id, is: 'grows', tick: s.tick, till: 0, loose: [], thing })
  }
  return true
}
const turnTo = (b: Box, is: Box['is'], tick: number): void => void Object.assign(b, { is, tick })

/** Nothing touches what lies loose in there as long as it is not there. */
function hold(s: State, w: World, b: Box, c: Cut): void {
  if (b.loose.length) return
  const lying = new Map(s.loose.map((l) => [l.i, l]))
  w.loose.forEach((l, i) => {
    const mine = lying.get(i)
    if (mine?.held || !holds(c, mine?.at ?? l.at)) return
    b.loose.push(i)
    if (mine) Object.assign(mine, { held: true, v: [0, 0, 0], w: [0, 0, 0] })
    else s.loose.push({ i, at: l.at, q: l.q, v: [0, 0, 0], w: [0, 0, 0], quiet: 99, held: true })
  })
}
function release(s: State, b: Box): void {
  const mine = new Set(b.loose)
  s.loose = s.loose.filter((l) => !mine.has(l.i))
  b.loose = []
}

export function erase(me: Cursor, s: State, w: World, id: string, seconds: number): void {
  const [b, c] = [boxOf(me, id), cutOf(s, id)]
  if (!b || !c) return
  hold(s, w, b, c)
  Object.assign(c, { blue: 0, gone: true, moved: null })
  turnTo(b, 'gone', s.tick)
  b.till = s.tick + seconds * 60
  say(s, 'erased', 3, [c.at[0], c.at[1] + c.half[1] - HIGH, c.at[2]])
}

/** The glass holds him: he rolls against it, and stays on. */
function within(c: Cut, p: V3, r: State['ride']): V3 {
  const q = fetched(c, p), [k, n] = [Math.cos(c.yaw), Math.sin(c.yaw)]
  const [x, z] = [(q[0] - c.at[0]) * k - (q[2] - c.at[2]) * n, (q[0] - c.at[0]) * n + (q[2] - c.at[2]) * k]
  const [a, b] = [clamp(x, 1.1 - c.half[0], c.half[0] - 1.1), clamp(z, 0.9 - c.half[2], c.half[2] - 0.9)]
  if (a === x && b === z) return p
  r.v *= 0.86
  return carried(c, [c.at[0] + a * k + b * n, q[1], c.at[2] - a * n + b * k])
}
/** Whether he, or whatever is there, is on that piece: over it, and not far. */
const on = (c: Cut, p: V3, high = 7): boolean => {
  const q = fetched(c, p), top = c.at[1] + c.half[1]
  return over({ at: c.at, half: c.half, c: Math.cos(c.yaw), s: Math.sin(c.yaw) }, q[0], q[2]) && q[1] < top + 3 && q[1] > top - high - 2.5
}

/** He is on what it carries, in whatever state. */
export function aboard(s: State, id: string): boolean {
  const c = cutOf(s, id)
  return !!c?.moved && !s.held && on(c, s.fall?.him.at ?? s.ride.at, 16)
}
export function carry(me: Cursor, s: State, w: World, id: string, by: V3, turn = 0): void {
  const [b, c] = [boxOf(me, id), cutOf(s, id)]
  if (!b || !c) return
  if (!c.gone) {
    hold(s, w, b, c)
    turnTo(b, 'carried', s.tick)
    c.gone = true
    c.moved = { by: [0, 0, 0], turn: 0 }
  }
  const was: Cut = { ...c }
  c.moved = { by, turn }
  const along = (p: V3): V3 => carried(c, fetched(was, p))
  const r = s.ride
  const more = turn - (was.moved?.turn ?? 0)
  if (s.fall) {
    const f = s.fall
    if (on(was, f.him.at)) f.him = { ...f.him, at: along(f.him.at) }
    if (on(was, f.thing.at)) f.thing = { ...f.thing, at: along(f.thing.at) }
    if (f.lift && on(was, f.lift.thing)) f.lift = { ...f.lift, thing: along(f.lift.thing), him: along(f.lift.him), y: f.lift.y + by[1] - (was.moved?.by[1] ?? 0) }
    r.at = [f.him.at[0], f.him.at[1] - 0.6, f.him.at[2]]
  } else if (!s.held && on(was, r.at, 16)) {
    r.at = within(c, along(r.at), r)
    r.yaw += more
    // He was in the air as it went up: it takes him with it from below.
    const q = fetched(c, r.at), top = heightAt(w.land, q[0], q[2])
    if (q[1] < top - 0.02 && r.kind === 'wheel') {
      r.at = [r.at[0], r.at[1] + top - q[1], r.at[2]]
      Object.assign(r, { air: 0, vy: 0 })
    }
  }
}
export function setDown(me: Cursor, s: State, _w: World, id: string, seconds: number): void {
  const [b, c] = [boxOf(me, id), cutOf(s, id)]
  if (!b || !c?.moved) return
  turnTo(b, 'set', s.tick)
  b.till = s.tick + seconds * 60
  c.blue = 0
  // What lies on it lies there now.
  for (const l of s.loose) if (b.loose.includes(l.i) && !holds(c, carried(c, l.at))) l.at = carried(c, l.at)
  say(s, 'setdown', 3, carried(c, [c.at[0], c.at[1] + c.half[1] - HIGH, c.at[2]]))
}
export function putBack(me: Cursor, s: State, id: string): void {
  const [b, c] = [boxOf(me, id), cutOf(s, id)]
  if (!b || !c) return
  if (!c.gone) return drop(me, s, id)
  // Out of nothing it falls the last metre into its place, a little crooked; what stands somewhere else is there at once.
  b.from = c.moved ?? { by: [0, 1.5, 0], turn: 0.05 }
  const far = Math.hypot(...b.from.by)
  if (far > 3) b.from = { by: [0, 2.4, 0], turn: 0.05 }
  c.blue = 0
  turnTo(b, 'back', s.tick)
}
/** It was only marked: it is not any more. */
export function drop(me: Cursor, s: State, id: string): void {
  const b = boxOf(me, id)
  if (b) release(s, b)
  me.boxes = me.boxes.filter((x) => x !== b)
  s.cuts = s.cuts?.filter((c) => c.id !== id)
  if (!s.cuts?.length) delete s.cuts
}

export function stepBoxes(me: Cursor, s: State, w: World): void {
  for (const b of [...me.boxes]) {
    const c = cutOf(s, b.id)
    if (!c) {
      drop(me, s, b.id)
      continue
    }
    if (b.is === 'marked' && b.due && s.tick >= b.due.tick) erase(me, s, w, b.id, b.due.seconds)
    if ((b.is === 'gone' || b.is === 'set') && s.tick >= b.till) {
      const { him } = s.fall ?? {}
      if (b.is === 'set') {
        // Whoever stands on it stands on what was there before, in the same tick.
        drop(me, s, `${b.id}h`)
        w.solid.heed?.(s.cuts?.filter((k) => k !== c))
        const [x, y, z] = s.ride.at, ground = w.solid.under(x, y + 2.5, z)?.y
        if (!s.fall && !s.held && ground !== undefined && y < ground && on(c, s.ride.at)) s.ride.at = [x, ground, z]
        putBack(me, s, b.id)
        continue
      }
      // Nobody is put back into the ground: as long as he is over it, it waits.
      if (over({ at: c.at, half: [c.half[0] + 1.6, 0, c.half[2] + 1.6], c: Math.cos(c.yaw), s: Math.sin(c.yaw) }, ...((p: V3): [number, number] => [p[0], p[2]])(him?.at ?? s.ride.at))) continue
      putBack(me, s, b.id)
    }
    if (b.is === 'back') {
      const u = clamp(secs(s, b.tick) / BACK), k = 1 - ease(u) ** 1.5, { by, turn } = b.from!
      c.moved = { by: [by[0] * k, by[1] * k, by[2] * k], turn: turn * k }
      if (u < 1) continue
      say(s, 'putback', 2, [c.at[0], c.at[1] + c.half[1] - (b.thing ? 0 : HIGH), c.at[2]])
      drop(me, s, b.id)
    }
  }
  kerb(s, w)
  brink(me, s)
  sinks(me, s, w)
}
/** A piece that has been set down is never quite as high as what lies round it. Whoever rolls off it rolls up onto that, and not under it. */
function kerb(s: State, w: World): void {
  const r = s.ride, [x, y, z] = r.at
  if (s.fall || s.held || s.rail || r.kind !== 'wheel' || r.air) return
  const c = s.cuts?.find((k) => k.gone && k.moved && !on(k, r.at) && Math.hypot(k.at[0] + k.moved.by[0] - x, k.at[2] + k.moved.by[2] - z) < Math.hypot(k.half[0], k.half[2]) + 2.5)
  const ground = c && heightAt(w.land, x, z)
  if (ground !== undefined && y < ground - 0.2 && y > ground - 3.5 && Math.abs((w.solid.under(x, ground + 0.5, z)?.y ?? -99) - ground) < 0.1) r.at = [x, ground, z]
}
/** How near the edge he has to be to hear it. */
const HEARS = 5
/** He is at the edge of nothing: there is only the wind that goes down there (chase.ts `chaseHears`). */
function brink(me: Cursor, s: State): void {
  const c = s.cuts?.find((k) => k.gone && !k.thing && !k.moved && over({ at: k.at, half: [k.half[0] + HEARS, 0, k.half[2] + HEARS], c: Math.cos(k.yaw), s: Math.sin(k.yaw) }, s.ride.at[0], s.ride.at[2]))
  if (!c || me.chase || Math.abs(s.ride.at[1] - c.floor) > 9) return
  if (s.tick % 96 === 0 || s.tick - me.brink > 96) say(s, 'depths', 1, [c.at[0], c.floor, c.at[2]])
  me.brink = s.tick
}

// ---- through a hole

const FALLS = 1.35
/** Seconds after which one is out of the picture and in the sky. */
function sinks(me: Cursor, s: State, w: World): void {
  const him = s.fall?.him.at ?? s.ride.at
  if (me.sunk) return deeper(me, s)
  if (s.held || s.rail || !s.cuts || s.ride.kind !== 'wheel') return
  for (const c of s.cuts) {
    if (!c.gone || boxOf(me, c.id)?.thing) continue
    const ground = heightAt(w.land, him[0], him[2])
    if (!holds(c, him) || !(him[1] < (ground || 0) - (s.fall ? 0.3 : 0.9))) continue
    // A piece of somewhere else that has been put in there may lie lower than what was there before: he stands on it.
    const floor = w.solid.under(him[0], him[1] + 1, him[2])?.y ?? -Infinity
    if (floor > him[1] - 3) continue
    const r = s.ride, yaw = r.yaw
    const q = toQuat(leaning(yaw, 0))
    const from = s.fall?.him ?? { at: [r.at[0], r.at[1] + 2 * r.radius + 0.6, r.at[2]] as V3, q, v: [0, 0, 0] as V3, w: [0, 0, 0] as V3 }
    const thing = s.fall?.thing ?? { at: [r.at[0], r.at[1] + r.radius, r.at[2]] as V3, q, v: [0, 0, 0] as V3, w: [0, 0, 0] as V3 }
    const go: V3 = s.fall ? [from.v[0] * 0.4, 0, from.v[2] * 0.4] : [Math.cos(yaw) * r.v * 0.5, 0, -Math.sin(yaw) * r.v * 0.5]
    s.rail = null
    s.held = CURSOR
    s.fall = {
      kind: 'drop', tick: s.tick, him: { ...from, v: [go[0], 2.5, go[2]], w: [1.6, 0.6, -2.4] }, thing: { ...thing, v: [go[0] * 0.8, -3, go[2] * 0.8], w: [2.2, 0.5, 3.4] },
      still: LATER, up: LATER, heave: LATER, on: LATER, alone: { yaw, lean: 1.2, turn: 0, v: 0, coin: LATER }, from: { at: r.at, yaw }, wet: false,
    }
    if (me.chase) me.chase.caught++
    me.sunk = { tick: s.tick, at: [c.at[0], ground || him[1], c.at[2]], yaw: c.yaw, high: ground || him[1], out: outOf(w, s, c, me.chase), seen: him }
    say(s, 'nothing', 4, him)
    return
  }
}
/** Where he comes down again: on beyond the hole, the way he was going, on firm ground. */
function outOf(w: World, s: State, c: Cut, chase: Chase | null): V3 {
  if (chase) {
    let far = 13
    while (far < 60 && (!firmAt(w, chase, far - 3, far + 7) || busyAt(chase, far - 4, far + 8))) far += 3
    return onRing(w, chase, far, 0).at
  }
  const { yaw } = s.ride
  const [x, y, z] = [Math.cos(yaw), 0, -Math.sin(yaw)]
  void y
  for (let far = Math.max(c.half[0], c.half[2]) + 7; far < 40; far += 3) for (const side of [0, 5, -5, 10, -10]) {
    const p: V3 = [c.at[0] + x * far - z * side, 0, c.at[2] + z * far + x * side]
    const g = w.solid.under(p[0], 200, p[2])
    if (g && g.n[1] > 0.9 && g.y > 1 && g.y < 40 && !s.cuts!.some((k) => holds(k, [p[0], g.y, p[2]]))) return [p[0], g.y, p[2]]
  }
  return s.safe.at
}
function deeper(me: Cursor, s: State): void {
  const m = me.sunk!, f = s.fall
  if (s.held !== CURSOR || !f) {
    if (s.held !== SKY || s.tick - m.tick > 60 * 4) me.sunk = null
    return
  }
  const t = secs(s, m.tick)
  const fell = (v: V3): V3 => [v[0] * 0.99, Math.max(-34, v[1] - 0.5), v[2] * 0.99]
  for (const k of ['him', 'thing'] as const) {
    const p = f[k], v = fell(p.v)
    // Within the four sides of it.
    const at: V3 = [p.at[0] + v[0] / 60, p.at[1] + v[1] / 60, p.at[2] + v[2] / 60]
    f[k] = { at: [at[0] + (m.at[0] - at[0]) * 0.02, at[1], at[2] + (m.at[2] - at[2]) * 0.02], q: spun(p.q, p.w, 1 / 60), v, w: p.w }
  }
  s.ride.at = [f.him.at[0], f.him.at[1] - 0.6, f.him.at[2]]
  if (t < FALLS) return
  const { radius } = s.ride as { radius: number }
  s.ride = { ...newWheel({ at: m.out, yaw: s.ride.yaw }), radius }
  s.safe = { at: m.out, yaw: s.ride.yaw }
  // While it is after him there is no time for the view.
  if (me.chase) {
    fallIn(s, m.out[0], m.out[2], m.out[1] + 62, 2.3)
    // And whatever keys are down, he comes down on the road.
    ;(s.cast[SKY] as { most?: number }).most = 3
  }
  else fallIn(s, m.out[0], m.out[2], m.out[1] + 120)
}
