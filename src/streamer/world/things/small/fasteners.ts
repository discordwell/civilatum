import { clamp, hex, lerp, mix3, Sink, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { about, blot, net, paint, TAU, turnedOn, turnedOut, worn } from './form'
import { laid, small } from './made'

// What was left over when the desk was put together.

const zinc = worn(hex(0x767a7a), { under: hex(0xb3b4ae), rubbed: 0.9, dirt: hex(0x4a3a2c), dirty: 1, blots: 0.14, size: 0.12, dust: 0.05 })
const rusty = (much: number) => (p: V3, n: V3, deep: number) => mix3(zinc(p, n, deep), hex(0x7a3f1f), much * clamp(blot(p, 0.09, 4) * 2.2 - 0.8 + deep * 2))

/** From far away one sees its bright edges and hardly what lies between them. */
const shiny = (much: number) => (p: V3, n: V3, deep: number) => mix3(rusty(much)(p, n, deep), hex(0xb3b4ae), 0.55)

/** The cross in a screw's head: how far it reaches at a quarter's angles, its corners among them. */
const CROSS = [[0, 0.058], [0.2205, 0.0594], [0.45, 0.0299], [TAU / 8, 0.0184], [TAU / 4 - 0.45, 0.0299], [TAU / 4 - 0.2205, 0.0594]] as const
function screwed(s: Sink, far: boolean): void {
  // Upright, its head on top, its point at 0.
  const part = new Sink(), HEAD = 0.6, core = 0.034, r = (y: number) => core * clamp(y / 0.1, 0.04) ** 0.8
  paint(part, turnedOn((far ? [[0, 0], ...Array.from({ length: 15 }, (_, i) => [0.045 + i * 0.031, i % 2 ? 0.03 : 0.03 + 0.03 * Math.min(1, 0.5 + i / 6)]), [0.51, 0.036], [HEAD, 0.042]] : [[0, 0], [0.03, r(0.03)], [0.06, r(0.06)], [0.1, core], [0.5, core], [0.52, 0.04], [HEAD, 0.042]]) as [number, number][], far ? 5 : 14), far ? (p, q, deep) => mix3(shiny(0.6)(p, q, deep), hex(0x4d4038), p[1] < 0.5 && Math.hypot(p[0], p[2]) < 0.036 ? 0.7 : 0) : rusty(0.8), { stuff: STUFF.metal, soft: far ? 75 : 40 })
  // The thread is one ridge that winds up: thin at the point, and running out below the smooth neck. From far away it is as many rings, and dark between them.
  if (!far) {
    const turns = 8.5, n = Math.round(turns * 13), from = 0.012, to = 0.5
    const ridge = net(n, 2, (u, v) => {
      const a = -u * turns * TAU, k = Math.round(v * 2), y = from + u * (to - from), fade = Math.min(1, u * 9, (1 - u) * 14)
      const wide = r(y) + (k === 1 ? 0.027 * fade : -0.004), up = (k - 1) * 0.017 * Math.max(0.25, fade)
      return [Math.sin(a) * wide, y + up, Math.cos(a) * wide]
    })
    paint(part, turnedOut(ridge), rusty(0.7), { stuff: STUFF.metal, soft: 30 })
  }
  // A round head with a cross pressed into it, and what turned it has slipped there.
  const n = about(far, 26, 8)
  paint(part, turnedOn([[HEAD - 0.012, 0.04], [HEAD, 0.1], [HEAD + 0.012, 0.106], [HEAD + 0.02, 0.104]], n), zinc, { stuff: STUFF.metal, soft: 40 })
  const dome = (r: number) => HEAD + 0.024 + 0.052 * (1 - (r / 0.106) ** 2.6)
  if (far) paint(part, turnedOn([[HEAD + 0.02, 0.104], [HEAD + 0.07, 0.05], [HEAD + 0.07, 0]], n), zinc, { stuff: STUFF.metal, soft: 60 })
  else paint(part, net(24, 7, (u, v) => {
    const i = Math.round(u * 24) % 24, [a, reach] = CROSS[i % 6]!, at = a + Math.floor(i / 6) * TAU / 4, row = Math.round(v * 7)
    const r = row < 5 ? lerp(0.104, reach, [0, 0.2, 0.5, 0.9, 1][row]!) : row < 7 ? reach * 0.8 : 0
    return [Math.sin(at) * r, row < 4 ? dome(r) : row === 4 ? dome(r) - 0.004 : HEAD + 0.032, Math.cos(at) * r]
  }, { round: true }), (p, q, deep) => (p[1] < HEAD + 0.04 && Math.hypot(p[0], p[2]) < 0.06 ? hex(0x2c2724) : zinc(p, q, deep)), { stuff: STUFF.metal, soft: 42 })
  // On the edge of its head and its point.
  laid(s, part, turned([0.33, 0, 0], 0, 0, Math.PI / 2 - Math.atan2(0.104, HEAD)))
}
export const screw = small('screw', [0.7, 0.215, 0.215], screwed, { floor: 'metal' })

function drawNut(s: Sink, far: boolean): void {
  const H = 0.062, hole = 0.071, n = far ? 12 : 48
  // One skin: up through its hole, out over the top, down its six sides, and in again below. Its corners were turned off above and below.
  const six = (a: number) => 0.13 / Math.cos((((a / TAU) * 6) % 1 - 0.5) * TAU / 6)
  const turnedOff = (r: number) => H - Math.max(0, r - 0.128) * 0.85
  const rows = far ? 5 : 10
  paint(s, turnedOut(net(n, rows, (u, v) => {
    const a = (Math.round(u * n) / n) * TAU, r = six(a), row = Math.round(v * rows) % rows
    const [k, y] = far ? [[hole, -H], [hole, H], [0.122, H], [r, H * 0.72], [r, -H]][row]! : [[hole, -H + 0.012], [hole, H - 0.012], [hole + 0.013, H], [0.105, H], [0.127, H], [r, turnedOff(r)], [r, -turnedOff(r)], [0.127, -H], [0.105, -H], [hole + 0.013, -H]][row]!
    return [Math.sin(a) * k!, H + y!, Math.cos(a) * k!]
  }, { round: true, tube: true })), (far ? shiny : rusty)(0.45), { stuff: STUFF.metal, soft: 33 })
  if (far) {
    // It is dark down there.
    paint(s, turnedOut(net(8, 1, (u, v) => [Math.sin(u * TAU) * (hole - 0.004), v ? 2 * H - 0.02 : 0.004, Math.cos(u * TAU) * (hole - 0.004)], { round: true })), hex(0x3b322c))
    return
  }
  const turns = 4, ridge = net(turns * 20, 2, (u, v) => {
    const a = u * turns * TAU, k = Math.round(v * 2), y = 0.014 + u * (2 * H - 0.03), wide = hole + (k === 1 ? -0.013 : 0.003)
    return [Math.sin(a) * wide, y + (k - 1) * 0.0125, Math.cos(a) * wide]
  })
  paint(s, turnedOut(ridge), rusty(1.6), { stuff: STUFF.metal, soft: 30 })
}
export const nut = small('nut', [0.3, 0.125, 0.26], drawNut, { floor: 'metal' })
