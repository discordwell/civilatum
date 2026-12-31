import { add, atIn, clamp, cross, dice, dot, hex, mix3, mul, sub, turned, unit, within, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { white } from '../../../roll/props/kit'
import { INK } from '../../signs'
import { weather } from '../../draw/light'
import { STUFF, type Shot, type State, type World } from '../../types'
import { hourOf, lightAt } from '../story/hour'
import { manila } from '../../things/packing'
import { DOOR, flap, folderGate, HINGE, OPEN, worn } from '../folder'
import { arrowIn, ease, SHAPE, TALL } from './arrow'
import { FOLDS } from './chase'
import { secs, type Folder } from './state'

// The end of the chase: he is through the folder, its flap falls, and the arrow runs into it at full speed. Its head comes through, barbs and all, right behind his back, and there it is stuck: the flap is torn
// open round it, the folder rocks, scraps fly. It pulls, once, twice, and with all it has; then it hangs its head.

/** How far its point can come out of the flap: then its barbs are through too, and it does not get back. */
const THROUGH = 6.2
/** The middle of its head goes down the middle between its barbs, and not along its left edge (SHAPE): so much of it is across and up. */
const MIDST = unit([(SHAPE[1]![0] + SHAPE[6]![0]) / 2, (SHAPE[1]![1] + SHAPE[6]![1]) / 2, 0])
/** Metres over the road at which it strikes, and where the tear begins and ends. */
const HIGH = 3.45, TEAR = [1, 5.9] as const
const torn: RGB = hex(0xfff0c8), hole: RGB = hex(0x54301f)
/** With the sun behind it the folder is one grey block. Then the light comes through where it is torn, and stands in the edges of the paper: what is dark in the sun shines in the shade. */
const through: RGB = hex(0xffa53c), rims: RGB = hex(0xffe2a0), moonlit: RGB = hex(0x7f95e6)
/** How much of that there is, 0 to 1, with the hour that is now; and in which colour. */
function backlit(s: State, w: World, f: Frame): { much: number; light: RGB; rim: RGB } {
  const day = (s.game as { day?: { now: number } | null } | null | undefined)?.day, hour = day ? lightAt(hourOf(s, day.now)) : null
  if (!hour) return { much: 0, light: hole, rim: torn }
  // Some places have a sun of their own.
  const much = clamp((0.27 - dot(f.x, weather(w, f.o, { hour }, s.night, s).sun)) / 0.2), by = clamp(s.night ?? 0)
  return { much, light: mix3(hole, mix3(through, moonlit, by), much), rim: mix3(torn, mix3(rims, moonlit, by), much) }
}

/** 0, up to 1 and back to 0 within `long` seconds: slowly up, and quickly back. */
const tug = (t: number, long: number): number => (t <= 0 || t >= long ? 0 : t < long * 0.72 ? ease(t / (long * 0.72)) : 1 - ease((t - long * 0.72) / (long * 0.28)))
/** So long after it has struck: how far it has pulled back, 0 to 1, and how far its head hangs. */
function pulls(h: number): { back: number; hangs: number } {
  const all = FOLDS.pulls.map((at, i, { length }) => tug(h - (at - FOLDS.hits), i < length - 1 ? 0.36 : 0.52) * (0.6 + 0.2 * i))
  return { back: Math.max(...all), hangs: ease((h - (FOLDS.droops - FOLDS.hits)) / 0.35) }
}
/** What still trembles of a blow, so long after it. */
const rings = (h: number, fast: number, dies: number): number => Math.exp(-h * dies) * Math.cos(h * fast)

/** All of it, from the tick on in which the flap begins to fall. */
export function drawStuck(s: Sink, st: State, w: World, folder: Folder, from: V3, shot: Shot): void {
  const k = secs(st, folder.shut), h = k - FOLDS.hits, { back, hangs } = pulls(h)
  // The whole folder rocks on its foot, away from what has run into it, and back with every pull.
  const rocks = h < 0 ? 0 : 0.1 * Math.exp(-h * 2.4) * Math.sin(h * 11 + 0.5) - 0.035 * back
  const f = turned(folder.at, folder.yaw, 0, -rocks)
  folderGate(s, f)
  worn(s, f)
  const opens = folder.open ? ease(secs(st, folder.open) / 0.3) : 0
  if (h < 0) flap(s, f, clamp(k / FOLDS.flap) ** 2)
  else {
    ragged(s, st, w, f, 1 - opens, 0.95 * (1 + 0.35 * rings(h, 29, 5)) - 1.75 * back - 0.25 * hangs, h)
    scraps(s, f, h)
    sheets(s, f, h)
  }
  if (folder.open) return
  // Where it goes through, and the way it points: a little down, a little round to whoever looks.
  const eye = atFrom(f, shot.at), side = Math.sign(eye[2]) || 1
  const quivers = h < 0 ? 0 : 0.15 * rings(h, 33, 2.6) + (back > 0.5 ? 0.03 * Math.sin(h * 70) : 0)
  const far = h < 0 ? 0 : Math.min(THROUGH, (folder.near ?? THROUGH) - HINGE) * (1 - (1 - clamp(h / 0.08)) ** 2) + 0.4 * rings(h, 27, 4.5) * clamp(h / 0.08) - 0.75 * back
  // Never at whoever looks, or one sees a white wedge and no arrow: from the road it is turned away from him.
  const down = 0.12 + 0.13 * hangs + quivers, round = Math.min(0.1, Math.atan2(Math.abs(eye[2]), eye[0] - 2) - 0.95) * side + quivers * 0.5
  const d: V3 = unit([Math.cos(round) * Math.cos(down), -Math.sin(down), Math.sin(round) * Math.cos(down)])
  let tip = add([HINGE, HIGH, 0], d, far), way = d
  if (h < 0) {
    // From where one saw it last, faster and faster, and it turns to the door as it comes.
    const u = clamp(k / FOLDS.hits), start = atFrom(f, from)
    way = unit(mix3(unit(sub([HINGE, HIGH, 0], start)), d, u))
    tip = mix3(start, tip, u * u)
  }
  // Its face to whoever looks.
  const to = sub(eye, add(tip, way, -TALL * 0.4)), n = unit(add(to, way, -dot(to, way))), q = cross(n, way), [across, up] = [-MIDST[0], -MIDST[1]]
  const o = turnedTo(f)
  arrowIn(s, { o: atIn(f, tip), x: o(n), y: o(add(mul(way, up), q, across)), z: o(add(mul(q, up), way, -across)) }, { press: 0 })
}
const atFrom = (f: Frame, p: V3): V3 => { const d = sub(p, f.o); return [dot(d, f.x), dot(d, f.y), dot(d, f.z)] }
const turnedTo = (f: Frame) => (v: V3): V3 => add(add(mul(f.x, v[0]), f.y, v[1]), f.z, v[2])

/** The flap with the tear in it, pushed out by so much round that; `down` as in folder.ts. */
function ragged(s: Sink, st: State, w: World, f: Frame, down: number, out: number, h: number): void {
  const { much, light, rim } = backlit(st, w, f)
  const a = (1 - down) * 1.35, [c, n] = [Math.cos(a), Math.sin(a)]
  const y: V3 = add(mul(f.y, c), f.x, n), x: V3 = add(mul(f.x, c), f.y, -n), hung: Frame = { o: atIn(f, [HINGE, OPEN, 0]), x, y, z: f.z }
  const bulge = (u: number, v: number): number => {
    const over = Math.max(0, Math.abs(v - HIGH) - 1.7), r = Math.hypot(u, over), folds = 1 + 0.2 * Math.cos(5 * Math.atan2(v - HIGH, u))
    return out * folds * Math.exp(-((r / 1.7) ** 1.3)) * clamp((DOOR - Math.abs(u)) / 0.9) * clamp((OPEN - v) / 0.9)
  }
  // `u` to the right, `v` up from the road, `w` before it.
  const p = (u: number, v: number, w = 0): V3 => atIn(hung, [bulge(u, v) + w, v - OPEN, u])
  const N = 16, M = 13, at = (i: number, j: number, w: number): V3 => p(-DOOR + (i / N) * 2 * DOOR, (j / M) * OPEN, w)
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const [q0, q1, q2, q3] = [at(i, j, 0.08), at(i + 1, j, 0.08), at(i + 1, j + 1, 0.08), at(i, j + 1, 0.08)]
    const m = unit(cross(sub(q2, q0), sub(q3, q1)))
    const front = dot(m, x) > 0 ? m : mul(m, -1)
    s.quad(q0, q1, q2, q3, front, manila, STUFF.folder)
    s.quad(at(i, j, -0.08), at(i, j + 1, -0.08), at(i + 1, j + 1, -0.08), at(i + 1, j, -0.08), mul(front, -1), manila, STUFF.folder)
  }
  // The tear: dark in there, and to both sides of it the paper stands out in points, pale where it is torn.
  const K = 9, STRIPS = 6, opens = clamp(h / 0.07)
  const edge = (i: number, k: number): [number, number] => {
    const u = i / K, wide = i === 0 || i === K ? 0 : (0.4 + 0.95 * Math.sin(u * Math.PI)) * (0.7 + 0.55 * dice(i * 5 + (k > 0 ? 3 : 0)))
    return [k * wide * opens, TEAR[0] + (TEAR[1] - TEAR[0]) * u + (dice(i * 11 + k) - 0.5) * 0.24]
  }
  for (let i = 0; i < K; i++) {
    const [a0, a1, b0, b1] = [edge(i, -1), edge(i + 1, -1), edge(i, 1), edge(i + 1, 1)]
    // In strips, or the flap that bulges between the two would hide it.
    for (let j = 0; j < STRIPS; j++) {
      const at = ([a, b]: [number, number], [c, d]: [number, number], u: number): V3 => p(a + (c - a) * u, b + (d - b) * u, 0.3)
      s.quad(at(a0, b0, j / STRIPS), at(a0, b0, (j + 1) / STRIPS), at(a1, b1, (j + 1) / STRIPS), at(a1, b1, j / STRIPS), x, light, STUFF.flat)
    }
    for (const [k, r0, r1] of [[-1, a0, a1], [1, b0, b1]] as const) {
      const long = (0.95 + 1.05 * dice(i * 7 + k * 3)) * opens, stands = 0.55 + 0.5 * dice(i * 3 + k) + 0.12 * rings(h, 24, 2) * (i % 2 ? 1 : -1)
      const mid: [number, number] = [(r0[0] + r1[0]) / 2, (r0[1] + r1[1]) / 2 + (dice(i + k * 9) - 0.5) * 0.5]
      const [q0, q1] = [p(...r0, 0.3), p(...r1, 0.3)], top = p(mid[0] + k * long * Math.cos(stands), mid[1], 0.3 + long * Math.sin(stands))
      const m = unit(cross(sub(q1, q0), sub(top, q0))), face = dot(m, sub(q0, p(0, mid[1], 0.6))) > 0 ? mul(m, -1) : m
      // To whoever looks its raw inner side, and the outer one to the flap.
      triangle(s, q0, q1, top, face, rim, much > 0.5 ? STUFF.flat : STUFF.folder)
      triangle(s, q0, q1, top, mul(face, -1), manila)
    }
  }
}
function triangle(s: Sink, a: V3, b: V3, c: V3, n: V3, tint: RGB, stuff: number = STUFF.folder): void {
  s.room(3)
  for (const p of [a, b, c]) s.corner(p[0], p[1], p[2], n[0], n[1], n[2], tint, stuff)
}

/** What was the middle of it flies past him. */
const SCRAPS = 34, FLIES = 2.6
function scraps(s: Sink, f: Frame, h: number): void {
  if (h > FLIES) return
  for (let i = 0; i < SCRAPS; i++) {
    const r = (k: number): number => dice(i * 17 + k * 5 + 2), drag = 1.5 + r(1), t = (1 - Math.exp(-drag * h)) / drag
    const from: V3 = [HINGE + 0.6, 1.2 + r(2) * 3.8, (r(3) - 0.5) * 0.9], v: V3 = [5 + 11 * r(4), 1.5 + 6 * r(5), (r(6) - 0.5) * 11]
    const y = Math.max(0.05, from[1] + v[1] * t - 1.9 * h * h), lies = y <= 0.05
    const g = within(f, turned([from[0] + v[0] * t, y, from[2] + v[2] * t], r(7) * 6 + (lies ? 0 : h * 9 * (r(8) - 0.5)), lies ? Math.PI / 2 : h * 13 * (r(9) - 0.5), lies ? 0 : h * 7))
    const k = (0.09 + 0.24 * r(10)) * clamp((FLIES - h) / 0.3), tint = i % 4 ? manila : torn
    const [a, b, c] = [atIn(g, [-k, -k * 0.7, 0]), atIn(g, [k * 1.2, -k * 0.2, 0]), atIn(g, [-k * 0.2, k, 0])]
    triangle(s, a, b, c, g.z, tint)
    triangle(s, a, c, b, mul(g.z, -1), torn)
  }
}
/** And what was in the folder is thrown out at its top, and sails down. */
const SHEETS = 5, SAILS = 4.2
function sheets(s: Sink, f: Frame, h: number): void {
  if (h > SAILS) return
  for (let i = 0; i < SHEETS; i++) {
    const r = (k: number): number => dice(i * 23 + k * 7 + 1), up = 5 + 2.5 * r(1), t = Math.max(0, h - 0.03 * i)
    // Up it goes, and then to and fro like a leaf.
    const falls = Math.max(0, t - 0.55), sways = Math.sin(falls * (2.6 + r(2)) + r(3) * 6) * clamp(falls), y = 10.2 + up * t * Math.exp(-t * 1.5) - 1.75 * falls - 0.35 * Math.abs(sways)
    if (y < 0.05) continue
    const g = within(f, turned([0.8 + (1.2 + 2.2 * r(4)) * t * 0.7, y, (r(5) - 0.5) * 9 + 1.5 * sways], r(6) * 6 + t, 0.9 * sways + (1 - clamp(falls)) * t * 7, Math.PI / 2 + 0.5 * sways))
    const w = 0.72, l = 0.95, q = (u: number, v: number, o: number): V3 => atIn(g, [o, v, u])
    for (const k of [1, -1]) {
      s.quad(q(-w, -l, 0), q(w, -l, 0), q(w, l, 0), q(-w, l, 0), mul(g.x, k), white, STUFF.paper)
      for (const [j, long] of [1.1, 0.8, 1.2, 0.6].entries()) s.quad(q(-0.55, 0.6 - j * 0.32, k * 0.015), q(-0.55 + long, 0.6 - j * 0.32, k * 0.015), q(-0.55 + long, 0.7 - j * 0.32, k * 0.015), q(-0.55, 0.7 - j * 0.32, k * 0.015), mul(g.x, k), INK, STUFF.paper)
    }
  }
}
