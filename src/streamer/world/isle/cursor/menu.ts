import { add, clamp, cross, FLOATS, hex, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { leapUp } from '../../ride/fling'
import { say } from '../../ride/moments'
import { write } from '../../signs/hand'
import { cutout, type P2 } from '../../places/plate/shape'
import { STUFF, type Body, type State, type World } from '../../types'
import { boxOf, erase, mark, putBack } from './boxes'
import { flat, grounded, secs, type Cursor, type Dropped, type Menu } from './state'
import { nearest } from './things'

// It clicks with its other side, and a menu as tall as a house stands there, on whatever it was opened on. A second later it slams down on its back, and is a flight of six steps.
// Each does what it says as soon as he is on it.

export const LINES = ['Open', 'Cut', 'Copy', 'Paste', 'Rename', 'Delete'] as const
/** From one line to the next, half its width, how much higher each step is, and how thick. */
const DEEP = 1.5, WIDE = 3.9, RISE = 0.33, THICK = 0.3
const STANDS = 1.25, FALLS = 0.42, LIES = 14
const N = LINES.length
const NAMES = ['mouse (2)', 'final mouse', 'untitled', 'mouse_OLD', 'New Mouse', 'do not delete', 'mouse final FINAL']

export function openMenu(me: Cursor, s: State, w: World, at: V3, yaw: number): void {
  const on = nearest(w, s, at, 26, 5)
  me.menu = { tick: s.tick, at: grounded(w, at), yaw, is: 'opens', on: -1, done: [], what: on && { kind: 0, copy: on.copy, at: on.at, yaw: on.yaw, size: on.size, is: 'whole', more: [], tick: s.tick } }
  say(s, 'menu', 3, at)
}
export function stepMenu(me: Cursor, s: State, w: World): void {
  const m = me.menu
  if (!m) return
  const t = secs(s, m.tick)
  if (m.is === 'opens' && t >= STANDS + FALLS) {
    Object.assign(m, { is: 'lies', tick: s.tick })
    say(s, 'slammed', 4, m.at)
  } else if (m.is === 'lies') {
    const on = stepOn(s, m)
    if (on !== m.on) {
      m.on = on
      if (on >= 0) does(me, s, w, m, on)
    }
    if (t > LIES && flat(m.at, s.ride.at) > 14) shut(me, s)
  } else if (m.is === 'shuts' && t > 0.25) me.menu = null
}
export function shut(me: Cursor, s: State): void {
  if (me.menu && me.menu.is !== 'shuts') Object.assign(me.menu, { is: 'shuts', tick: s.tick })
}

/** Which line he stands on, from the top one down; -1 for none. */
function stepOn(s: State, m: Menu): number {
  const r = s.ride
  if (s.fall || s.held) return -1
  const [x, z] = [r.at[0] - m.at[0], r.at[2] - m.at[2]], [c, n] = [Math.cos(m.yaw), Math.sin(m.yaw)]
  const [along, aside] = [x * c - z * n, x * n + z * c]
  const i = Math.floor(along / DEEP)
  if (i < 0 || i >= N || Math.abs(aside) > WIDE || Math.abs(r.at[1] - m.at[1] - RISE * (i + 1)) > 0.45) return -1
  return N - 1 - i
}
function does(me: Cursor, s: State, w: World, m: Menu, i: number): void {
  const line = LINES[i]!, it = m.what
  m.done.push(line)
  say(s, 'tk', 1, s.ride.at, 1)
  say(s, 'line', 2, s.ride.at, i / N)
  const box = 'menu'
  const gone = (): void => {
    if (!it || boxOf(me, box)) return
    if (mark(me, s, w, box, { at: it.at, yaw: it.yaw, half: [3.4 * it.size, 3.4 * it.size], high: 11 * it.size, thing: true })) erase(me, s, w, box, 18)
    it.is = 'gone'
  }
  if (line === 'Rename') me.tag = { text: NAMES[me.n++ % NAMES.length]!, tick: s.tick }
  else if (line === 'Open') {
    leapUp(s, 3.4, true)
    say(s, 'springs', 3, s.ride.at)
  } else if (!it) return
  else if (line === 'Delete' || line === 'Cut') gone()
  else if (line === 'Copy') it.tick = s.tick
  else if (line === 'Paste') {
    if (boxOf(me, box)?.is === 'gone') putBack(me, s, box)
    it.is = 'whole'
    // One after the other they come down round the one there was.
    for (let k = 0; k < 5; k++) {
      const a = it.yaw + (k / 5) * 6.283 + 0.6, at = grounded(w, [it.at[0] + Math.cos(a) * 6.4 * it.size, it.at[1], it.at[2] - Math.sin(a) * 6.4 * it.size])
      if (onIt(m, at) || flat(at, s.ride.at) < 4) continue
      const d: Dropped = { kind: 0, copy: it.copy, at: [at[0], at[1] + 5 + k * 5, at[2]], yaw: a, size: it.size * (0.75 + 0.08 * k), tick: s.tick, is: 'falls', v: 0, y: at[1], box: '' }
      me.things.push(d)
    }
  }
}
const onIt = (m: Menu, p: V3): boolean => {
  const [x, z] = [p[0] - m.at[0], p[2] - m.at[2]], [c, n] = [Math.cos(m.yaw), Math.sin(m.yaw)]
  const along = x * c - z * n
  return along > -6 && along < DEEP * N + 6 && Math.abs(x * n + z * c) < WIDE + 1.5
}

/** Line number `k` from below: its middle, and how it lies. +x is the way up the stairs. */
function plank(m: Menu, k: number, t: number): Frame {
  const f = turned(m.at, m.yaw)
  if (m.is === 'opens') {
    // It stands, and then it falls on its back.
    const u = clamp((t - STANDS) / FALLS), a = (Math.PI / 2) * (1 - u * u) + 0.02, d = (k + 0.5) * DEEP
    const along: V3 = add(mul(f.x, Math.cos(a)), f.y, Math.sin(a)), out: V3 = add(mul(f.x, -Math.sin(a)), f.y, Math.cos(a))
    return { o: add(add(m.at, along, d), out, THICK / 2), x: along, y: out, z: f.z }
  }
  const bounce = m.is === 'lies' ? Math.exp(-t * 7) * Math.sin(t * 26) * 0.12 * k : 0
  return { ...f, o: add(add(m.at, f.x, (k + 0.5) * DEEP), f.y, RISE * (k + 1) - THICK / 2 + bounce) }
}
export const menuBodies = (m: Menu | null): Body[] => (m?.is === 'lies' ? LINES.map((_, k) => ({ shape: 'box' as const, f: plank(m, k, 9), half: [DEEP / 2, THICK / 2, WIDE] as V3, floor: 'paper' as const })) : [])

const paper: RGB = [0.97, 0.975, 0.985], line: RGB = hex(0x15131f), chosen: RGB = hex(0x1b5cff), ink: RGB = hex(0x1d1b2c), grey: RGB = hex(0xb9bfcc)
const slab = (w: number, h: number): P2[] => [[-w, -h], [w, -h], [w, h], [-w, h]]
const SLAB = slab(WIDE, DEEP / 2 - 0.02)
export function drawMenu(s: Sink, st: State, m: Menu): void {
  const t = secs(st, m.tick), small = m.is === 'shuts' ? 1 - t / 0.25 : m.is === 'opens' ? clamp(t / 0.12, 0.15, 1) : 1
  for (let k = 0; k < N; k++) {
    const i = N - 1 - k, f = plank(m, k, t), on = m.is === 'lies' && (m.on === i || (m.done.includes(LINES[i]!) && st.tick % 40 < 0))
    // Opened from its top line down.
    if (m.is === 'opens' && t < 0.03 * i) continue
    const g: Frame = { o: f.o, x: mul(f.y, 1), y: mul(f.x, small), z: mul(cross(f.y, f.x), 1) }
    const from = s.n
    cutout(s, g, SLAB, { thick: THICK, front: on ? chosen : paper, back: grey, edge: line, bevel: 0.07, lip: line, stuff: STUFF.cutting, side: STUFF.cutting })
    // What it says, to whoever comes up. In the frame of the writing x runs to the right and z to whoever reads.
    const right: V3 = f.z, face: Frame = { o: add(add(f.o, f.y, THICK / 2 + 0.02), right, -WIDE + 0.7), x: right, y: f.x, z: f.y }
    write(s, { ...face, o: add(face.o, f.x, 0.42) }, LINES[i]!, { high: 0.84, colour: on ? [1, 1, 1] : ink, middle: false, wobble: 0.25, stuff: STUFF.cutting })
    if (small !== 1) for (let q = from; q < s.n; q += FLOATS) {
      const l = Math.hypot(s.data[q + 3]!, s.data[q + 4]!, s.data[q + 5]!) || 1
      for (let a = 3; a < 6; a++) s.data[q + a]! /= l
    }
  }
}

/** What he is called now hangs over him, as under a file one is just renaming. */
export function drawTag(s: Sink, at: V3, eye: V3, text: string, age: number, long: number): void {
  const show = clamp(age / 0.2) * clamp((long - age) / 0.3)
  if (show <= 0) return
  const to: V3 = [eye[0] - at[0], 0, eye[2] - at[2]], yaw = Math.atan2(-to[2], to[0])
  const f = turned(at, yaw), right: V3 = mul(f.z, -1), wide = 0.34 * text.length * 0.62 + 0.35
  const g: Frame = { o: at, x: f.x, y: mul(f.y, show), z: f.z }
  cutout(s, g, slab(wide + 0.07, 0.43), { thick: 0.05, front: ink, edge: ink, stuff: STUFF.flat, side: STUFF.flat })
  cutout(s, { ...g, o: add(at, f.x, 0.03) }, slab(wide, 0.36), { thick: 0.05, front: age < 2.4 ? chosen : [1, 1, 1], edge: ink, stuff: STUFF.flat, side: STUFF.flat })
  write(s, { o: add(at, f.x, 0.075), x: right, y: g.y, z: f.x }, text, { high: 0.36, colour: age < 2.4 ? [1, 1, 1] : ink, wide: wide * 1.86, crowd: true, wobble: 0.2, stuff: STUFF.flat })
}
