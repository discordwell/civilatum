import { along, atIn, ball, hex, mix3, rod, Sink, tube, turned, within,
  type Frame, type V3 } from '../deadwatch/ending/mesh'
import { clamp, ease, mix } from './math'
import { mouth } from './squeak'
import { cone } from './toys'
import type { State } from './types'

const fur = hex(0xab522e)
const umber = hex(0x6a2a29)
const vanilla = hex(0xffdfa2)
const milk = hex(0xfff6d8)
const pink = hex(0xff8984)
const rose = hex(0xdd5156)
const ink = hex(0x321a29)
const gold = hex(0xffc317)
const vermilion = hex(0xff3c2d)
const local = (f: Frame, pos: V3, yaw = 0, pitch = 0, roll = 0) => within(f, turned(pos, yaw, pitch, roll))

function helmet(m: Sink, f: Frame, dent: boolean) {
  const start = m.n
  ball(m, f, [0.745, 0.635, 0.725], gold, 1, 32, 0, 0.51)
  // Two painted stripes running from the peak over the crown.
  for (const z of [-0.14, 0.14]) {
    const band = local(f, [0, 0, z], Math.PI / 2)
    ball(m, band, [0.048, 0.648, 0.757], milk, 1, 24, 0, 0.5)
  }
  if (dent) {
    // Pound a divot in the shell, including the paint.
    for (let j = start; j < m.n; j += 10) {
      const d = m.data
      const dx = d[j] - f.o[0], dy = d[j + 1] - f.o[1], dz = d[j + 2] - f.o[2]
      const x = dx * f.x[0] + dy * f.x[1] + dz * f.x[2] + 0.18
      const z = dx * f.z[0] + dy * f.z[1] + dz * f.z[2] - 0.26
      const w = Math.exp(-20 * (x * x + z * z))
      for (let i = 0; i < 3; i++) {
        d[j + i] -= f.y[i] * w * 0.3
        d[j + i + 3] -= w * (x * f.x[i] + z * f.z[i]) * 18
      }
    }
  }
  ball(m, local(f, [0.05, -0.035, 0]), [0.805, 0.074, 0.765], umber, 0, 24)
  ball(m, local(f, [0.057, -0.006, 0]), [0.825, 0.068, 0.777], gold, 1, 24)
  // A red enamel bolt badge.
  const badge = local(f, [0.669, 0.252, 0], 0, 0, 0.5)
  ball(m, badge, [0.039, 0.177, 0.177], milk, 0, 18)
  ball(m, local(badge, [0.016, 0, 0]), [0.035, 0.14, 0.14], vermilion, 0, 18)
  const bolt = [[0.135, 0], [0.012, -0.084], [0.012, -0.022], [-0.126, -0.025], [-0.004, 0.092], [-0.004, 0.025]]
  for (let i = 0; i < 6; i++) {
    const B = (k: number): V3 => atIn(badge, [0.056, bolt[k % 6][0], bolt[k % 6][1]])
    const mid = atIn(badge, [0.056, 0, 0])
    m.quad(mid, B(i), B(i + 1), mid, badge.x, milk, 3)
  }
  if (dent) {
    for (const a of [-0.7, 0.7]) ball(m, local(f, [0.19, 0.32, 0.599], 0, 0, a),
      [0.18, 0.043, 0.055], umber)
  }
}

function face(m: Sink, f: Frame, s: State, flying: number, float: number) {
  const t = s.tick
  const blink = Math.abs(t % 217 - 154) < 5 || (s.fall && Math.abs(s.fall.time - s.fall.hit) < 0.08)
  ball(m, f, [0.612, 0.521, 0.624], fur, 0, 24)
  for (const side of [-1, 1]) {
    const ear = local(f, [-0.324, 0.45, 0.667 * side], -0.73 * side, 0, -0.18 + Math.sin(t / 5) * 0.08)
    ball(m, ear, [0.183, 0.38, 0.345], umber, 0, 20)
    ball(m, local(ear, [0.02, 0, 0]), [0.183, 0.37, 0.337], fur, 0, 20)
    ball(m, local(ear, [0.105, 0.006, 0]), [0.113, 0.269, 0.247], pink, 0, 20)
    ball(m, local(ear, [0.143, -0.056, 0]), [0.091, 0.186, 0.16], rose, 0, 16)
    const socket = local(f, [0.463, 0.012, 0.39 * side], -side * 0.7)
    ball(m, socket, [0.071, blink ? 0.018 : 0.132, 0.089], ink, 0, 16)
    if (!blink) ball(m, local(socket, [0.062, 0.05, 0.018]), [0.026, 0.035, 0.028], milk, 3, 10)
    ball(m, local(f, [0.293, -0.145, side * 0.502], -side * 1.04), [0.048, 0.079, 0.138], pink)
    const cheek = local(f, [0.471, -0.186, 0.155 * side])
    ball(m, cheek, [0.252, 0.197, 0.237], vanilla, 0, 18)
    for (const j of [-1, 1]) {
      const tip = atIn(f, [0.56 - j * 0.072, -0.17 + j * 0.092, side * (0.815 - j * 0.03)])
      rod(m, atIn(cheek, [0.12, 0, side * 0.13]), tip, 0.012, ink)
    }
  }
  ball(m, local(f, [0.702, -0.075, 0]), [0.137, 0.108, 0.159], ink, 1, 18)
  ball(m, local(f, [0.8, -0.014, 0.029]), [0.032, 0.022, 0.046], pink, 3)
  ball(m, local(f, [0.584, -0.345, 0]), [0.079, 0.103, 0.084], milk)
  mouth(m, f, s)
  const shell = local(f, [-0.039 - flying * 0.053, 0.251 + float, 0], 0, 0, 0.11 + flying * 0.1)
  helmet(m, shell, s.dents > 0)
  if (s.hat) cone(m, local(shell, [-0.08, 0.5, 0], 0.4, 0.1, 0.16), 0.8)
}

export function mouse(m: Sink, foot: Frame, s: State) {
  const t = s.tick
  // How far through the part of a fall in the air he is, 0 on the ground.
  const fall = s.fall && s.fall.time < s.fall.seat ? s.fall.time / s.fall.seat : 0
  const hurt = s.fall ? ease(1 - Math.abs(s.fall.time - s.fall.hit) / 0.14) + (fall ? 0 : 0.7) : 0
  const air = s.air > 0 ? 1 : 0
  const leap = ease((t - s.launch) / 6) * air
  const flying = Math.max(leap, ease(fall / 0.12))
  const distress = ease((Math.abs(s.lean) - 0.22) / 0.62)
  const stride = clamp(Math.abs(s.speed) / 2) * (1 - air)
  const run = Math.cos(s.gait) * stride
  const landed = (t - s.landed) / 19
  const squish = Math.sin(Math.PI * 2 * clamp(landed)) * (1 - clamp(landed))
  const coil = ease(s.charge) + squish * 0.54 + hurt * 0.76
  const hop = Math.abs(Math.sin(s.gait)) * stride * 0.115
  const nod = Math.sin(t / 17) * 0.025 + hop - 0.1 * ease(1 - (t - s.thud) / 9)
  // At the top he turns to whoever watches.
  const greet = s.goalTick === null ? 0 : ease((t - s.goalTick - 20) / 24)
  const body = local(foot, [0, 0.54 - coil * 0.21 + nod, 0], -0.54 - 2.3 * ease(s.turn) - 0.5 * greet, 0, -stride * 0.16)
  ball(m, body, [0.495 + coil * 0.057, 0.52 - coil * 0.19, 0.48], fur, 0, 20)
  ball(m, local(body, [0.298, -0.036, 0]), [0.248, 0.391 - coil * 0.121, 0.371], vanilla, 0, 18)
  const bob = fall ? 0.57 * Math.sin(Math.PI * ease(fall / 0.42)) : 0
  const head = local(body, [0.142 + 0.1 * stride, 0.582 - 0.334 * coil, 0], -0.4 + 0.77 * ease(s.turn),
    0.15 * Math.sin(t / 5) * distress, 0.07 + leap * 0.21 - coil * 0.14)
  face(m, head, s, flying, bob)
  for (const side of [-1, 1]) {
    const step = run * side
    const arm = atIn(body, [0.09, 0.12, side * 0.37])
    const reach = atIn(body, [0.43 - step * 0.36, 0.045 + 0.1 * step, side * (0.43 + distress * 0.44)])
    const grip = atIn(head, [0.31, 0.19 + bob, side * 0.654])
    const hand = mix3(reach, grip, Math.max(flying, s.goal ? 1 : 0) * (fall ? 0 : 1))
    if (fall) {
      const wave = atIn(body, [0.22, Math.cos(fall * 17) * 0.43, side * 0.92])
      rod(m, arm, wave, 0.095, fur)
      ball(m, turned(wave, 0), [0.141, 0.149, 0.14], pink)
    } else {
      rod(m, arm, hand, 0.113, fur)
      ball(m, turned(hand, 0), [0.141, 0.149, 0.143], pink)
    }
    const high = Math.max(0, -Math.sin(s.gait) * side) * stride
    const toe = local(foot, [(step * 0.44 + 0.079) * Math.cos(Math.PI * s.turn),
      0.078 + 0.22 * high - step * step * 0.092, side * (0.238 + flying * 0.11)], 0, 0, step * 0.47)
    rod(m, atIn(body, [0, -0.14, 0.22 * side]), toe.o, 0.104, umber)
    ball(m, toe, [0.22, 0.108, 0.138], pink)
  }
  const tail: V3[] = []
  for (let i = 0; i <= 22; i++) {
    const u = i / 22
    const w = clamp((u - 0.44) / 0.56)
    const a = w * 4.9
    const base = clamp(u / 0.44)
    const x = -0.31 - 0.77 * base - 0.41 * Math.sin(a) * (1 - 0.48 * w)
    const y = -0.108 + 0.19 * base * base - 0.115 * Math.sin(base * Math.PI)
      + (1 - Math.cos(a)) * 0.272 + w * Math.sin(t / 11) * 0.112
    tail.push(atIn(body, [x, y, mix(0.05, 0.64, base)]))
  }
  tube(m, along(tail, u => 0.067 - u * 0.039, [0, 0, 1]), { c: pink, segs: 8 })
}
