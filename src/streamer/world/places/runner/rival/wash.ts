import { add, atIn, box, FLOATS, hex, mul, Sink, stamp, unit, WORLD, type Frame } from '../../../../deadwatch/ending/mesh'
import { write } from '../../../signs'
import { triangles, type P2 } from '../../../signs/cut'
import { heightAt } from '../../../solid'
import { STUFF, type RGB, type State, type V3, type World } from '../../../types'
import { LONG, on } from '../line'
import type { Me } from './state'
import { timeOf } from './way'

// Behind the last thread of the rug somebody has hung out his washing, between two rulers. When one comes over it, there hangs how long it took: a sock for each figure, and for the point the
// sock of a child. His best is on a tea towel beside it; and the other one's, if there is one, on a piece of cardboard, for that is what he is.

/** So far behind the last thread, from where to where across, and how high. */
export const LINE = { far: 17.5, left: -7.2, right: 7.2, high: 8.9 } as const
const end = on(LONG), AHEAD: V3 = [Math.cos(end.yaw), 0, -Math.sin(end.yaw)], RIGHT: V3 = [Math.sin(end.yaw), 0, Math.cos(end.yaw)]
/** So far behind the last thread, so far to the right, and up from there. */
export const behind = (far: number, right: number, up = 0): V3 => add(add([end.x, end.y + up, end.z], AHEAD, far), RIGHT, right)
/** As whoever comes sees it: x to his right, z towards him. */
const FACE: Pick<Frame, 'x' | 'y' | 'z'> = { x: RIGHT, y: [0, 1, 0], z: mul(AHEAD, -1) }

const INK = hex(0x241a30), WOOD: RGB = [1.25, 1, 0.66], MARK = hex(0x4a3423), ROPE = hex(0xf6e7c4), CREAM = hex(0xfff3dc), KRAFT = hex(0xe0ab70), LINEN = hex(0xfff8ea)
const HEELS = [0xd8452f, 0x2f7f8a, 0xf0a92e, 0x2f6ea8, 0x4d8f56].map(hex), PEGS = [0xef4a3a, 0x2f8dee, 0xffc531].map(hex)

/** Which way linen looks, from either side: the sun stands behind it, and comes through. */
const LIT: V3 = unit([0.25, 0.5, -0.8])
/** Flat pieces, seen from both sides: x to the right, y down from the rope is below 0. */
function sheet(s: Sink, line: readonly P2[], c: RGB, z = 0, stuff: number = STUFF.matt): void {
  const all = triangles(line)
  s.room(all.length * 2)
  for (const side of [1, -1]) for (let i = 0; i < all.length; i += 3) for (const k of side > 0 ? [0, 1, 2] : [0, 2, 1]) s.corner(all[i + k]![0], all[i + k]![1], z * side, ...LIT, c, stuff)
}
/** The same words on both sides. */
function words(s: Sink, text: string, x: number, y: number, high: number, wide: number, z = 0.02): void {
  for (const side of [1, -1] as const) write(s, { o: [x, y, z * side], x: [side, 0, 0], y: [0, 1, 0], z: [0, 0, side] }, text, { high, wide, lines: 1, middle: true, fat: 0.85, colour: INK, seed: text.length * 7 + text.charCodeAt(0) })
}
/** Down the front of the leg, round the heel, along the sole, round the toe and up again: hung up by its cuff. */
const SOCK: readonly P2[] = [[-0.58, 0], [-0.56, -1.5], [-0.63, -1.82], [-0.57, -2.12], [-0.36, -2.33], [0.02, -2.38], [0.72, -2.34], [1.16, -2.3], [1.38, -2.14], [1.44, -1.94], [1.36, -1.73], [1.14, -1.6], [0.82, -1.54], [0.64, -1.4], [0.58, -1.15], [0.58, 0]]
const HEEL: readonly P2[] = [[-0.57, -1.52], [-0.63, -1.82], [-0.57, -2.12], [-0.36, -2.33], [0.02, -2.38], [-0.06, -2.05], [-0.26, -1.72]], TOE: readonly P2[] = [[0.98, -2.32], [1.16, -2.3], [1.38, -2.14], [1.44, -1.94], [1.36, -1.73], [1.14, -1.6], [0.98, -1.57], [1.06, -1.95]]
const band = (from: number, to: number, w: number): P2[] => [[-w, from], [-w, to], [w, to], [w, from]]
/** With a heel and a toe of another colour, and two rings. */
function sock(s: Sink, figure: string, i: number): void {
  const c = HEELS[(i * 2 + figure.charCodeAt(0)) % HEELS.length]!
  sheet(s, SOCK, CREAM)
  for (const line of [HEEL, TOE, band(0.03, -0.17, 0.6), band(-0.25, -0.33, 0.585)]) sheet(s, line, c, 0.012)
  words(s, figure, 0, -0.98, 1.16, 1.06)
}
/** That of a child, for the point. */
function little(s: Sink): void {
  sheet(s, SOCK.map(([x, y]): P2 => [x * 0.42, y * 0.42]), CREAM)
  for (const line of [HEEL, TOE, band(0.03, -0.2, 0.6)]) sheet(s, line.map(([x, y]): P2 => [x * 0.42, y * 0.42]), HEELS[0]!, 0.012)
  sheet(s, circle(0, -0.52, 0.16), INK, 0.02)
}
const circle = (x: number, y: number, r: number): P2[] => Array.from({ length: 12 }, (_, i): P2 => [x + Math.cos((i / 12) * 2 * Math.PI) * r, y + Math.sin((i / 12) * 2 * Math.PI) * r])
/** What he has done best; and what he has done better now, struck out. */
function towel(s: Sink, text: string, struck: boolean): void {
  const w = 1.4, h = 1.8
  sheet(s, [[-w, 0], [-w, -h], [w, -h], [w, 0]], LINEN)
  for (const y of [-0.16, -0.27, -h + 0.34, -h + 0.23]) sheet(s, [[-w, y + 0.035], [-w, y - 0.035], [w, y - 0.035], [w, y + 0.035]], HEELS[1]!, 0.012)
  words(s, text, 0, -h / 2, 0.92, w * 1.8)
  if (struck) sheet(s, [[-1.25, -h / 2 - 0.3], [1.25, -h / 2 + 0.16], [1.25, -h / 2 + 0.33], [-1.25, -h / 2 - 0.13]], HEELS[0]!, 0.03)
}
/** Torn off a box. */
function board(s: Sink, text: string): void {
  const w = 1.9, h = 1.85
  sheet(s, [[-w, 0], [-w + 0.05, -h + 0.1], [-w + 0.6, -h], [-0.3, -h + 0.07], [0.5, -h - 0.04], [w, -h + 0.06], [w - 0.04, -0.9], [w, -0.02], [0.6, 0.04]], KRAFT, 0.03, STUFF.card)
  words(s, text, 0, -h / 2, 1.4, w * 1.86, 0.05)
}

const made = new Map<string, Sink>()
/** Each piece is made once. */
const piece = (key: string, make: (s: Sink) => void): Sink => {
  let it = made.get(key)
  if (!it) {
    if (made.size > 40) made.clear()
    made.set(key, (it = new Sink()))
    make(it)
  }
  return it
}
const WIDE = 2.02, POINT = 0.92

/** How far along the rope each piece hangs, and since when. */
interface Hung { at: number; wide: number; since: number; it: Sink }
function hung(me: Me, tick: number): Hung[] {
  const out: Hung[] = [], o = me.other
  if (me.last) {
    const text = timeOf(me.last.ticks), long = [...text].reduce((a, c) => a + (c === '.' ? POINT : WIDE), 0)
    let x = (o ? 3.15 : me.before ? -1.7 : 0.1) - long / 2
    for (const [i, c] of [...text].entries()) {
      const wide = c === '.' ? POINT : WIDE
      out.push({ at: x + wide / 2 - (c === '.' ? 0.1 : 0.32), wide: c === '.' ? 0.18 : 0.44, since: me.last.tick + i * 5, it: c === '.' ? piece('.', little) : piece(`${c}${i}`, (s) => sock(s, c, i)) })
      x += wide
    }
  }
  if (o?.hung) out.push({ at: -5, wide: 1.5, since: o.hung, it: piece(`board ${o.ticks}`, (s) => board(s, timeOf(o.ticks))) })
  if (me.best && (!me.last || me.before)) {
    // While he rides his best one waits for him there. Beside somebody else's there is only room for a small one.
    const now = !!me.last?.ticks && me.last.ticks <= me.best, shown = now ? me.before : me.best, k = o ? 0.72 : 1
    if (shown) out.push({ at: o ? -1.85 : me.last ? 5.2 : 0, wide: 1.1 * k, since: me.last ? me.last.tick + 26 : -1e6, it: piece(`towel ${shown} ${now} ${k}`, (s) => { const all = new Sink(); towel(all, timeOf(shown), now); stamp(s, all, WORLD, k) }) })
  }
  return out.filter((h) => tick >= h.since)
}
const sag = (x: number): number => { const u = (x - LINE.left) / (LINE.right - LINE.left); return LINE.high - 0.9 * 4 * u * (1 - u) }

const rulers = (w: World): Sink => piece(`rulers ${w.map.id}`, (s) => {
  for (const [x, turn] of [[LINE.left, 0.1], [LINE.right, -0.14]] as const) {
    const foot = behind(LINE.far, x), y = heightAt(w.land, foot[0], foot[2]) - end.y, f: Frame = { ...FACE, o: behind(LINE.far, x, 0) }, high = LINE.high + 0.7, mid = (high + y - 0.8) / 2, half = (high - y + 0.8) / 2
    const c = Math.cos(turn), n = Math.sin(turn), g: Frame = { o: add(f.o, [0, 1, 0], mid), x: add(mul(f.x, c), f.z, n), y: f.y, z: add(mul(f.z, c), f.x, -n) }
    box(s, g, [0.42, half, 0.05], WOOD, STUFF.wood)
    for (let k = 0; k * 0.34 < half * 2 - 1.2; k++) {
      const long = k % 5 ? 0.26 : 0.48, p = (x: number, y: number): V3 => atIn(g, [0.42 - x, half - 0.25 - k * 0.34 + y, 0.056])
      s.quad(p(long, -0.022), p(0, -0.022), p(0, 0.022), p(long, 0.022), g.z, MARK, STUFF.matt)
      if (k % 10 === 0) write(s, { ...g, o: p(0.64, 0) }, String(50 - k), { high: 0.28, middle: true, colour: MARK, fat: 0.7, far: 1 })
    }
  }
})

export function wash(s: Sink, me: Me, state: State, w: World): void {
  const t = state.tick / 60, put = (it: Sink): void => { s.room(it.n / FLOATS); s.data.set(it.data.subarray(0, it.n), s.n); s.n += it.n }
  put(rulers(w))
  const n = 12, rope = (i: number): V3 => { const x = LINE.left + ((LINE.right - LINE.left) * i) / n; return behind(LINE.far, x, sag(x)) }
  for (let i = 0; i < n; i++) {
    const [a, b] = [rope(i), rope(i + 1)], x = add(b, a, -1), l = Math.hypot(...x), go = mul(x, 1 / l), up: V3 = [-go[1] * RIGHT[0], Math.hypot(go[0], go[2]), -go[1] * RIGHT[2]]
    box(s, { o: mul(add(a, b), 0.5), x: go, y: up, z: FACE.z }, [l / 2 + 0.02, 0.035, 0.035], ROPE, STUFF.matt)
  }
  // Whoever comes by under it takes it with him.
  const [x, , z] = behind(LINE.far, 0), r = state.ride, far = Math.hypot(r.at[0] - x, r.at[2] - z), wind = Math.max(0, 1 - far / 8) * Math.min(1, Math.abs(r.v) / 10)
  for (const [i, h] of hung(me, state.tick).entries()) {
    const age = state.tick - h.since, falls = age > 60 ? 1 : 1 - Math.exp(-age / 6) * Math.cos(age * 0.34), a = -(0.07 + 0.06 * Math.sin(t * 1.7 + i * 1.3) + 0.03 * Math.sin(t * 4.1 + i * 2.1) + wind * (0.55 + 0.16 * Math.sin(t * 13 + i)) + (1 - falls) * 0.4)
    const [c, k] = [Math.cos(a), Math.sin(a)], o = behind(LINE.far, h.at, sag(h.at) - 0.03)
    stamp(s, h.it, { o, x: FACE.x, y: add(mul(FACE.y, c), FACE.z, k), z: add(mul(FACE.z, c), FACE.y, -k) }, [1, Math.max(0.04, falls), 1])
    for (const side of [-1, 1]) box(s, { ...FACE, o: add(add(o, RIGHT, side * h.wide), [0, 1, 0], 0.02) }, [0.07, 0.26, 0.09], PEGS[(i + (side > 0 ? 1 : 0)) % 3]!, STUFF.gloss)
  }
}
