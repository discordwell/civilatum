import { atIn, hex, Sink, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, lathe } from '../../../roll/props/kit'
import { boxOf, holds, type Drawn } from '../../land/kept'
import { say } from '../../ride/moments'
import { STUFF, type Shot, type State, type Wheel, type World } from '../../types'
import { bottom, ways, type Kind } from './kind'

// A thick marker, its cap off. What its tip leaves on the ground the rind rolls out: one line, wherever he goes, until it is dry. All of it lies there as long as he writes, and a good while after, whoever
// has the marker then; one sees it from everywhere, as bright from the sky as beside him, and in the window called Trash.

export const INKY = hex(0xff2d87)
const body = hex(0xfbf4ea), grip = hex(0x2b2440), felt = hex(0xc91a63)
/** Metres in it, and metres of line there are at most: then what was drawn first goes. Ticks all of it stays after the last stroke, and how long it takes to go. */
const HOLDS = 1500, MOST = 3000, STAYS = 10 * 3600, GOES = 240
/** Half as wide as it writes, and how far from the middle of his way. */
const WIDE = 0.33, ASIDE = 0.1
/** A point at least and at most every so many metres: sooner where it bends or goes up and down by so much. A new stretch begins where the last one ends, after so many. */
const NEXT = [0.32, 1.1] as const, BENDS = 0.06, LONG = 40
/** After so many metres of a line he sees it, that far behind him, and then looks at you. */
const SEES = 9, BACK = 5
/** On a lawn it writes on grass that he has rolled flat, and that stays down under the ink (draw/tread.ts). */
const LAWN = 0.06

export const pen: Kind = {
  id: 'pen', says: 'scribble', foot: 0, mid: 0.8,
  rim: [[-0.12, 1.07], [0.12, 1.07]],
  rides(g, s, w, r, c) {
    const down = bottom(r)
    // Its tail hangs out to his left, and pulls there when it is low.
    c.tug = r.air ? 0 : -1.1 * Math.max(0, Math.cos(down)) * Math.min(1, Math.abs(r.v) / 3)
    writes(g, s, w, r, (!r.air || !!s.rail) && !s.fall && r.wet < 0.1 && g.n < HOLDS)
  },
  draw: (sink, f) => {
    // From the corner on his left to the rim, a little right of the middle.
    const [a, b]: [V3, V3] = [[0, 0.36, -1.02], [0, 1.08, ASIDE]]
    marker(sink, upTo(f, a, b), Math.hypot(b[1] - a[1], b[2] - a[2]))
  },
  lies(sink, f, m) {
    // It stands on its tip and draws a flower, again and again.
    const t = m.t * 1.6, r = 0.55 * Math.cos(t * 2.5)
    const tip: V3 = [Math.cos(t) * r, 0.02, Math.sin(t) * r]
    const top: V3 = [tip[0] * 0.55 + 0.22, 1.5 + 0.12 * m.glad * Math.sin(m.t * 9), tip[2] * 0.55 - 0.3]
    for (let i = 0; i < 70; i++) {
      const p = (k: number): V3 => { const q = (k / 70) * 4 * Math.PI, d = 0.55 * Math.cos(q * 2.5); return [Math.cos(q) * d, 0.035, Math.sin(q) * d] }
      const [a, b] = [p(i), p(i + 1)], d = unit([b[0] - a[0], 0, b[2] - a[2]]), n: V3 = [-d[2] * 0.055, 0, d[0] * 0.055]
      const q = (v: V3, k: number): V3 => atIn(f, [v[0] + n[0] * k, v[1], v[2] + n[2] * k])
      sink.quad(q(a, -1), q(b, -1), q(b, 1), q(a, 1), f.y, INKY, STUFF.flat)
    }
    marker(sink, upTo(f, top, tip), Math.hypot(top[0] - tip[0], top[1] - tip[1], top[2] - tip[2]))
  },
}

/** y from b to a, its tip in b. */
function upTo(f: Frame, a: V3, b: V3): Frame {
  const y = unit([a[0] - b[0], a[1] - b[1], a[2] - b[2]])
  const x = unit([y[1], -y[0], 0]), z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  const d = (v: V3): V3 => [f.x[0] * v[0] + f.y[0] * v[1] + f.z[0] * v[2], f.x[1] * v[0] + f.y[1] * v[1] + f.z[1] * v[2], f.x[2] * v[0] + f.y[2] * v[1] + f.z[2] * v[2]]
  return { o: atIn(f, b), x: d(x), y: d(y), z: d(z) }
}
function marker(s: Sink, f: Frame, long: number): void {
  lathe(s, f, [[0, 0.03], [0.02, 0.075], [0.13, 0.1]], felt, 14, 0, 'none')
  lathe(s, f, [[0.13, 0.115, grip], [0.3, 0.17, grip], [0.36, 0.2, INKY], [0.46, 0.215, body], [long - 0.3, 0.215, INKY], [long - 0.27, 0.235], [long + 0.12, 0.225], [long + 0.16, 0.19]], body, 20, 1, 'top')
}

// ---- what it has written

/** A stretch of it: the tick at which it was done, below 0 while he is at it, and then points, three numbers each. The last of its points goes along with him. */
function writes(g: { n: number; tick: number }, s: State, w: World, r: Wheel, on: boolean): void {
  const ink = (s.gifts!.ink ??= []), last = ink.at(-1)
  if (!on) {
    if (last && last[0]! < 0) last[0] = s.tick
    return
  }
  const { right } = ways(r), [x, z] = [r.at[0] + right[0] * ASIDE, r.at[2] + right[2] * ASIDE], found = w.solid.under(x, r.at[1] + 0.6, z)
  // What he rolls on where nothing solid is, a rainbow for one, is as high as he is.
  const floor = !s.rail && found && found.y > r.at[1] - 0.5 ? found : null, now = [x, (floor?.y ?? r.at[1]) + (floor?.floor === 'grass' ? LAWN : 0), z].map((v) => Math.round(v * 100) / 100)
  if (!last || last[0]! >= 0) return void ink.push([-1, ...now, ...now])
  const n = last.length, [ax, ay, az] = [last[n - 6]!, last[n - 5]!, last[n - 4]!], far = Math.hypot(now[0]! - ax, now[2]! - az)
  // Somebody has set him down elsewhere.
  if (far > 4) return void ((last[0] = s.tick), ink.push([-1, ...now, ...now]))
  last.splice(n - 3, 3, ...now)
  if (far < NEXT[0]) return
  // From the point before the last one: does it bend here?
  const [bx, by, bz] = n > 7 ? [ax - last[n - 9]!, ay - last[n - 8]!, az - last[n - 7]!] : [0, 0, 0], was = Math.hypot(bx, bz), [dx, dy, dz] = [now[0]! - ax, now[1]! - ay, now[2]! - az]
  const turns = was ? Math.abs(Math.atan2(bx * dz - bz * dx, bx * dx + bz * dz)) : 1, rises = Math.abs(dy - (was ? (by / was) * far : 0))
  if (far < NEXT[1] && turns < BENDS && rises < 0.03) return
  g.n += far
  if (g.n >= SEES && g.n - far < SEES) say(s, 'scribble', 2, [r.at[0] - Math.cos(r.yaw) * BACK, r.at[1], r.at[2] + Math.sin(r.yaw) * BACK])
  if (g.n >= HOLDS) return void (say(s, 'dry', 2, r.at), (last[0] = s.tick))
  if ((n - 1) / 3 < LONG) return void last.push(...now)
  last[0] = s.tick
  ink.push([-1, ...now, ...now])
}
/** How long a stretch is, about. */
const longOf = (d: number[]): number => { let sum = 0; for (let i = 4; i < d.length; i += 3) sum += Math.hypot(d[i]! - d[i - 3]!, d[i + 2]! - d[i - 1]!); return sum }
/** It goes all at once, or a picture would lose its first ear before its second one is drawn. */
export function fades(s: State): void {
  const g = s.gifts!
  if (!g.ink?.length || s.tick % 30) return
  const last = g.ink.at(-1)![0]!
  if (last >= 0 && s.tick - last > STAYS) return void (g.ink = undefined)
  if (g.ink.length > MOST / (NEXT[1] * LONG) && g.ink.reduce((sum, d) => sum + longOf(d), 0) > MOST) g.ink.shift()
}

// What is done stays as it was drawn, on the graphics card too (land/kept.ts), some stretches together; only the one he is at is drawn anew.
const PAGE = 6
/** So many times as wide it is drawn from so many metres away, in steps nobody sees: a line thinner than two pixels nobody would see from the sky. */
const broad = (away: number): number => Math.round(10 * (1 + Math.max(0, away - 55) / 75)) / 10
interface Page { one: Drawn; first: number[]; n: number; wide: number }
const pages = new WeakMap<number[], Page>()
const flat: V3 = [0, 1, 0], sheet = new Sink()
export function drawInk(sink: Sink, s: State, shot: Shot): void {
  const ink = s.gifts?.ink
  if (!ink?.length) return
  const last = ink.at(-1)![0]!, left = last < 0 ? 1 : Math.min(1, (STAYS - (s.tick - last)) / GOES)
  if (left <= 0) return
  const done = last < 0 ? ink.length - 1 : ink.length
  for (let i = 0; i < done; i += PAGE) {
    const all = ink.slice(i, Math.min(done, i + PAGE)), [first] = all as [number[]], was = pages.get(first), mid = all[all.length >> 1]!
    const away = Math.hypot(mid[1]! - shot.at[0], mid[2]! - shot.at[1], mid[3]! - shot.at[2]), wide = broad(away) * left
    if (was?.n === all.length && was.wide === wide) { holds(sink, was.one); continue }
    sheet.clear()
    for (const d of all) stroke(sheet, d, wide)
    const one: Drawn = { data: sheet.data.slice(0, sheet.n), n: sheet.n, made: (was?.one.made ?? 0) + 1, tick: s.tick, every: 1, soft: [], ...boxOf(sheet.data, 0, sheet.n) }
    // The painter knows it by the object it is.
    const page = was ? Object.assign(was, { n: all.length, wide }) : { one, first, n: all.length, wide }
    if (was) Object.assign(was.one, one)
    pages.set(first, page)
    holds(sink, page.one)
  }
  if (last < 0) { const d = ink.at(-1)!; stroke(sink, d, broad(Math.hypot(d[1]! - shot.at[0], d[2]! - shot.at[1], d[3]! - shot.at[2]))) }
}
/** One stretch, on the ground. Its colour is its own, in the shade, at night and through any haze: it is that kind of marker. */
function stroke(sink: Sink, d: number[], much: number): void {
  const points = (d.length - 1) / 3, at3 = (i: number): V3 => [d[1 + i * 3]!, d[2 + i * 3]! + 0.045 * (0.5 + 0.5 * much), d[3 + i * 3]!]
  let was: [V3, V3] | null = null
  for (let i = 0; i < points; i++) {
    const a = at3(Math.max(0, i - 1)), b = at3(Math.min(points - 1, i + 1)), p = at3(i), l = Math.hypot(b[0] - a[0], b[2] - a[2])
    if (!l) continue
    // Nobody draws a line that is as wide everywhere.
    const k = (WIDE * much * (1 + 0.1 * Math.sin(p[0] * 1.7 + p[2] * 1.3))) / l, n: V3 = [-(b[2] - a[2]) * k, 0, (b[0] - a[0]) * k]
    const now: [V3, V3] = [[p[0] + n[0], p[1], p[2] + n[2]], [p[0] - n[0], p[1], p[2] - n[2]]]
    if (was) sink.quad(was[0], now[0], now[1], was[1], flat, INKY, STUFF.screen)
    was = now
  }
}
