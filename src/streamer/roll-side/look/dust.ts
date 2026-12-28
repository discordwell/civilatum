// Dust, crumbs, drops and stars: small solid things that shrink away, as in a film made with clay.
import { ball, box, dice, hex, turned, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { floorUnder } from '../state'
import type { Moment } from '../types'
import { STUFF } from './shaders'

interface Speck {
  at: [number, number, number]
  v: [number, number, number]
  r: number
  age: number
  life: number
  kind: 'puff' | 'crumb' | 'drop' | 'chip'
  c: RGB
  spin: number
}
export interface Dust {
  specks: Speck[]
  n: number
}
export const createDust = (): Dust => ({ specks: [], n: 0 })

const PUFF = hex(0xfff6e6)
const CRUMB = [hex(0xffc54a), hex(0xffd777), hex(0xd1222b)] as const
const DROP = hex(0x8fdcfb)

function add(d: Dust, kind: Speck['kind'], at: V3, v: V3, r: number, life: number, c: RGB): void {
  d.n++
  if (d.specks.length > 260) d.specks.shift()
  d.specks.push({ at: [...at], v: [...v], r, age: 0, life, kind, c, spin: dice(d.n) * 6 })
}
const some = (d: Dust, k: number): number => dice(d.n * 1.7 + k) - 0.5

function burst(
  d: Dust,
  kind: Speck['kind'],
  at: V3,
  n: number,
  wide: number,
  up: number,
  r: number,
  life: number,
  c?: RGB,
): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + some(d, 1)
    const k = 0.6 + 0.8 * dice(d.n + 0.2)
    add(
      d,
      kind,
      at,
      [Math.cos(a) * wide * k, up * (0.4 + dice(d.n + 0.7)), Math.sin(a) * wide * 0.6 * k + 0.3],
      r * (0.6 + 0.8 * dice(d.n + 0.4)),
      life * (0.7 + 0.6 * dice(d.n + 0.9)),
      c ?? (kind === 'puff' ? PUFF : kind === 'drop' ? DROP : CRUMB[d.n % 9 === 0 ? 2 : d.n % 2]!),
    )
  }
}

export function kick(d: Dust, m: Moment): void {
  const at: V3 = [m.x, m.y, m.z]
  const foot: V3 = [m.x, m.y - 0.95, m.z]
  switch (m.kind) {
    case 'gap':
      return burst(d, 'crumb', foot, m.size > 3 ? 3 : 1, 1.4, 1.8, 0.05, 0.7)
    case 'jump':
      return burst(d, 'puff', foot, 7, 1.9, 0.5, 0.17, 0.5)
    case 'thunk':
      burst(d, 'puff', foot, 16, 4.6, 0.7, 0.26, 0.65)
      return burst(d, 'crumb', foot, 16, 2.6, 6.5, 0.085, 1.2)
    case 'land':
      return burst(
        d,
        'puff',
        foot,
        Math.min(14, 3 + Math.round(m.size)),
        0.8 + m.size * 0.24,
        0.5,
        0.1 + m.size * 0.014,
        0.55,
      )
    case 'bonk':
      return burst(d, 'crumb', at, 6, 2, 3, 0.07, 0.9)
    case 'splash':
      burst(d, 'drop', at, 26, 2.2, 7, 0.14, 1.1)
      return burst(d, 'puff', at, 8, 2, 1.2, 0.25, 0.7)
    case 'bounce': {
      const low: V3 = [m.x, m.y - 0.4, m.z]
      burst(d, 'puff', low, 8, 1.6 + m.size * 0.1, 0.7, 0.2, 0.55)
      return burst(d, 'crumb', at, 3, 1.6, 3, 0.06, 0.9)
    }
    case 'save':
      return burst(d, 'puff', foot, 8, 2.4, 0.8, 0.2, 0.5)
    case 'goal':
      return burst(d, 'chip', [m.x, m.y + 2, m.z], 90, 4, 8, 0.1, 3.2)
    case 'honk':
    case 'boing':
      return burst(d, 'puff', foot, 8, 2.4, 0.6, 0.18, 0.5)
    default:
      return
  }
}
/** Behind a wheel that is hurrying, and under a mouse that is losing it. */
export function trail(d: Dust, at: V3, back: V3, k: number): void {
  add(
    d,
    'puff',
    at,
    [back[0] * 0.9 + some(d, 2), 0.5 + 0.5 * dice(d.n + 3), back[2] * 0.9 + some(d, 3) + 0.2],
    0.08 + 0.09 * k * dice(d.n + 5),
    0.5,
    PUFF,
  )
}

const PARTY = [hex(0xe0392f), hex(0x2c7fd6), hex(0xffc928), hex(0x2fc25b), hex(0x8a55c4), hex(0xffffff)]
export function blow(d: Dust, dt: number): void {
  for (const s of d.specks) {
    s.age += dt
    const heavy = s.kind === 'crumb' || s.kind === 'drop' ? 15 : s.kind === 'chip' ? 3.2 : -0.5
    s.v[1] -= heavy * dt
    const still = s.kind === 'puff' ? 1 - 4 * dt : s.kind === 'chip' ? 1 - 1.4 * dt : 1
    for (const i of [0, 1, 2] as const) {
      s.v[i] *= Math.max(0, still)
      s.at[i] += s.v[i] * dt
    }
    if (heavy < 0 || s.v[1] > 0) continue
    const floor = floorUnder(s.at[0], s.at[2]) + s.r
    if (s.at[1] < floor && s.at[1] > floor - 0.8) {
      s.at[1] = floor
      s.v[1] *= -0.35
      s.v[0] *= 0.6
      s.v[2] *= 0.6
    }
  }
  d.specks = d.specks.filter((s) => s.age < s.life)
}
export function drawDust(s: Sink, d: Dust): void {
  d.specks.forEach((q, i) => {
    const u = q.age / q.life
    const f = turned(q.at, q.spin + q.age * 5, q.spin * 2 + q.age * 7, 0)
    if (q.kind === 'puff') {
      const r = q.r * (0.5 + 1.1 * Math.sqrt(u)) * Math.min(1, (1 - u) * 1.9)
      ball(s, f, [r, r * 0.9, r], q.c, STUFF.cloth, 8)
    } else if (q.kind === 'drop')
      ball(s, f, [q.r * (1 - u * 0.5), q.r * (1 - u * 0.5), q.r * (1 - u * 0.5)], q.c, STUFF.wax, 7)
    else if (q.kind === 'chip') box(s, f, [q.r * 1.1, q.r * 0.7, 0.012], PARTY[i % PARTY.length]!, STUFF.paper)
    else box(s, f, [q.r * (1 - u * 0.6), q.r * 0.8 * (1 - u * 0.6), q.r * 0.9 * (1 - u * 0.6)], q.c, STUFF.cheese)
  })
}

/** Five stars round a helmet that has just been somewhere. */
export function stars(s: Sink, at: V3, t: number, c: RGB): void {
  for (let i = 0; i < 5; i++) {
    const a = t * 4.4 + i * 1.2566
    const f = turned(
      [at[0] + Math.cos(a) * 0.72, at[1] + 0.08 * Math.sin(t * 7 + i), at[2] + Math.sin(a) * 0.5],
      0,
      0,
      a * 1.3,
    )
    for (let k = 0; k < 5; k++) {
      const P = (q: number, r: number, z: number): V3 => [
        f.o[0] + Math.cos(q + a) * r,
        f.o[1] + Math.sin(q + a) * r,
        f.o[2] + z,
      ]
      const [p, q0, q1] = [(k * Math.PI * 2) / 5, ((k - 0.5) * Math.PI * 2) / 5, ((k + 0.5) * Math.PI * 2) / 5]
      s.quad(P(0, 0, 0.05), P(q0, 0.07, 0), P(p, 0.17, 0), P(q1, 0.07, 0), [0, 0.3, 0.95], c, STUFF.flat)
    }
  }
}
