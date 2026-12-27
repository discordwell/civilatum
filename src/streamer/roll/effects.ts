import { along, atIn, ball, box, dice, hex, rod, Sink, tube, turned, type Frame, type V3 }
  from '../deadwatch/ending/mesh'
import { clamp, deck, ease, mix, TAU } from './course'
import type { State } from './engine'
import { lane, point, radius } from './model'
import { at, peg, pennant } from './toys'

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

// When the lid pops off the jack-in-the-box below the track, the first thing to hit it is the helmet.
function catchToy(m: Sink, s: State) {
  const f = s.fall!
  const t = f.time
  const y = f.top - f.drop - 0.426
  const pop = ease((t - 0.13) / 0.196) - ease((t - 0.64) / 0.19)
  const punch = ease(1 - Math.abs(t - 0.43) / 0.063)
  const where = point(f.from, y - 2.9 * (1 - pop) - punch * 0.32, 4.5)
  const lid = turned(where, f.from / radius)
  const spring = []
  for (let i = 0; i <= 44; i++) {
    const a = i * TAU / 11
    spring.push(atIn(lid, [Math.cos(a) * 0.62, -0.48 - i * (0.038 + 0.021 * pop), Math.sin(a) * 0.62]))
  }
  tube(m, along(spring, () => 0.098, [0, 1, 0]), { c: hex(0x7f8fac), segs: 7 })
  box(m, at(lid, [0, -3.38, 0]), [1.28, 0.525, 1.28], hex(0x1c689a))
  peg(m, at(lid, [0, -0.59, 0]), 1.289, 0.31, 0xffba1a, 24)
  peg(m, at(lid, [0, -0.34, 0]), 1.34, 0.31, 0xef3449, 24)
  ball(m, lid, [1.34, 0.32 - 0.21 * punch, 1.34], hex(0xff3546), 1, 20, 0, 0.5)
  peg(m, at(lid, [0, 0.065, 0]), 0.918, 0.131, milk, 22)
  peg(m, at(lid, [0, 0.176, 0]), 0.488, 0.16, 0xff4f38, 20)
}

function confetti(m: Sink, s: State) {
  const t = (s.tick - s.goalTick!) / 60
  for (let i = 0; i < 112; i++) {
    const u = (t * 0.46 - dice(i) * 0.32) % 1
    if (u < 0 || t > 5 + dice(i)) continue
    const side = i % 2 ? -1 : 1
    const x = s.x + side * (3.4 - (9 * dice(83 + i)) * u)
    const p = point(x, s.height + u * (15 + dice(i + 29) * 13 - u * 26), -1.8 + 4.2 * dice(i + 72))
    box(m, turned(p, i + u * TAU, u * TAU, u * 20), [0.045, 0.108, 0.015], hex(candy[i % 5]), 3)
  }
}

export function scenery(m: Sink, s: State) {
  if (s.fall) catchToy(m, s)
  if (s.x > 145) {
    const f = turned(point(175.61, deck(175.61, false), -0.9), 175.61 / radius)
    pennant(m, f, true, s.tick / 9)
    if (s.goal) confetti(m, s)
  }
  if (s.fall || s.walking) return
  const dust = (age: number, n: number, radius: number, launch = false) => {
    if (age > 0.57) return
    const start = s.x - age * s.speed
    for (let i = 0; i < n; i++) {
      const u = clamp(age * (1.75 + dice(i + 18)))
      const edge = i % 2 ? -1 : 1
      const x = start + edge * u * radius * (0.35 + dice(i + 32))
      const r = (0.04 + dice(i) * 0.22) * Math.sin(u * Math.PI)
      if (r <= 0.001) continue
      const z = lane(s) + (dice(62 + i) - 0.5) * 1.15
      const h = deck(x, s.high) + 0.06 + u * (0.06 + dice(i + 28) * 0.42)
      ball(m, turned(point(x, h, z), 0), [r, r, r], hex(launch ? 0xffdc7c : 0xffeed8), 0, 8)
    }
  }
  dust((s.tick - s.thud) / 60, 7, 0.65)
  dust((s.tick - s.landed) / 60, 16, 1.25)
  dust((s.tick - s.launch) / 60, 16, 1.42, s.boost)
  // A few chips that start at the same contact point even as the wheel moves on.
  if (!s.air && !s.goal) for (let i = 0; i < 7; i++) {
    const u = (s.tick / 33 + i / 7) % 1
    const x = s.x - s.speed * (u * 0.69 + 0.094)
    const z = lane(s) + (dice(i) - 0.5) * (0.9 + u)
    const y = deck(x, s.high) + 0.034 + 0.96 * u * (1 - u) * dice(i + 19)
    const r = (0.05 + dice(i + 54) * 0.04) * Math.sqrt(1 - u) * clamp(Math.abs(s.speed) / 3)
    if (r > 0.008) box(m, turned(point(x, y, z), i + u * 7, u * 9, i), [r, r, r], hex(i ? 0xffb315 : 0xf54239))
  }
}

export function accents(m: Sink, s: State) {
  const f = s.fall
  if (f) {
    const u = clamp((f.time - 0.39) / 0.314)
    const w = Math.sin(u * Math.PI)
    const hit = turned(point(f.from, f.top - f.drop - 0.06, 4.6), f.from / radius - 0.39, -0.32)
    if (w > 0.001) {
      sparkle(m, at(hit, [0, 0, 0.14]), 1.96 * w, 0xff9f1a, 13)
      sparkle(m, at(hit, [0, 0, 0.19]), 1.67 * w, milk, 13)
      for (let i = 0; i < 9; i++) {
        const a = i * TAU / 9 + 0.17
        const r = (1 + 3.7 * u) * (0.6 + dice(i) * 0.5)
        const p: V3 = [Math.cos(a) * r, Math.sin(a) * r + u * 1.53, 0.22]
        sparkle(m, at(hit, p, 0, 0, i + u * 4), 0.34 * w, i % 2 ? milk : 0xffbf04, 5)
      }
    }
    return
  }
  const frame = turned(point(s.x, s.height, lane(s)), s.x / radius - 0.37, -0.33)
  if (s.peril && !s.bugs.includes('missing')) {
    const side = Math.sign(s.lean)
    const head = at(frame, [s.lean * 1.54, 2.9, 0.2])
    for (let i = 0; i < 3; i++) {
      const arm = at(head, [0, 0, 0], 0, 0, side * (-1.36 + i * 0.47))
      const r = 1.44 + Math.sin(s.tick / 4 + i) * 0.13
      rod(m, atIn(arm, [0, r, 0]), atIn(arm, [0, r + 0.31, 0]), 0.052, hex(0xff7117), 3)
    }
  }
  const since = s.tick - Math.max(s.reset, s.save)
  if (since < 45) for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + since / 23
    const u = since / 45
    const p: V3 = [1.49 * Math.cos(a), 2.33 + Math.sin(a) * 1.6 + u * 0.5, 0.28]
    sparkle(m, at(frame, p), 0.246 * Math.sin(u * Math.PI), i % 2 ? 0xffdb1a : milk)
  }
  if (s.boost) {
    const u = clamp((s.tick - s.launch) / 60)
    for (let i = 0; i < 10; i++) {
      const r = 0.09 + dice(i + 4) * 0.155
      const v = i * 0.12
      const p: V3 = [-1 - 2.5 * v, 1.41 - v * mix(4, -0.4, u) + dice(i + 43) * 0.85, 0]
      sparkle(m, at(frame, p), r * Math.sin(u * Math.PI), i % 2 ? 0xffc313 : milk)
    }
  }
}
