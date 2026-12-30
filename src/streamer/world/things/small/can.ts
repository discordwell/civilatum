import { atIn, clamp, cross, hex, mix3, Sink, sub, turned, unit, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { blot, lamina, moved, net, paint, placed, printed, roundIt, scribbled, TAU, tone, turnedOn, turnedOut, worn, type Form, type P2, type Page } from './form'
import { boxes, laid, small } from './made'

// BUZZ. He drank eleven of them.

const R = 0.55, TALL = 2.2
const yellow = hex(0xe0a21c), black = hex(0x2b2422), tin = hex(0x868b8d)
/** How far out its wall is, at a height. */
const wall = (y: number): number => (y < 0.16 ? 0.47 + 0.08 * Math.sin((y / 0.16) * TAU / 4) : y < 1.9 ? R : R - 0.105 * (0.5 - 0.5 * Math.cos(clamp((y - 1.9) / 0.2) * TAU / 2)))
const outside = (far: boolean, fine: number): [number, number][] => {
  const n = fine, up: [number, number][] = far ? [[0, 0], [0, 0.42], [0.17, R], [0.172, R]] : [[0.13, 0], [0.03, 0.36], [0, 0.4], [0, 0.43], [0.03, 0.46], [0.08, 0.51], [0.15, 0.546], [0.17, 0.548], [0.172, 0.548]]
  for (let i = far ? 1 : 0; i <= n; i++) up.push([0.2 + (i / n) * 1.7, R])
  return [...up, ...(far ? [[1.92, R], [1.922, R], [2.12, 0.45], [TALL, 0.47], [2.1, 0.43]] : [[1.92, wall(1.92)], [1.922, wall(1.922)], [1.96, wall(1.96)], [2.02, wall(2.02)], [2.1, 0.445], [2.13, 0.45], [2.165, 0.482], [2.19, 0.478], [TALL, 0.462], [2.185, 0.446], [2.12, 0.436], [2.085, 0.42]]) as [number, number][]]
}
/** What is printed on it: yellow, with a silver neck and foot. */
const label = (p: V3, n: V3, deep: number): RGB => {
  if (p[1] < 0.171 || p[1] > 1.921) return worn(tin, { dirt: hex(0x4a3f33), blots: 0.12 })(p, n, deep)
  return worn(yellow, { under: hex(0xb4b2a8), rubbed: 0.7, dirt: hex(0x4b3417), dirty: 0.8, blots: 0.1, size: 0.4, dust: 0.1 })(p, n, deep)
}
/** The form pushed about; whoever paints it is told where each point was before. */
function pushed(form: Form, to: (p: V3) => V3): { form: Form; was: (p: V3) => V3 } {
  const next = moved(form, to), name = (p: V3) => p.map((v) => Math.round(v * 1e4)).join(), old = new Map(next.at.map((p, i) => [name(p), form.at[i]!]))
  return { form: next, was: (p) => old.get(name(p)) ?? p }
}
/** A page that went along with it. */
const pushedPage = (page: Page, to: (p: V3) => V3): Page => (x, y) => {
  const at = (u: number, v: number) => to(page(u, v).o), o = at(x, y), across = unit(sub(at(x + 0.01, y), o)), out = unit(cross(across, sub(at(x, y + 0.01), o)))
  return { o, x: across, y: cross(out, across), z: out }
}
const oval = (x: number, y: number, w: number, h: number, n: number): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * w, y + Math.sin(i / n * TAU) * h] as const)
/** The ring one pulls, its rivet at the origin, lying as it lies on the lid. */
function pull(s: Sink, f: Frame, far: boolean, alone = false): void {
  const metal = worn(tone(tin, 1.05), { dirt: hex(0x4a3f33) }), n = far ? 9 : 18
  const shape = lamina(oval(0.09, 0, 0.2, 0.135, n), { thick: 0.026, soft: far ? 0 : 0.012, steps: alone ? 2 : 1, holes: far && !alone ? [] : [oval(0.165, 0, 0.082, 0.078, far ? 6 : 12)] })
  paint(s, placed(moved(shape, ([x, y, z]) => [x, y + 0.018 + 0.05 * clamp(x) * clamp(x + 0.1) * 4, z]), f), metal, { stuff: STUFF.metal, soft: 60 })
  if (!far) paint(s, placed(turnedOn([[0, 0.036], [0.036, 0.034], [0.044, 0.022], [0.046, 0]], 10), f), metal, { stuff: STUFF.metal, soft: 60 })
}
const ink = worn(black, { under: hex(0x8d8468), rubbed: 0.6, blots: 0.16, size: 0.3, dust: 0.1 })
function drawCan(s: Sink, far: boolean, crushed: boolean): void {
  const n = far ? (crushed ? 13 : 10) : 28, to = crushed ? crush : (p: V3) => p, body = pushed(turnedOn(outside(far, crushed ? (far ? 6 : 14) : far ? 1 : 4), n), to)
  paint(s, body.form, (p, q, deep) => label(body.was(p), q, deep), { stuff: STUFF.metal, soft: crushed ? (far ? 40 : 21) : 40 })
  // Its lid has a mouth, and it is dark in there.
  const lid = lamina(oval(0, 0, 0.425, 0.425, n), { thick: 0.012, holes: [oval(-0.19, 0, 0.13, 0.165, far ? 6 : 14)], fine: far ? 0 : 0.25 })
  const at = turned([0, 2.088, 0], 0.7), up = pushed(placed(lid, at), to)
  paint(s, up.form, (p, q, deep) => worn(tin, { dirt: hex(0x4a3f33) })(up.was(p), q, deep), { stuff: STUFF.metal })
  paint(s, moved(turnedOut(turnedOn([[1.75, 0], [1.75, 0.41], [2.075, 0.41]], far ? 6 : 12)), to), hex(0x2c2621))
  const o = to([0, 2.094, 0]), y = unit(sub(to([0, 2.2, 0]), o)), x = unit(sub(to(atIn(at, [0.2, 0.006, 0])), o)), z = unit(cross(x, y))
  pull(s, { o, x: cross(y, z), y, z }, far)
  // From far away its folds are coarser than its letters, which would sink into them.
  const lift = crushed && far ? 0.034 : crushed || far ? 0.014 : 0.005
  // Two of a bee's stripes, and they buzz.
  for (const foot of [0.27, 0.58]) {
    const stripe = net(far ? 20 : crushed ? 50 : 40, crushed && !far ? 2 : 1, (u, v) => {
      const y = foot + Math.abs((u * 10) % 2 - 1) * 0.17 + v * 0.135, a = -u * TAU, r = wall(y) + lift
      return [-Math.sin(a) * r, y, Math.cos(a) * r]
    }, { round: true })
    paint(s, moved(stripe, to), ink, { stuff: STUFF.metal, soft: crushed ? 21 : 40 })
  }
  const page = (high: number) => pushedPage(roundIt(wall, high, 0.15), to)
  printed(s, page(1.45), 'BUZZ', { high: 0.4, fat: 0.85, seed: 3, wobble: 0.5, lift, colour: black, fine: crushed ? (far ? 0.24 : 0.14) : far ? 0.25 : 0.16, far: far && !crushed ? 1 : 0 })
  if (far) scribbled(s, page(1.14), 'may contain bees', { high: 0.095, colour: mix3(black, yellow, 0.3), lift: 0.016 })
  else printed(s, page(1.14), 'may contain bees', { high: 0.095, fat: 0.6, seed: 8, wobble: 0.3, lift, colour: black, far: 1 })
}
/** A hand has closed round its middle: flat there, wide to the sides, sharp folds that run together, and its top bent over. */
function crush(p: V3): V3 {
  const [x, y, z] = p, a = Math.atan2(x, z), r = Math.hypot(x, z), k = Math.exp(-(((y - 1.12) / 0.4) ** 2))
  const fold = (t: number) => 1 - 4 * Math.abs(t - Math.floor(t) - 0.5), rough = r > 0.3 ? 1 : r / 0.3
  const crease = (0.075 * fold((a / TAU) * 5 + y * 1.35) + 0.06 * fold((a / TAU) * 5 - y * 1.55 + 0.3) + 0.03 * (blot(p, 0.2, 2) - 0.5)) * Math.min(1, k * 1.25) * rough
  const flat = 1 - 0.63 * k, wide = 1 + 0.27 * k
  let q: V3 = [x * (1 - crease * 1.4) * wide, y, z * (1 - crease * 2.2) * flat]
  // Shorter where it is folded, and the upper half leans.
  const t = 0.42 * clamp((y - 0.75) / 0.75), h = y - 0.3 * clamp((y - 0.7) / 0.85) - 0.95
  q = h > -0.25 ? [q[0], 0.95 + h * Math.cos(t) + q[2] * Math.sin(t) * 0.6, q[2] * Math.cos(t) - Math.max(0, h) * Math.sin(t)] : [q[0], h + 0.95, q[2]]
  return q
}
export const can = small('can', [1.1, TALL, 1.1], (s, far) => drawCan(s, far, false), { floor: 'metal', solid: boxes([[0, 1.1, 0], [0.38, 1.1, 0.5]], [[0, 1.1, 0], [0.5, 1.1, 0.38]]) })
/** The one he closed his hand round. It lies on its side, and the bend holds it there. */
export const crushedCan = small('crushedCan', [2, 1.2, 1.5], (s, far) => {
  const part = new Sink()
  drawCan(part, far, true)
  laid(s, part, turned([0.95, 0, 0], Math.PI / 2, 0.12 - Math.PI / 2, 0))
}, { floor: 'metal', solid: boxes([[0, 0.42, 0], [0.9, 0.4, 0.42]]) })
/** The ring of one of the others. */
export const ringPull = small('ringPull', [0.41, 0.07, 0.27], (s, far) => pull(s, turned([-0.085, -0.004, 0], 0), far, true), { floor: 'metal' })
