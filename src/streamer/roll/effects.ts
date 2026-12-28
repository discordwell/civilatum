import { atIn, ball, box, dice, hex, rod, Sink, turned, type Frame, type V3 } from '../deadwatch/ending/mesh'
import { along, water, wet } from './arcs'
import { catcher } from './catch'
import { courseOf, ground } from './course'
import { grownTo, taller } from './glitches'
import { clamp, ease, TAU } from './math'
import { point, spotAt } from './model'
import { headOf } from './mouse'
import { notes } from './squeak'
import { has } from './state'
import { at } from './toys'
import { tumbling } from './tumble'
import type { Fall, State } from './types'

const milk = 0xfff3c7
const candy = [0xff4261, 0x34f7d5, 0xffcf1e, 0x8f44ff, 0xff7e2d]
function sparkle(m: Sink, f: Frame, size: number, color: number, n = 4) {
  const P = (j: number) => {
    const a = Math.PI * j / n
    const r = (j % 2 === 0 ? 1 : 0.39) * size
    return atIn(f, [r * Math.sin(a), r * Math.cos(a), 0])
  }
  for (let i = 0; i < 2 * n; i++) m.quad(f.o, P(i), P(i + 1), f.o, f.z, hex(color), 3)
}

function confetti(m: Sink, s: State) {
  const t = (s.tick - s.goalTick!) / 60
  const c = courseOf(s)
  for (let i = 0; i < 112; i++) {
    const u = (t * 0.46 - dice(i) * 0.32) % 1
    if (u < 0 || t > 5 + dice(i)) continue
    const side = i % 2 ? -1 : 1
    const x = s.x + side * (3.4 - (9 * dice(83 + i)) * u)
    const p = point(c, x, s.height + u * (15 + dice(i + 29) * 13 - u * 26), -1.8 + 4.2 * dice(i + 72))
    box(m, turned(p, i + u * TAU, u * TAU, u * 20), [0.045, 0.108, 0.015], hex(candy[i % 5]), 3)
  }
}

/** Dust, crumbs and confetti: they lie in the world, under the ink line of the hero. */
export function scenery(m: Sink, s: State) {
  if (s.fall) catcher(m, s, s.fall)
  if (s.goal) confetti(m, s)
  if (s.fall || s.walking) return
  const c = courseOf(s)
  const dust = (age: number, n: number, radius: number, launch = false) => {
    if (age > 0.57) return
    const start = s.x - age * s.speed
    for (let i = 0; i < n; i++) {
      const u = clamp(age * (1.75 + dice(i + 18)))
      const edge = i % 2 ? -1 : 1
      const x = start + edge * u * radius * (0.35 + dice(i + 32))
      const r = (0.04 + dice(i) * 0.22) * Math.sin(u * Math.PI)
      if (r <= 0.001) continue
      const z = s.z + (dice(62 + i) - 0.5) * 1.15
      const h = (s.air ? ground(c, x, z) : s.height) + 0.06 + u * (0.06 + dice(i + 28) * 0.42)
      ball(m, turned(point(c, x, h, z), 0), [r, r, r], hex(launch ? 0xffdc7c : 0xffeed8), 0, 8)
    }
  }
  dust((s.tick - s.thud) / 60, 7, 0.65)
  dust((s.tick - s.landed) / 60, 16, 1.25)
  dust((s.tick - s.launch) / 60, 16, 1.42, s.boost)
  // Crumbs fly from under the wheel, the more the faster it goes.
  if (!s.air && !s.goal) for (let i = 0; i < 7; i++) {
    const u = (s.tick / 33 + i / 7) % 1
    const x = s.x - s.speed * (u * 0.69 + 0.094)
    const z = s.z + (dice(i) - 0.5) * (0.9 + u)
    const y = s.height - (s.x - x) * 0.06 + 0.034 + 0.96 * u * (1 - u) * dice(i + 19)
    const r = (0.05 + dice(i + 54) * 0.04) * Math.sqrt(1 - u) * clamp(Math.abs(s.speed) / 3)
    if (r > 0.008) box(m, turned(point(c, x, y, z), i + u * 7, u * 9, i), [r, r, r], hex(i ? 0xffb315 : 0xf54239))
  }
}

/** Stars round his head while he sees them. */
function stars(m: Sink, o: V3, s: State) {
  const turn = Math.atan2(o[0], o[2])
  const big = has(s, 'mouseGiant') ? 2.2 : 1
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + s.tick * 0.12
    const p = at(turned(o, turn), [Math.cos(a) * 1.02 * big, (1.02 + Math.sin(a) * 0.12) * big, Math.sin(a) * 0.8 * big])
    sparkle(m, turned(p.o, turn - 0.4, -0.37), 0.24 * big, i % 2 ? 0xffdb1a : milk)
  }
}

/** He goes in, and it goes up all round him; and again when the ox has him. */
function splash(m: Sink, s: State, f: Fall) {
  const level = water(courseOf(s), f.from)
  let into = f.hang
  while (into < f.hit && along(f.mouse, into).up + 0.5 > level) into += 1 / 60
  let out = f.hit
  while (out < f.leaves && along(f.mouse, out).up < level) out += 1 / 60
  for (const [t, big] of [[into, 1], [out, 0.7]] as const) {
    const age = f.time - t
    if (age < 0 || age > 0.75) continue
    const p = along(f.mouse, t)
    const u = age / 0.75
    for (let i = 0; i < 26; i++) {
      const [a, k] = [i * 2.4, dice(i + 7)]
      const r = 0.5 + (1.1 + 1.3 * k) * u * big
      const h = (4.4 + 5 * dice(i)) * big * u - 9.5 * u * u
      const size = (0.3 - 0.16 * k) * big * (1 - 0.6 * u)
      if (h < -0.2) continue
      const o = spotAt([p.turn + (Math.cos(a) * r) / p.out, p.out + Math.sin(a) * r, level + h])
      ball(m, turned(o, a, 0, 0.3), [size * 0.7, size * (1.5 - u), size * 0.7], hex(i % 3 ? 0xe9fbff : 0x59d5f5), 0, 7)
    }
    // The ring that runs out over the water.
    const ring = Array.from({ length: 25 }, (_, i) => {
      const [a, r] = [(i / 24) * TAU, 0.7 + 2.2 * u * big]
      return spotAt([p.turn + (Math.cos(a) * r) / p.out, p.out + Math.sin(a) * r, level + 0.03])
    })
    for (let i = 0; i < 24; i++) rod(m, ring[i], ring[i + 1], 0.13 * (1 - u), hex(0xf4fdff), 3, 4)
  }
}
/** A puff of dust where something heavy came down `age` seconds ago. */
function puff(m: Sink, way: Fall['mouse'], when: number, now: number, big: number) {
  const u = (now - when) / 0.4
  if (u <= 0 || u >= 1) return
  const p = along(way, when)
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1
    const r = (0.1 + 0.16 * dice(i)) * Math.sin(u * Math.PI) * big
    const o = spotAt([p.turn + (side * (0.5 + 1.3 * u * dice(i + 5))) / p.out, p.out + 1.2 * (dice(i + 9) - 0.3), p.up + 0.08 + 0.7 * u * dice(i + 3)])
    ball(m, turned(o, 0), [r, r, r], hex(0xffeed8), 0, 8)
  }
}

/** What belongs to him: the ticks of a wobble, the drops that fly off him, the blow. */
export function accents(m: Sink, s: State) {
  notes(m, s, taller(s))
  const c = courseOf(s)
  const f = s.fall
  if (f) {
    if (f.kind === 'up' || f.by === 'void') return
    const river = wet(c, f)
    if (river) splash(m, s, f)
    // Behind him, so that one sees who it was.
    const p = along(f.mouse, f.hit)
    const u = clamp((f.time - f.hit) / 0.24)
    const w = Math.sin(u * Math.PI)
    if (w > 0.001 && !river && f.by !== 'grandma') {
      const wall = f.by === 'junk'
      const hit = turned(spotAt([p.turn, p.out - (wall ? 0.5 : 0.95), p.up + (wall ? 1.1 : 0.5)]), p.turn - (wall ? 0 : 0.39), wall ? 0 : -0.32)
      const big = f.kind === 'slip' ? 1 : 1.5
      sparkle(m, at(hit, [0, 0, 0.14]), 1.96 * w * big, 0xff9f1a, 13)
      sparkle(m, at(hit, [0, 0, 0.19]), 1.67 * w * big, milk, 13)
      for (let i = 0; i < 9; i++) {
        const a = i * TAU / 9 + 0.17
        const r = (1.2 + 2.6 * u) * (0.6 + dice(i) * 0.5) * big
        sparkle(m, at(hit, [Math.cos(a) * r, Math.sin(a) * r + u, 0.22], 0, 0, i + u * 4), 0.3 * w * big, i % 2 ? milk : 0xffbf04, 5)
      }
    }
    // On his helmet first: that is a dent.
    const late = (f.time - f.seat - 0.1) / 0.2
    if (f.onHead && late > 0 && late < 1) {
      const q = along(f.mouse, f.seat)
      const hit = turned(spotAt([q.turn, q.out - 0.7, q.up + 1.75]), q.turn - 0.4, -0.37, late)
      sparkle(m, hit, 1.6 * Math.sin(late * Math.PI), 0xff9f1a, 9)
      sparkle(m, at(hit, [0, 0, 0.05]), 1.25 * Math.sin(late * Math.PI), milk, 9)
    }
    puff(m, f.mouse, f.seat, f.time, 1)
    puff(m, f.wheel, f.scoop - 0.03, f.time, 1.3)
    const { foot, pose } = tumbling(s, f)
    if (pose.dizzy > 0.5 && !has(s, 'mouseMissing')) stars(m, grownTo(s, foot, headOf(foot, pose).o), s)
    return
  }
  const frame = turned(point(c, s.x, s.height, s.z), c.shape.bearing(s.x) - 0.37, -0.33)
  if (s.peril) {
    const side = Math.sign(s.lean)
    const tall = taller(s)
    // Drops fly off him while his arms go round.
    if (Math.abs(s.lean) > 0.5 && !has(s, 'mouseMissing')) for (let i = 0; i < 6; i++) {
      const u = (s.tick / 26 + i / 6) % 1
      const a = (i % 2 ? 0.5 : 2.6) + 0.5 * (dice(i + Math.floor(s.tick / 26 + i / 6) * 7) - 0.5)
      const o = at(frame, [s.lean * 1.4 + Math.cos(a) * (0.9 + 1.5 * u), 3 + tall + Math.sin(a) * (0.5 + 1.2 * u) - 1.6 * u * u, 0.5], 0, 0, a - Math.PI / 2)
      const r = 0.11 * Math.sin(Math.PI * Math.min(1, u * 1.2 + 0.1))
      ball(m, o, [r, r * 1.6, r], hex(0x7fdcff), 1, 7)
    }
    const head = at(frame, [s.lean * 1.54, 2.9 + tall, 0.2])
    for (let i = 0; i < 3; i++) {
      const arm = at(head, [0, 0, 0], 0, 0, side * (-1.36 + i * 0.47))
      const r = 1.44 + Math.sin(s.tick / 4 + i) * 0.13
      rod(m, atIn(arm, [0, r, 0]), atIn(arm, [0, r + 0.31, 0]), 0.052, hex(0xff7117), 3)
    }
  }
  // A giant's go round the middle of his head: over it the picture ends.
  if (s.tick - s.reset < 32 && !has(s, 'mouseMissing')) stars(m, at(frame, [0.4, 3.3 + taller(s) - (has(s, 'mouseGiant') ? 1.4 : 0), 0]).o, s)
  const since = s.tick - s.save
  if (since < 45) for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + since / 23
    const u = since / 45
    const p: V3 = [1.49 * Math.cos(a), 2.33 + Math.sin(a) * 1.6 + u * 0.5, 0.28]
    sparkle(m, at(frame, p), 0.246 * Math.sin(u * Math.PI), i % 2 ? 0xffdb1a : milk)
  }
  if (s.boost || s.speed > 4.4) {
    const u = s.boost ? clamp((s.tick - s.launch) / 60) : 0.5
    for (let i = 0; i < 10; i++) {
      const r = 0.09 + dice(i + 4) * 0.155
      const v = i * 0.12
      const p: V3 = [-1 - 2.5 * v, 1.41 - v * (4 + (-0.4 - 4) * u) * (s.boost ? 1 : 0) + (dice(i + 43) - (s.boost ? 0 : 0.5)) * 0.85, 0]
      if (s.boost) sparkle(m, at(frame, p), r * Math.sin(u * Math.PI), i % 2 ? 0xffc313 : milk)
      else if (i % 2) rod(m, atIn(frame, p), atIn(frame, [p[0] - 0.5 * ease((s.speed - 4.2) / 2), p[1], 0]), 0.03, hex(0xffffff), 3)
    }
  }
}
