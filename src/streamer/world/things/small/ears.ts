import { add, clamp, cross, dot, hex, lerp, mix3, mul, Sink, smooth, sub, turned, unit, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { blot, drawnAlong, lamina, moved, net, paint, placed, printed, ring, rounded, smoothLine, TAU, tone, turnedOn, turnedOut, worn, type P2 } from './form'
import { boxes, laid, small } from './made'

// What he wore on his head: headphones and spectacles.

const horn = hex(0x5b3526), cloth = hex(0x3a3b44)

/** One glass's outline: broad, a little flat on top, rounder below. */
const glass = (n: number, k = 1): P2[] => Array.from({ length: n }, (_, i) => {
  const a = i / n * TAU, [c, s] = [Math.cos(a), Math.sin(a)], q = s > 0 ? 0.62 : 0.86
  return [Math.sign(c) * Math.abs(c) ** 0.78 * 0.46 * k, Math.sign(s) * Math.abs(s) ** q * (s > 0 ? 0.33 : 0.4) * k] as const
})
/** Built as they are worn: across is x, up y, and he looks along +z. */
function buildSpectacles(s: Sink, far: boolean): void {
  // Tortoiseshell: honey with dark clouds in it, polished by a sleeve.
  const shell = worn(horn, { under: hex(0x9a5f36), rubbed: 0.7, dirt: hex(0x2a1a14), blots: 0.1, dust: 0.06 })
  const frame = (p: V3, n: V3, deep: number): RGB => mix3(shell(p, n, deep), hex(0xb4722f), 0.65 * smooth((blot(p, 0.13, 3) - 0.48) / 0.18))
  const skin = { stuff: STUFF.gloss, soft: 60 }
  /** Both glasses stand on a slight bow round the face. */
  const bow = ([x, y, z]: V3): V3 => [x, y, z - 0.09 * x * x]
  for (const side of [-1, 1]) {
    const rim = glass(far ? 14 : 34).map(([x, y]): V3 => [side * (x + 0.59), y, 0])
    paint(s, moved(drawnAlong(side < 0 ? rim.reverse() : rim, rounded(0.036, 0.05, 0.024, far ? 0 : 1), { loop: true, up: [0, 0, 1] }), bow), frame, skin)
    // The hinge's corner, and two rivets.
    paint(s, moved(drawnAlong([[side * 1.02, 0.17, 0], [side * 1.09, 0.19, 0], [side * 1.15, 0.19, -0.03], [side * 1.165, 0.185, -0.12]], rounded(0.032, 0.066, 0.02, far ? 0 : 2), { up: [0, 1, 0] }), bow), frame, skin)
    if (far) continue
    for (const y of [0.165, 0.21]) paint(s, moved(placed(turnedOn([[0, 0.014], [0.006, 0.012], [0.009, 0]], 8), turned([side * 1.075, y, 0.05], 0, Math.PI / 2)), bow), hex(0x8f8b80), { stuff: STUFF.metal, soft: 60 })
    // A pad for the nose on its wire.
    paint(s, drawnAlong(smoothLine([[side * 0.16, -0.08, -0.03], [side * 0.13, -0.1, -0.11], [side * 0.12, -0.14, -0.14]], 6), ring(0.008, 5)), hex(0x7f7a6a), { stuff: STUFF.metal, soft: 70 })
    const pad = net(8, 5, (u, v) => [Math.sin(v * Math.PI) * Math.cos(u * TAU) * 0.018, Math.cos(v * Math.PI) * 0.075, Math.sin(v * Math.PI) * -Math.sin(u * TAU) * 0.04], { round: true })
    paint(s, placed(pad, turned([side * 0.115, -0.16, -0.145], side * 0.5, 0.2, side * -0.25)), hex(0xb9ae86), { stuff: STUFF.gloss, soft: 80 })
  }
  paint(s, moved(drawnAlong(smoothLine([[-0.16, 0.1, 0], [-0.08, 0.15, 0.012], [0.08, 0.15, 0.012], [0.16, 0.1, 0]], far ? 3 : 10), rounded(0.034, 0.042, 0.018, far ? 0 : 3), { up: [0, 1, 0] }), bow), frame, skin)
  /** An arm from its hinge: straight, then down behind the ear, where it is thicker. */
  const arm = (side: number, folded: boolean): void => {
    const line = smoothLine([[0, 0, 0], [0, 0.005, -0.5], [0, 0, -1.05], [0, -0.05, -1.35], [0, -0.21, -1.66], [0, -0.36, -1.82]], far ? 6 : 16)
    const form = drawnAlong(line, rounded(0.024, 0.05, 0.018, far ? 0 : 1), { up: [0, 1, 0], size: (u) => [1, 1 + 0.35 * smooth((u - 0.6) / 0.3) - 0.2 * smooth(u / 0.2) * (1 - smooth((u - 0.4) / 0.3))] })
    // Folded in it lies behind the glasses, a little lower at its end.
    const f = folded ? turned([side * 1.13, 0.18, -0.17], side * (Math.PI / 2 - 0.07), 0, 0) : turned([side * 1.165, 0.185, -0.12], side * 0.06, 0, 0)
    paint(s, placed(form, f), frame, skin)
    if (folded) return
    // Tape. It has held since the spring.
    const tape = worn(hex(0xcdbf9c), { dirt: hex(0x6d5a43), blots: 0.16, size: 0.08 })
    paint(s, placed(drawnAlong(far ? [[0, 0, 0.03], [0, 0, -0.13]] : [[0, 0, 0.03], [0.002, 0.002, -0.05], [0, 0, -0.13]], rounded(0.05, 0.081, 0.03, far ? 0 : 2), { up: [0, 1, 0], twist: (u) => u * 0.09 }), f), tape, { stuff: STUFF.paper, soft: 50 })
    if (!far) paint(s, placed(moved(lamina([[-0.03, -0.05], [0.05, -0.05], [0.045, 0.03], [0.02, 0.04], [-0.03, 0.03]], { thick: 0.006, fine: 0.05 }), ([x, y, z]) => [0.05 + y + x * x * 9, x - 0.03, z - 0.05]), f), tape, { stuff: STUFF.paper })
  }
  arm(-1, true)
  arm(1, false)
}
export const spectacles = small('spectacles', [2.35, 0.75, 2.05], (s, far) => {
  const part = new Sink(), up = new Sink()
  buildSpectacles(part, far)
  // They stand on the lower rims and on the tip of the open arm.
  laid(up, part, turned([0, 0, 0.75], 0, 0.045, 0))
  laid(s, up, turned([0, 0, 0], 0))
}, { floor: 'wood', solid: boxes([[0, 0.32, 0.72], [1.12, 0.32, 0.12]], [[1.15, 0.4, -0.2], [0.05, 0.12, 0.85]]) })

/** An ear: a hard shell outside (up, along y), a ring of soft cushion inside, and a fold in it where it was pressed. */
function ear(s: Sink, f: Frame, far: boolean, seed: number): void {
  const n = far ? 10 : 30, hard = worn(hex(0x31323a), { under: hex(0x7d7a78), dirt: hex(0x57493c), blots: 0.1, size: 0.3, seed })
  const long = (p: V3): V3 => [p[0], p[1], p[2] * 1.16]
  paint(s, placed(moved(turnedOn(far ? [[0, 0.5], [0.15, 0.5], [0.24, 0.41], [0.275, 0.3], [0.27, 0]] : [[-0.01, 0.4], [0, 0.49], [0.02, 0.51], [0.1, 0.515], [0.13, 0.5], [0.137, 0.484], [0.2, 0.46], [0.25, 0.4], [0.275, 0.32], [0.262, 0.28], [0.262, 0]], n), long), f), hard, { stuff: STUFF.gloss, soft: 35 })
  printed(s, (x, y) => { const p = add(f.o, add(mul(f.x, x), add(mul(f.z, -y), f.y, far ? 0.276 : 0.266))); return { o: p, x: f.x, y: mul(f.z, -1), z: f.y } }, seed > 1 ? 'R' : 'L', { high: 0.2, fat: 0.6, wobble: 0.1, lift: 0.004, colour: hex(0xb08a45), seed })
  // The cushion: a fat soft ring, pressed in where it always lay against him, and lumpy as old foam is. What faces the shell nobody sees, and it is not there.
  const soft = net(far ? 10 : 36, far ? 4 : 8, (u, v) => {
    const a = u * TAU, b = lerp(-1.6, 3.6, v), dent = 1 - 0.3 * Math.exp(-(((u - 0.3) / 0.07) ** 2)) - 0.16 * Math.exp(-(((u - 0.72) / 0.05) ** 2))
    const lumps = far ? 0 : 0.03 * (blot([Math.sin(a) * 0.4, b * 0.06, Math.cos(a) * 0.4], 0.2, seed) - 0.5), r = 0.36 + Math.cos(b) * (0.165 + lumps), y = -0.115 - Math.sin(b) * (0.125 + lumps) * dent
    return [Math.sin(a) * r, y, Math.cos(a) * r * 1.16]
  }, { round: true })
  const leather = worn(hex(0x6b4735), { under: hex(0x9a7358), rubbed: 0.5, dirt: hex(0x2b1c18), dirty: 0.5, blots: 0.07, size: 0.3, seed, dust: 0.1 })
  // Paler where it was pressed against him every day, and a seam runs round its side.
  const cushion = (p: V3, q: V3, deep: number): RGB => {
    const d = sub(p, f.o), out = Math.hypot(dot(d, f.x), dot(d, f.z) / 1.16), y = dot(d, f.y)
    return mix3(mix3(leather(p, q, deep), hex(0xa27c60), 0.4 * smooth((-0.17 - y) / 0.06)), hex(0x35231c), out > 0.5 ? 0.6 * clamp(1.5 - Math.abs(y + 0.1) / 0.022) : 0)
  }
  paint(s, turnedOut(placed(soft, f)), cushion, { soft: 80 })
  paint(s, placed(moved(turnedOn([[-0.09, 0], [-0.09, 0.27]], n), long), { ...f }), worn(hex(0x24242b), { blots: 0.2, size: 0.06 }), { stuff: STUFF.cloth })
}
function drawHeadphones(s: Sink, far: boolean): void {
  // The band lies flat, a bow round where his head was; one ear stands on its edge, the other has turned on its hinge and lies there with its cushion up.
  const n = far ? 9 : 30, R = 1.28, tip = 0.52
  const bow = Array.from({ length: n + 1 }, (_, i): V3 => {
    const a = lerp(-0.2, Math.PI + 0.2, i / n)
    return [Math.cos(a) * (R + 0.05 * Math.sin(a * 2)), tip + 0.1 * Math.sin(a), -Math.sin(a) * R * 1.08 + 0.2]
  })
  const steel = worn(hex(0x777c80), { under: hex(0xaaaca8), blots: 0.12 })
  // Under the padding it goes on, but nobody sees it there.
  for (const end of [bow.slice(0, Math.round(n * 0.2) + 2), bow.slice(Math.round(n * 0.8) - 1)]) paint(s, drawnAlong(end, rounded(0.018, 0.1, 0.014, far ? 0 : 2), { up: [0, 1, 0] }), steel, { stuff: STUFF.metal, soft: 45 })
  // Padding under half of it, sewn along both edges, thin where it always lay on his head.
  const pad = bow.slice(Math.round(n * 0.2), Math.round(n * 0.8) + 1), m = pad.length - 1
  const thick = (u: number) => smooth(Math.min(u, 1 - u) / 0.06) * (1 - 0.28 * Math.exp(-(((u - 0.52) / 0.14) ** 2)))
  const cover = worn(cloth, { under: hex(0x6f6c70), rubbed: 1.1, dirt: hex(0x1f1d22), blots: 0.18, size: 0.2, dust: 0.16 })
  paint(s, drawnAlong(pad, rounded(0.085, 0.155, 0.075, far ? 1 : 2), { up: [0, 1, 0], size: (u) => [0.3 + 0.7 * thick(u), 0.75 + 0.25 * smooth(Math.min(u, 1 - u) / 0.05)] }), cover, { stuff: STUFF.cloth, soft: 60 })
  // From far away the seam is one light line.
  if (far) for (const side of [-1, 1]) paint(s, drawnAlong(pad.slice(1, -1).map((p, i) => add(add(p, [0, 1, 0], side * 0.105), unit(cross([0, 1, 0], unit(add(pad[i + 2]!, pad[i]!, -1)))), 0.079 * thick((i + 1) / m))), ring(0.008, 3), { open: true }), hex(0x8d784f))
  else for (let i = 2; i < m * 1.15 - 1; i++) {
    const u = i / (m * 1.15), k = Math.floor(u * m), p = mix3(pad[k]!, pad[Math.min(m, k + 1)]!, u * m - k), way = unit(add(pad[Math.min(m, k + 1)]!, pad[k]!, -1)), out = unit(cross([0, 1, 0], way))
    for (const side of [-1, 1]) {
      const o = add(add(p, [0, 1, 0], side * 0.105), out, 0.082 * (0.3 + 0.7 * thick(u)))
      paint(s, drawnAlong([add(o, way, -0.018), add(add(o, way, 0.018), [0, 1, 0], 0.004)], ring(0.009, 3), { open: true }), hex(0xc9a35c))
    }
  }
  const part = new Sink()
  for (const [end, lying] of [[0, false], [n, true]] as const) {
    const tipAt = bow[end]!, sign = end ? -1 : 1
    // The fork that holds an ear.
    const ear_: Frame = lying ? { o: [tipAt[0] + 0.05, 0.262, tipAt[2] + 0.62], x: [1, 0, 0], y: [0, -1, 0], z: [0, 0, -1] } : turned([tipAt[0] + 0.03, 0.596, tipAt[2] + 0.42], -Math.PI / 2 + 0.18, Math.PI / 2 - 0.14, 0)
    ear(part, ear_, far, end ? 2 : 1)
    const reach = lying ? 0.6 : 0.52
    for (const k of far ? [1] : [-1, 1]) {
      const at = (x: number, y: number, z: number): V3 => add(ear_.o, add(add(mul(ear_.x, x), ear_.y, y), ear_.z, z))
      const to = lying ? at(k * 0.555, 0.07, 0.12) : at(k * reach, 0.06, 0)
      // Under the one that lies there it goes down before the cushion, and round the shell.
      const way = lying ? [tipAt, at(k * 0.05, -0.02, 0.655), at(k * 0.2, 0.06, 0.63), at(k * 0.42, 0.07, 0.44), at(k * 0.53, 0.07, 0.26), to] : [tipAt, add(tipAt, [0, 0, 0.09]), mix3(add(tipAt, [0, 0, 0.12]), to, 0.45), to]
      paint(part, drawnAlong(smoothLine(way, far ? 4 : 18), ring(0.028, far ? 4 : 9), { up: [0, 1, 0] }), steel, { stuff: STUFF.metal, soft: 80 })
      if (!far) paint(part, placed(turnedOn([[0, 0.045], [0.02, 0.045], [0.034, 0]], 9), turned(to, 0, 0, sign * k * -Math.PI / 2)), tone(cloth, 0.8), { stuff: STUFF.gloss, soft: 40 })
    }
  }
  // Where the two prongs of a fork come out of the band there is a hinge: they had ended in a white splinter there (2026-12-31).
  if (!far) for (const end of [0, n]) paint(part, placed(turnedOn([[-0.115, 0], [-0.115, 0.05], [-0.1, 0.062], [0.1, 0.062], [0.115, 0.05], [0.115, 0]], 14), turned(add(bow[end]!, [0, 0, 0.03]), 0)), tone(cloth, 0.8), { stuff: STUFF.gloss, soft: 45 })
  s.room(part.n / 10)
  s.data.set(part.data.subarray(0, part.n), s.n)
  s.n += part.n
  // Its cable goes off into the grass, or wherever, and there it was plugged into something.
  const line = smoothLine([[1.28, 0.16, 0.78], [1.42, 0.05, 0.98], [1.3, 0.03, 1.36], [0.8, 0.03, 1.5], [0.35, 0.03, 1.2], [-0.1, 0.03, 0.9], [-0.35, 0.075, 1.1], [0.05, 0.075, 1.3], [0.4, 0.03, 0.92], [0.3, 0.03, 0.5], [-0.05, 0.03, 0.42]], far ? 15 : 30)
  paint(s, drawnAlong(line, ring(0.026, far ? 3 : 4)), worn(hex(0x34343c), { under: hex(0x6d6a6c) }), { soft: 70 })
  if (far) return
  const plug = turned([-0.05, 0.045, 0.42], 1.35, 0, Math.PI / 2)
  paint(s, placed(turnedOn([[-0.02, 0], [-0.02, 0.028], [0.02, 0.045], [0.16, 0.045], [0.17, 0.036], [0.17, 0]], 12), plug), hex(0x2f2f36), { stuff: STUFF.gloss, soft: 45 })
  paint(s, placed(turnedOn([[0.17, 0.02], [0.27, 0.02], [0.272, 0.016], [0.282, 0.016], [0.284, 0.02], [0.32, 0.02], [0.335, 0.012], [0.35, 0.02], [0.375, 0.004], [0.376, 0]], 10), plug), hex(0x9a7a3c), { stuff: STUFF.metal, soft: 40 })
}
export const headphones = small('headphones', [3.3, 1.22, 2.95], (s, far) => {
  const part = new Sink()
  drawHeadphones(part, far)
  laid(s, part, turned([0, 0, 0], 0))
}, { floor: 'cloth', solid: boxes([[1.28, 0.58, 0.8], [0.25, 0.58, 0.5]], [[-1.2, 0.2, 1], [0.5, 0.2, 0.5]], [[0, 0.55, -1.15], [1, 0.16, 0.14]]) })
