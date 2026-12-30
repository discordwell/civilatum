import { atIn, ball as round, box, FLOATS, hex, mix3, rod, Sink, stamp, turned, within, WORLD, type Frame, type V3 } from '../deadwatch/ending/mesh'
import { clamp, mix } from './math'
import type { Pose } from './pose'
import { helmetCone } from './props'
import { squeaking } from './squeak'
import type { State } from './types'

// His head: ears, a face, and a crash helmet a size too big, which remembers his falls.

export const fur = hex(0xab522e), umber = hex(0x6a2a29), pink = hex(0xff8984), rose = hex(0xdd5156)
const vanilla = hex(0xffdfa2), milk = hex(0xfff6d8), ink = hex(0x321a29), gold = hex(0xffc317), vermilion = hex(0xff3c2d)
export const local = (f: Frame, pos: V3, yaw = 0, pitch = 0, roll = 0) => within(f, turned(pos, yaw, pitch, roll))

/** Where the shell was hit, on it, how wide and how deep: one more with each of the first three. */
const DENTS = [[0.3, 0.36, 16, 0.34], [-0.12, 0.3, 13, 0.36], [0.02, -0.06, 8, 0.26]] as const

export function shell(dents: number, ball = round) {
  const m = new Sink()
  const f = WORLD
  ball(m, f, [0.745, 0.635, 0.725], gold, 1, 30, 0, 0.51)
  // Two painted stripes running from the peak over the crown.
  for (const z of [-0.14, 0.14]) ball(m, turned([0, 0, z], Math.PI / 2), [0.048, 0.648, 0.757], milk, 1, 22, 0, 0.5)
  // Each blow pounds the shell in, the paint with it.
  const d = m.data
  for (const [x, z, sharp, deep] of DENTS.slice(0, dents)) for (let i = 0; i < m.n; i += FLOATS) {
    const [u, v] = [d[i] - x, d[i + 2] - z]
    const w = Math.exp(-sharp * (u * u + v * v)) * deep
    d[i + 1] -= w
    d[i + 3] -= w * u * sharp * 2
    d[i + 5] -= w * v * sharp * 2
  }
  const brim = m.n
  ball(m, turned([0.05, -0.035, 0], 0), [0.805, 0.074, 0.765], umber, 0, 22)
  ball(m, turned([0.057, -0.006, 0], 0), [0.825, 0.068, 0.777], gold, 1, 22)
  // The third time the peak stands up.
  if (dents > 2) for (let i = brim; i < m.n; i += FLOATS) m.data[i + 1] += 0.62 * Math.max(0, m.data[i] - 0.28) ** 1.4
  // A red enamel bolt badge.
  const badge = turned([0.669, 0.252, 0], 0, 0, 0.5)
  ball(m, badge, [0.039, 0.177, 0.177], milk, 0, 16)
  ball(m, local(badge, [0.016, 0, 0]), [0.035, 0.14, 0.14], vermilion, 0, 16)
  const bolt = [[0.135, 0], [0.012, -0.084], [0.012, -0.022], [-0.126, -0.025], [-0.004, 0.092], [-0.004, 0.025]]
  for (let i = 0; i < 6; i++) {
    const B = (k: number): V3 => atIn(badge, [0.056, bolt[k % 6][0], bolt[k % 6][1]])
    const mid = atIn(badge, [0.056, 0, 0])
    m.quad(mid, B(i), B(i + 1), mid, badge.x, milk, 3)
  }
  plasters(m, dents)
  return m
}
/** One plaster, two plasters, and then a bandage right round it: on any helmet, with its lid in the origin. */
export function plasters(m: Sink, dents: number) {
  const plaster = (x: number, y: number, z: number, yaw: number) => {
    for (const a of [-0.75, 0.75]) box(m, turned([x, y, z], yaw, -0.52, a), [0.19, 0.05, 0.035], vanilla)
  }
  if (dents > 0) plaster(0.4, 0.3, 0.5, 0.62)
  if (dents > 1) plaster(0.02, 0.42, 0.52, -0.05)
  if (dents > 2) for (let i = 0; i < 26; i++) {
    const at = (k: number, y: number): V3 => {
      const a = (k / 26) * 2 * Math.PI
      return [0.756 * Math.cos(a), y + 0.05 * Math.sin(a * 2), 0.737 * Math.sin(a)]
    }
    const n = at(i + 0.5, 0.2)
    m.quad(at(i, 0.05), at(i + 1, 0.05), at(i + 1, 0.17), at(i, 0.17), [n[0], 0, n[2]], vanilla, 0)
  }
}
const helmets = [0, 1, 2, 3].map(n => shell(n))

function eyes(m: Sink, f: Frame, p: Pose, blink: boolean, ball: typeof round, focus: number, glance: number) {
  const { wide, dizzy } = p
  const open = blink ? 0 : 1 - p.shut
  for (const side of [-1, 1]) {
    const socket = local(f, [0.463, 0.012 + 0.02 * wide, 0.39 * side], -side * 0.7)
    if (dizzy > 0.5) {
      for (const a of [-1, 1]) rod(m, atIn(socket, [0.05, -0.13 * a, -0.1]), atIn(socket, [0.05, 0.13 * a, 0.1]), 0.034, ink, 0, 6)
      continue
    }
    if (wide > 0.05 && open > 0.4) ball(m, socket, [0.06 + 0.02 * wide, 0.14 + 0.09 * wide, 0.095 + 0.08 * wide], milk, 0, 16)
    const small = 1 - (0.34 - 0.19 * focus) * wide
    const gaze = -side * focus * wide * 0.058
    const pupil = local(socket, [0.05 * wide, glance, gaze])
    ball(m, pupil, [0.071, mix(0.02, 0.132, open) * small, 0.089 * small], ink, 0, 14)
    if (open > 0.5) {
      const shine = local(socket, [0.062 + (0.03 + focus * 0.023) * wide, 0.05 * small + glance, 0.018 + gaze])
      ball(m, shine, [0.026, 0.035, 0.028], milk, 3, 8)
    }
  }
}

export function ears(m: Sink, f: Frame, p: Pose, t: number, dull: boolean, ball = round, focus = 0) {
  const twitch = dull ? 0 : Math.sin(t / 5) * 0.08
  for (const side of [-1, 1]) {
    const up = Math.max(0, p.ears), back = Math.max(0, -p.ears)
    const ear = local(f, [-0.324 - 0.1 * back, 0.45 + 0.12 * up - 0.06 * back, (0.667 + 0.044 * focus) * side],
      (-0.73 - 0.22 * focus + 0.5 * back) * side, 0, -0.18 + twitch + 0.7 * back)
    const tall = 1 + 0.16 * up
    ball(m, ear, [0.183, 0.38 * tall, 0.345], umber, 0, 16)
    ball(m, local(ear, [0.02, 0, 0]), [0.183, 0.37 * tall, 0.337], fur, 0, 16)
    ball(m, local(ear, [0.105, 0.006, 0]), [0.113, 0.269 * tall, 0.247], pink, 0, 14)
    ball(m, local(ear, [0.143, -0.056, 0]), [0.091, 0.186, 0.16], rose, 0, 12)
  }
}

/** The same face under any headgear. The island draws the small features with fewer sides. */
export function face(m: Sink, f: Frame, p: Pose, t: number, dull: boolean, squeak: number,
  ball = round, focus = 0, glance = 0, showEars = true) {
  const blink = !dull && p.wide < 0.5 && Math.abs(t % 217 - 154) < 5
  ball(m, f, [0.612, 0.521, 0.624], fur, 0, 22)
  eyes(m, f, p, blink, ball, focus, glance)
  if (showEars) ears(m, f, p, t, dull, ball, focus)
  for (const side of [-1, 1]) {
    const up = Math.max(0, p.ears)
    ball(m, local(f, [0.293, -0.145, side * 0.502], -side * 1.04), [0.048, 0.079, 0.138], pink, 0, 10)
    const full = 1 + 0.24 * p.cheeks
    const cheek = local(f, [0.471, -0.186, 0.155 * side * full])
    ball(m, cheek, [0.252, 0.197 * full, 0.237 * full], vanilla, 0, 16)
    for (const j of [-1, 1]) {
      const tip = atIn(f, [0.56 - j * 0.072, -0.17 + j * 0.092 + (0.1 - 0.11 * focus) * up, side * (0.815 - j * 0.03)])
      rod(m, atIn(cheek, [0.12, 0, side * 0.13]), tip, 0.012, ink, 0, 5)
    }
  }
  ball(m, local(f, [0.702, -0.075, 0]), [0.137, 0.108, 0.159], ink, 1, 16)
  ball(m, local(f, [0.8, -0.014, 0.029]), [0.032, 0.022, 0.046], pink, 3, 10)
  const gape = clamp(Math.max(p.mouth, squeak))
  if (gape > 0.05) {
    const mouth = local(f, [0.5, -0.36 - 0.1 * gape, 0], 0, 0, -0.5)
    ball(m, mouth, [0.17, 0.06 + 0.2 * gape, 0.09 + 0.13 * gape], ink, 0, 16)
    ball(m, local(mouth, [0.075, -0.1 * gape, 0]), [0.12, 0.03 + 0.09 * gape, 0.05 + 0.09 * gape], rose, 0, 12)
  }
  ball(m, local(f, [0.584, -0.345 + 0.02 * gape, 0]), [0.079, 0.103 * (1 - 0.3 * gape), 0.084], milk, 0, 12)
  if (p.bubble > 0.05) {
    const r = 0.07 + 0.26 * p.bubble
    const bubble = local(f, [0.83 + r * 0.8, -0.05 - r * 0.2, 0.1])
    ball(m, bubble, [r, r, r], hex(0xbfeaff), 1, 16)
    ball(m, local(bubble, [r * 0.42, r * 0.5, r * 0.62]), [r * 0.16, r * 0.22, r * 0.14], milk, 3, 8)
  }
}

export const lidOf = (f: Frame, p: Pose) =>
  local(f, [-0.039 - 0.24 * p.slip, 0.251 + p.shell, 0], 0, 0, 0.11 + 0.9 * p.slip)

export function head(m: Sink, f: Frame, p: Pose, s: State) {
  face(m, f, p, s.tick, s.course === 'test', squeaking(s))
  const lid = lidOf(f, p)
  stamp(m, helmets[clamp(s.dents, 0, 3)], lid)
  // He does not notice.
  if (s.hat) helmetCone(m, local(lid, [-0.08, 0.5, 0], 0.4, 0.1, 0.16))
}

/** What he eats: a piece of what he stands on. */
export function crumb(m: Sink, a: V3, b: V3, k: number, front: V3) {
  const o = mix3(a, b, 0.5)
  box(m, turned([o[0] + front[0] * 0.1, o[1] + front[1] * 0.1 + 0.05, o[2] + front[2] * 0.1], 0.6, 0.3, 0.4), [0.17 * k, 0.15 * k, 0.15 * k], gold)
}
