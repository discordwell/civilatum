// Dust, crumbs, drops, stars and confetti: small solid things that fly for a moment and shrink away.
import { Sink, WORLD, ball, hex, turned } from '../deadwatch/ending/mesh'
import type { RGB, V3 } from '../deadwatch/ending/mesh'
import { STRIPS } from './course'
import { GOAL, onWay } from './way'
import { chunk } from './shapes'
import { MADE } from './stage'
import type { RollEvent, RollState } from './types'

interface Bit {
  o: V3
  v: V3
  age: number
  life: number
  size: number
  c: RGB
  kind: 'dust' | 'crumb' | 'drop' | 'star' | 'paper'
  spin: number
}
export interface Bits {
  list: Bit[]
  seen: number
  owed: number
}
export const newBits = (): Bits => ({ list: [], seen: 0, owed: 0 })

const r = (): number => Math.random() * 2 - 1
const DUST = hex(0xd9b57c)
const CRUMB = hex(0xffc23f)
const PAPER = [0xe8483f, 0x2f9be0, 0xffd21f, 0x43b86b, 0xef7fb0, 0xffffff].map(hex)

function burst(b: Bits, kind: Bit['kind'], at: V3, n: number, speed: number, up: number, size: number, life: number,
  c: RGB | readonly RGB[] = DUST): void {
  for (let i = 0; i < n && b.list.length < 260; i++)
    b.list.push({ kind, o: [at[0] + r() * 0.15, at[1] + Math.random() * 0.1, at[2] + r() * 0.15],
      v: [r() * speed, up * (0.5 + Math.random() * 0.7), r() * speed], age: 0,
      life: life * (0.7 + Math.random() * 0.6), size: size * (0.7 + Math.random() * 0.7),
        c: typeof c[0] === 'number' ? (c as RGB) : (c as readonly RGB[])[Math.floor(Math.random() * c.length)]!,
      spin: r() * 9 })
}

function from(b: Bits, e: RollEvent): void {
  const at: V3 = [e.x, e.y + 0.06, e.z]
  if (e.kind === 'thunk') burst(b, 'crumb', at, e.k > 0.9 ? 16 : 3, e.k > 0.9 ? 2.6 : 1.1, e.k > 0.9 ? 4 : 1.8, 0.055,
    0.8, CRUMB)
  if (e.kind === 'jump') burst(b, 'dust', at, 5, 1.5, 0.5, 0.13, 0.5)
  if (e.kind === 'land') burst(b, 'dust', at, 6 + Math.round(e.k * 14), 1.8 + e.k * 3.4, 0.7, 0.1, 0.5)
  if (e.kind === 'bump' || e.kind === 'fall') burst(b, 'crumb', at, 6, 1.8, 2.6, 0.05, 0.8, CRUMB)
  if (e.kind === 'splash') burst(b, 'drop', at, 46, 2.6, 7, 0.1, 1, [hex(0xbfeaff), hex(0x4fc3ee), hex(0xffffff)])
  if (e.kind === 'bounce') burst(b, 'dust', at, 10, 2.6, 1.4, 0.18, 0.6)
  if (e.kind === 'save') burst(b, 'star', [at[0], at[1] + 1.7, at[2]], 9, 2.4, 2, 0.06, 0.7, hex(0xffe27a))
  if (e.kind === 'up') burst(b, 'dust', at, 6, 1.4, 0.7, 0.13, 0.5)
}

export function moveBits(b: Bits, s: RollState, dt: number): void {
  for (const e of s.events) {
    if (e.n <= b.seen) continue
    b.seen = e.n
    from(b, e)
  }
  const kind = STRIPS[s.strip]!.kind
  if (s.mode === 'roll' && Math.abs(s.v) > 1.5 && (kind === 'trail' || kind === 'ledge')) {
    b.owed += dt * Math.abs(s.v) * 2.4
    while (b.owed > 1) {
      b.owed--
      burst(b, 'dust', [s.x - Math.sin(s.yaw) * 0.25, s.y + 0.04, s.z + Math.cos(s.yaw) * 0.25], 1, 0.5, 0.5, 0.1, 0.55)
    }
  }
  if (s.mode === 'goal' && s.t - s.goalAt! < 200 && Math.random() < dt * 40) {
    const p = onWay(GOAL + 2, r() * 3)
    burst(b, 'paper', [p.x, p.y + 0.3, p.z], 2, 2, 8, 0.09, 2.4, PAPER)
  }
  for (const i of b.list) {
    i.age += dt
    const heavy = i.kind === 'dust' ? -0.4 : i.kind === 'star' ? 1 : i.kind === 'paper' ? 5 : 13
    const drag = Math.exp(-dt * (i.kind === 'dust' ? 3.4 : i.kind === 'paper' ? 1.8 : 0.6))
    i.v = [i.v[0] * drag, i.v[1] * drag - heavy * dt, i.v[2] * drag]
    i.o = [i.o[0] + i.v[0] * dt, i.o[1] + i.v[1] * dt, i.o[2] + i.v[2] * dt]
  }
  b.list = b.list.filter((i) => i.age < i.life)
}

export function drawBits(s: Sink, b: Bits): void {
  for (const i of b.list) {
    const u = i.age / i.life
    const k = i.size * (i.kind === 'dust' ? (0.5 + 1.3 * u) * (1 - u * u) : u < 0.7 ? 1 : (1 - u) / 0.3)
    if (k < 0.004) continue
    if (i.kind === 'dust') ball(s, { ...WORLD, o: i.o }, [k, k * 0.85, k], i.c, MADE.cloth, 8)
    else if (i.kind === 'drop') ball(s, { ...WORLD, o: i.o }, [k * 0.8, k * 1.2, k * 0.8], i.c, MADE.gloss, 6)
    else chunk(s, turned(i.o, i.age * i.spin, i.age * i.spin * 1.3),
      i.kind === 'paper' ? [k, k * 0.08, k * 0.6] : [k, k * 0.8, k * 0.9], i.c,
        i.kind === 'star' ? MADE.glow : i.kind === 'crumb' ? MADE.cheese : MADE.matte, [], 0.01)
  }
}
