import { atIn, cross, hex, mul, Sink, tube, unit, FLOATS } from '../../../../deadwatch/ending/mesh'
import { write } from '../../../signs'
import { STUFF, type Frame, type RGB, type V3, type World } from '../../../types'
import { photograph, type Photo } from './photo'
import { timeOf } from './way'

// The cardboard he is glued onto: as thick as two fingers, cut round him, a broomstick taped to its back, and his time on a sheet of paper. It bends in the wind and flutters where it flies.

const KRAFT = hex(0xc08a55), CUT = hex(0xe2b684), PAPER = hex(0xfbf4e4), SHEET = hex(0xfffdf4), TAPE = hex(0xd9c27a), INK = hex(0x241a30), WOOD = hex(0xd9a765)
/** So thick it is; and where on it the sheet with his time is taped, and how large that is. */
const DEEP = 0.08, TIME = { x: 0.02, y: 0.86, wide: 0.92, high: 0.42 } as const

/** Every corner of it once, and which three are a triangle, of what colour and stuff. */
interface Made { x: Float32Array; y: Float32Array; z: Float32Array; ix: Uint16Array; c: Float32Array; stuff: Uint8Array; /** 1 it looks at you, -1 away; 0 its edge, that looks out along x and y. */ way: Int8Array; ex: Float32Array; ey: Float32Array; photo: Photo }

function made(w: World, hats: readonly string[], ticks: number): Made {
  const photo = photograph(w, hats), at: [number, number, number][] = [], known = new Map<string, number>()
  const ix: number[] = [], c: number[] = [], stuff: number[] = [], way: number[] = [], ex: number[] = [], ey: number[] = []
  const corner = (x: number, y: number, z: number, colour: readonly number[], what: number, looks: number, nx = 0, ny = 0): void => {
    const key = `${Math.round(x * 2000)} ${Math.round(y * 2000)} ${Math.round(z * 4000)}`
    let i = known.get(key)
    if (i === undefined) known.set(key, (i = at.push([x, y, z]) - 1))
    ix.push(i)
    c.push(colour[0]!, colour[1]!, colour[2]!)
    stuff.push(what)
    way.push(looks)
    ex.push(nx)
    ey.push(ny)
  }
  const { print, sheet, edge } = photo
  for (let i = 0; i < print.n; i++) corner(print.at[i * 3]!, print.at[i * 3 + 1]!, print.at[i * 3 + 2]!, print.c.subarray(i * 3, i * 3 + 3) as unknown as number[], STUFF.matt, 1)
  for (const [x, y] of sheet) corner(x, y, 0, PAPER, STUFF.matt, 1)
  for (let i = 0; i < sheet.length; i += 3) for (const k of [0, 2, 1]) corner(sheet[i + k]![0], sheet[i + k]![1], -DEEP, KRAFT, STUFF.card, -1)
  for (const [i, p] of edge.entries()) {
    const q = edge[(i + 1) % edge.length]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, [nx, ny] = [(q[1] - p[1]) / l, (p[0] - q[0]) / l]
    for (const [e, z] of [[p, 0], [p, -DEEP], [q, -DEEP], [p, 0], [q, -DEEP], [q, 0]] as const) corner(e[0], e[1], z, CUT, STUFF.card, 0, nx, ny)
  }
  // Written, taped on, a little crooked.
  const [cs, sn] = [Math.cos(0.07), Math.sin(0.07)], on = (x: number, y: number): [number, number] => [TIME.x + x * cs - y * sn, TIME.y + x * sn + y * cs]
  const flat = (x0: number, y0: number, x1: number, y1: number, z: number, colour: RGB, n: number): void => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]
      for (const [x, y] of [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]] as const) corner(...on(x, y), z, colour, STUFF.matt, 1)
    }
  }
  flat(-TIME.wide, -TIME.high, TIME.wide, TIME.high, 0.105, SHEET, 4)
  for (const k of [-1, 1]) flat(k * TIME.wide - 0.14, TIME.high - 0.11, k * TIME.wide + 0.14, TIME.high + 0.11, 0.115, TAPE, 1)
  const pen = new Sink()
  write(pen, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, timeOf(ticks), { high: 0.6, wide: TIME.wide * 1.75, lines: 1, middle: true, fat: 1, colour: INK, seed: ticks % 97 })
  for (let i = 0; i < pen.n; i += FLOATS) corner(...on(pen.data[i]!, pen.data[i + 1]!), 0.115, INK, STUFF.matt, 1)
  return { x: Float32Array.from(at, (p) => p[0]), y: Float32Array.from(at, (p) => p[1]), z: Float32Array.from(at, (p) => p[2]), ix: Uint16Array.from(ix), c: Float32Array.from(c), stuff: Uint8Array.from(stuff), way: Int8Array.from(way), ex: Float32Array.from(ex), ey: Float32Array.from(ey), photo }
}

let last: { key: string; it: Made } | null = null
/** One at a time: there is only ever one friend. */
const cardOf = (w: World, hats: readonly string[], ticks: number): Made => {
  const key = `${hats.join()} ${ticks}`
  if (last?.key !== key) last = { key, it: made(w, hats, ticks) }
  return last.it
}
/** How it is bent: its sides away from you, its top away from you, how it flutters; and how far it is folded over at his waist, towards you, in radians. */
export interface Bent { sides: number; top: number; waves: number; at: number; fold: number }
/** So high is his waist: he bows, and his cheese does not. */
const WAIST = 2.15

let room = new Float32Array(0)
/** `f`: where it stands on the ground, x to the right of whoever looks at its picture, z towards him. */
export function drawCard(s: Sink, w: World, f: Frame, hats: readonly string[], ticks: number, bent: Bent): void {
  const m = cardOf(w, hats, ticks), n = m.x.length, tall = m.photo.high[1], [fc, fs] = [Math.cos(bent.fold), Math.sin(bent.fold)]
  if (room.length < n * 6) room = new Float32Array(n * 6)
  for (let i = 0; i < n; i++) {
    const x = m.x[i]!, h = m.y[i]! / tall, a = 1.4 * x + 1.1 * m.y[i]! - bent.at, wave = bent.waves * (0.25 + h)
    let y = m.y[i]!, z = m.z[i]! - bent.sides * x * x - bent.top * h * h + wave * Math.sin(a)
    // How steep it is there: which way it looks.
    const dx = -2 * bent.sides * x + 1.4 * wave * Math.cos(a), dy = (-2 * bent.top * h) / tall + 1.1 * wave * Math.cos(a), l = 1 / Math.sqrt(1 + dx * dx + dy * dy)
    let [ny, nz] = [-dy, 1]
    if (bent.fold && y > WAIST) {
      const up = y - WAIST
      ;[y, z, ny, nz] = [WAIST + up * fc - z * fs, z * fc + up * fs, ny * fc - nz * fs, nz * fc + ny * fs]
    }
    for (let k = 0; k < 3; k++) {
      room[i * 6 + k] = f.o[k]! + f.x[k]! * x + f.y[k]! * y + f.z[k]! * z
      room[i * 6 + 3 + k] = (f.z[k]! * nz - f.x[k]! * dx + f.y[k]! * ny) * l
    }
  }
  const all = m.ix.length
  s.room(all)
  const d = s.data
  let q = s.n
  for (let i = 0; i < all; i++) {
    const at = m.ix[i]! * 6, way = m.way[i]!
    d[q] = room[at]!
    d[q + 1] = room[at + 1]!
    d[q + 2] = room[at + 2]!
    // A photograph is meant to be seen: with the sun behind it it still has the light of the sky.
    for (let k = 0; k < 3; k++) d[q + 3 + k] = way > 0 ? room[at + 3 + k]! * 0.8 + (k === 1 ? 0.6 : 0) : way ? -room[at + 3 + k]! : f.x[k]! * m.ex[i]! + f.y[k]! * m.ey[i]!
    d[q + 6] = m.c[i * 3]!
    d[q + 7] = m.c[i * 3 + 1]!
    d[q + 8] = m.c[i * 3 + 2]!
    d[q + 9] = m.stuff[i]!
    q += FLOATS
  }
  s.n = q
}
/** The broomstick: from whoever holds it, up its back, with two strips of tape across. `hand` null: nobody does. */
export function drawStick(s: Sink, f: Frame, hand: V3 | null): void {
  const back = (y: number, z = -DEEP - 0.07): V3 => atIn(f, [0.05, y, z]), ring = (o: V3, y: V3): Parameters<typeof tube>[1][number] => { const x = unit(cross(y, f.z)); return { o, x, z: cross(x, y), rx: 0.075, rz: 0.075 } }
  const low = back(0.35), from = hand ?? back(-1.1), way = unit([low[0] - from[0], low[1] - from[1], low[2] - from[2]])
  tube(s, [ring(from, way), ring(low, way), ring(back(0.5), f.y), ring(back(2.3), f.y)], { c: WOOD, stuff: STUFF.matt, segs: 7 })
  for (const y of [0.75, 1.9]) {
    const n = mul(f.z, -1), p = (x: number, up: number, z: number): V3 => atIn(f, [0.05 + x, y + up + x * 0.12, -DEEP - z])
    for (const [a, b, za, zb] of [[-0.42, -0.09, 0.01, 0.15], [-0.09, 0.09, 0.155, 0.155], [0.09, 0.42, 0.15, 0.01]] as const) s.quad(p(b, -0.12, zb), p(a, -0.12, za), p(a, 0.12, za), p(b, 0.12, zb), n, TAPE, STUFF.gloss)
  }
}
