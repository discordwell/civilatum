import { unit, WORLD, type V3 } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { cloth as c, Sculpt, tau, type Point } from './sculpt'

const cos = Math.cos, sin = Math.sin, exp = Math.exp, abs = Math.abs
const sq = (x: number) => x * x
const round = (x: number) => Math.sign(x) * Math.abs(x) ** 0.58
const sides = [-1, 1]

function cheeks([x, y, z]: V3): V3 {
  const a = abs(z)
  const nose = 0.224 * exp(-sq((y + 0.2) / 0.212) - sq(z / 0.263))
  const jaw = 0.081 * exp(-sq((y + 0.32) / 0.162) - sq(z / 0.356))
  const cheek = 0.105 * exp(-sq((y + 0.227) / 0.146) - sq((a - 0.356) / 0.15))
  const socket = -0.076 * exp(-sq(y / 0.134) - sq((a - 0.365) / 0.153))
  const brow = 0.032 * exp(-sq((y - 0.19) / 0.122) - sq((a - 0.338) / 0.176))
  const f = Math.min(1, Math.max(x * 2.5, 0))
  const w = 0.004 * sin(x * 21 + y * 11) * sin(y * 24 - 5 * z) * cos(z * 19)
  return [x + f * (nose + jaw + cheek + socket + brow) + w, y + w,
    z * (1 + 0.065 * exp(-sq((y + 0.2) / 0.156))) + w]
}

/** The skin of his head, before he does anything: `phi` round it, 0 in front, and `v` from his chin to his crown. */
const head = (phi: number, v: number): V3 => {
  const t = sin(v * Math.PI)
  return cheeks([0.626 * cos(phi) * t, -0.045 - 0.536 * cos(v * Math.PI), 0.666 * sin(phi) * t])
}
/** Where the skin is cut for his mouth: how high in the ball it is, and how far round from the middle to its corners. */
const CUT = { v: 0.3442, phi: 0.33 }
const lip = (u: number): V3 => head(u * CUT.phi, CUT.v)
export const LIP = { y: lip(0)[1].toFixed(4), wide: lip(1)[2].toFixed(4), tooth: lip(0.17).map((x) => x.toFixed(4)).join() }

/** Two pieces, over the cut and under it. Closer together in front, where everything happens. */
function face(m: Sculpt, w: number) {
  const round = (u: number) => tau * u - 0.55 * sin(tau * u)
  const low = Math.round(w * 0.2), high = Math.round(w * 0.32)
  m.patch(0, c.Face, w, high, (u, v) => head(round(u), CUT.v + (1 - CUT.v) * v ** 1.25), () => [0], true)
  // Beside the mouth the lower one goes up a hair behind the other: where they only met one saw through him in single dots (2026-12-31).
  const beside = (phi: number) => Math.min(1, Math.max(0, (Math.abs(Math.atan2(sin(phi), cos(phi))) - CUT.phi * 1.06) * 12))
  m.patch(0, c.Face, w, low, (u, v) => head(round(u), CUT.v * (1 - (1 - v) ** 1.4) + 0.006 * beside(round(u)) * v ** 6), () => [1], true)
}

/** A shallow hollow. Fold back the last few millimetres before cutting it. */
const edgeOf = (b: number) => (a: number, r: number, x: number): V3 => {
  const wave = 0.007 * sin(a * 7 + b) + 0.005 * cos(a * 11)
  const t = r * (1 + wave)
  return [x + wave * t + 0.106 * r * r + 0.036 * r * sin(2 * a), 0.446 * t * sin(a), 0.42 * t * cos(a)]
}
/** One ear, `w` points round and `h` from its back over the rim into it. */
function ear(m: Sculpt, b: number, w: number, h: number) {
  const edge = edgeOf(b)
  m.patch(b, c.Ear, w, h, (u, v) => {
    const r = sin(v * Math.PI)
    return edge(tau * u, r, -0.067 * cos(v * Math.PI) + 0.02 * exp(-sq((r - 0.93) * 20)))
  }, (u, v) => [sin(v * Math.PI), v], true)
}
/** How an ear is made on the alp: as thick as its skin is; how far its rim rolls forward and in again, as a part of its radius; how much farther forward that stands than the floor of its hollow; and where that is deepest, from its middle towards his head and down. */
const CUP = { skin: 0.03, roll: 0.085, deep: 0.17, low: [-0.16, -0.14] } as const
/** One of them, as a cut through it goes: up its back, round the rolled rim, and down into the hollow. Flat and of one thickness it had been a disc of pink card (two art directors, 2027-01-02). `side`: on which side of it his head is not. */
function cupped(side: number): { at: Point; data: (u: number, v: number) => readonly number[] } {
  const { skin, roll, deep, low } = CUP, RIM = [0.3, 0.68] as const
  /** So far forward the floor of the hollow is there, `r` of the way out and that way round. */
  const floor = (r: number, a: number): number => {
    const y = r * sin(a), z = r * cos(a) * side, off = Math.hypot(y - low[1], z - low[0])
    // A soft fold stands up out of it, from its root on the outer side, and forks no further.
    const fold = 0.022 * exp(-sq((z - 0.2 - 0.34 * y) / 0.13)) * exp(-sq((y + 0.1) / 0.42))
    return -0.03 + deep * Math.min(1, off / 1.12) ** 1.7 + fold * (1 - r ** 4)
  }
  const cut = (v: number, a: number): { r: number; x: number } => {
    const out = 1 - roll
    if (v <= RIM[0]) { const r = out * sin((v / RIM[0]) * Math.PI / 2); return { r, x: floor(r, a) - skin - 0.05 * (1 - r * r) } }
    if (v >= RIM[1]) { const r = (out - roll * 0.62) * cos(((v - RIM[1]) / (1 - RIM[1])) * Math.PI / 2); return { r, x: floor(r, a) } }
    // Round the rim: out, forward, in, and a little down again into the hollow.
    const t = (v - RIM[0]) / (RIM[1] - RIM[0]), b = -0.42 * Math.PI + t * 1.34 * Math.PI, wide = roll * (1 - 0.28 * t), at = floor(out, a) + 0.012
    return { r: out - 0.1 * roll * t + wide * cos(b) * 0.96, x: at + 0.5 * wide * sin(b) * 0.95 }
  }
  return {
    at(u, v) {
      const a = tau * u, { r, x } = cut(v, a), wave = 0.3 * (0.007 * sin(a * 7 + side) + 0.005 * cos(a * 11)), t = r * (1 + wave)
      // Towards its root it is narrower. And bent about its middle it goes over from the one into the other: with `r` in place of its square its middle was the tip of a fan of creases.
      const y = t * sin(a), z = t * cos(a) * side, slim = 1 - 0.1 * clamp(-y) * clamp(0.4 - z)
      return [x + 0.036 * r * r * sin(2 * a), 0.446 * y * slim, 0.42 * z * side * slim]
    },
    data: (u, v) => { const { r } = cut(v, tau * u); return [v > RIM[0] && v < RIM[1] ? Math.max(r, 0.9) : r, v < (RIM[0] + RIM[1]) / 2 ? v * 0.96 : 0.5 + v * 0.5] },
  }
}
/** Both, as they are on the alp, so many points round each, and so many from its back over the rim into it: no straight piece of the rim is longer than three points of the picture (an art director, 2027-01-01). */
export function fineEars(m: Sculpt, w: number, h: number) {
  for (const b of [2, 3]) {
    const { at, data } = cupped(b === 2 ? -1 : 1)
    m.patch(b, c.Ear, w, h, at, data, true)
  }
}

function* ears(m: Sculpt, n: number, alp: boolean) {
  if (alp) fineEars(m, n * 3, n)
  else for (const b of [2, 3]) {
    const edge = edgeOf(b)
    ear(m, b, n * 3, n)
    yield
    if (!m.level) continue
    for (let i = 0; i < 29; i++) {
      const a = tau * (i + 0.14 * sin(21 * i)) / 29
      m.line(b, c.Stitch, 4, 5, v => edge(a + v * 0.044, 0.856 + 0.129 * sin(Math.PI * v),
        0.041 * cos(v * Math.PI) + 0.016), () => 0.0054, WORLD.y)
    }
  }
  m.part('ears', 0)
}

/** Everything of the mouth hangs on the cut (draw/mien.ts): lips, a bag behind them, a tongue in the jaw, and that tooth. */
function mouth(m: Sculpt, n: number) {
  const across = (u: number) => sin((u - 0.5) * Math.PI)
  m.patch(0, c.Mouth, n + 4, 8, (u) => lip(across(u)), (u, v) => [across(u), v], false, () => WORLD.x)
  const loop = (t: number) => lip(cos(t * tau) * 1.02)
  m.line(0, c.Thread, 6, n * 2, loop, () => 0, WORLD.x, (_, t) => [t > 0.5 ? 1 : 0, t])
  m.ball(0, c.Tongue, n + 3, [0, 0, 0], [1, 1, 1])
}

function tooth(m: Sculpt, n: number) {
  m.ball(0, c.Tooth, n, [0, 0, 0], [1, 1, 1], ([x, y, z]) => [round(x), round(y), round(z)])
}

/** Two shells of felt over each eye, half a ball each: `patch` makes the upper one, its edge level, and the shader turns them (`lids`). */
function lids(m: Sculpt, n: number, d: number) {
  for (const low of [0, 1]) {
    // First the edge, rolled in; then up over the ball.
    const shell: Point = (u, v) => {
      const up = (v - 0.12) / 0.88 * Math.PI / 2, a = u * tau
      const r = v < 0.12 ? 1.0 + 0.085 * (v / 0.12) ** 0.6 : 1.085
      return [cos(a) * cos(Math.max(0, up)) * r, sin(Math.max(0, up)) * r, sin(a) * cos(Math.max(0, up)) * r]
    }
    m.patch(0, c.Lid, [8, 17, 2 * n][m.level]!, [4, 6, 18][m.level]!, shell, (_, v) => [d * (1 + low), v], false, (u, v) => unit(shell(u, Math.max(v, 0.12))))
  }
}

function nose(m: Sculpt, n: number) {
  m.ball(0, c.Nose, n * 2, [0.858, -0.114, 0], [0.099, 0.087, 0.136],
    ([x, y, z]) => [x + y * 0.065, y + 0.84 * z * z, z * (1 + 1.8 * (y + 0.114))])
}

function helmet(m: Sculpt, n: number) {
  const w = n * 4
  m.patch(1, c.Hat, w, n, (u, v) => {
    const t = v * Math.PI / 2
    return [cos(u * tau) * cos(t) * 0.74, 0.598 * sin(t), sin(u * tau) * cos(t) * 0.723]
  }, undefined, true)
  m.patch(1, c.Hem, w, 1, (u, v) => [0.75 * cos(tau * u) * v, -0.019, 0.729 * sin(tau * u) * v],
    undefined, false, () => [0, -1, 0])
  m.line(1, c.Hat, n, w, t => [0.738 * cos(tau * t), 0, 0.72 * sin(tau * t)], () => 0.037, WORLD.y)
  m.line(1, c.Hat, 6, w / 2, t => [0.739 * cos(Math.PI * t), 0.598 * sin(Math.PI * t), 0],
    () => 0.007, WORLD.z)
  m.patch(1, c.Badge, n * 2, n, (u, r) => {
    const z = cos(tau * u) * r, y = sin(tau * u) * r
    const a = 0.456 + y * 0.318
    const peel = 0.037 * Math.max(0, (z - y) * 2 - 2.23) ** 2
    return [0.747 * cos(a) * cos(z * 0.29) + peel, 0.605 * sin(a), 0.73 * cos(a) * sin(z * 0.29)]
  }, (u, r) => [cos(tau * u) * r, sin(tau * u) * r], false)
  // A strip of dark webbing, riveted through the bottom of the shell.
  m.patch(0, c.Tape, 6, n * 2, (u, v) => {
    // It lies on his wool, all the way round under his chin, as wide as his head is there.
    const a = (v - 0.5) * 4.74, x = 0.144 + u * 0.087 + 0.064 * cos(a), r = Math.sqrt(1 - sq(x / 0.626)), y = -0.045 - (0.536 * r + 0.024) * cos(a)
    return [x, y, (0.666 * r * (1 + 0.065 * exp(-sq((y + 0.2) / 0.156))) + 0.026) * sin(a)]
  }, undefined, true)
  for (const d of sides) m.ball(1, c.Hem, n, [0.228, 0.061, d * 0.687], [0.044, 0.044, 0.027])
}

/** Three on each side; only which one and how far along it: the shader knows where they lie (draw/fit.ts `whisker`). */
function whiskers(m: Sculpt) {
  for (const d of sides) for (let j = -1; j < 2; j++) m.patch(0, c.Whisker, 1, [10, 14, 26][m.level]!, () => [0, 0, d], (u, v) => [2 * u - 1, v, j], false, () => WORLD.x)
  m.whiskers = { start: 0, n: m.count }
}

/** `alp`: his ears as they are there; for where his hair stands (skin.ts). */
export function* portrait(m: Sculpt, alp = false) {
  const n = [7, 13, 26][m.level]!
  whiskers(m)
  const from = m.count
  // The through-object pass has no self depth buffer. Put the visible layers first
  // so the stencil keeps the helmet and features instead of a later body triangle.
  helmet(m, n)
  yield
  nose(m, n)
  yield
  for (const d of sides) {
    // The eyes are the first thing a distant viewer reads. Keep them bead-like, with room for an iris in the glass.
    m.ball(0, c.Glass, n * 2, [0.508, 0.004, d * 0.367], [0.179, 0.19, 0.179])
    yield
  }
  mouth(m, n)
  yield
  tooth(m, n)
  yield
  for (const d of sides) {
    m.line(0, c.Brow, 10, n, v => [0.546 - 0.134 * v, 0.218 + 0.038 * sin(v * Math.PI),
      d * (0.245 + 0.198 * v)], v => 0.027 * Math.max(0, sin(v * Math.PI)) ** 0.48)
    yield
  }
  for (const d of sides) lids(m, n, d)
  yield
  face(m, [28, 50, 128][m.level]!)
  yield
  const earStart = m.count
  yield* ears(m, n, alp)
  m.part('ears', earStart)
  m.front(earStart)
  m.part('portrait', from)
}
