import { cross, dot, smooth, sub, unit } from '../../../deadwatch/ending/mesh'
import { bellsOf, GREAT, middleOf, tailOf } from '../../alp/bells'
import { blink, delight } from '../../ride/body'
import type { Eye, Input, State, V3, Wheel, World } from '../../types'
import type { Rules, Struck } from './state'
import { lightAt } from '../../alp/hours'

// A bell has rung for the first time, and for a moment one looks at nothing else: he and the bell in one picture, and behind them as much of the world as there is. If he stands there it holds him, and he cannot fall; if he came by rolling or flying he rolls on, and only the time is slower for a breath.

const HELD = 'bell'
/** Ticks: so long one looks; from then on any key gives him back; and he looks up at it for so long before he looks at you. */
const SHOWS = 165, LETS = 62, UP = 58
/** Slower than this, in metres a second, he comes to stand. */
const SLOW = 4.8

export function strikes(r: Rules, s: State, w: World, id: string, first: boolean): void {
  const ride = s.ride
  if (ride.kind !== 'wheel' || r.struck?.held) return
  if (first) delight(ride, 1)
  if (first && !s.fall) blink(ride, 24, 0.36)
  const stands = first && !s.fall && !s.hang && !s.rail && !s.held && !ride.air && Math.abs(ride.v) < SLOW && id !== GREAT
  r.struck = { id, tick: s.tick, held: stands, eye: stands ? place(s, w, id) : null, first }
  if (stands) s.held = HELD
}

export function step(r: Rules, s: State, w: World, i: Input): void {
  const it = r.struck
  if (!it) return
  const t = s.tick - it.tick, ride = s.ride as Wheel
  if (it.held) {
    const over = t >= SHOWS || (t > LETS && !!(i.drive || i.lean || i.jump)) || s.held !== HELD
    // He keeps his balance by looking at it.
    if (!over) {
      // He stood when it began. What he stands on may be somebody's, and no part of the map: on the cairn, whose stones give, he had sunk ten metres through them (2027-01-01).
      const under = w.solid.under(ride.at[0], ride.at[1] + 0.6, ride.at[2])?.y ?? -Infinity, y = under > ride.at[1] - 0.6 ? under : ride.at[1]
      Object.assign(ride, { v: ride.v * 0.86, at: [ride.at[0] + (Math.cos(ride.yaw) * ride.v * 0.86) / 60, ride.at[1] + (y - ride.at[1]) * 0.3, ride.at[2] - (Math.sin(ride.yaw) * ride.v * 0.86) / 60], lean: ride.lean * 0.86, leanV: 0, side: 0, danger: 0, trouble: 0, stuck: 0, turn: ride.turn + (ride.v * 0.86) / 60 } satisfies Partial<Wheel>)
      if (t === 6 && !s.act) s.act = { kind: 'lookUp', tick: s.tick }
      if (t === UP && s.act?.kind === 'lookUp') s.act = { kind: 'cheer', tick: s.tick }
      return
    }
    if (s.held === HELD) s.held = null
    if (s.act?.kind === 'lookUp' || s.act?.kind === 'cheer') s.act = null
    ride.help = Math.max(ride.help, 40)
    it.held = false
  }
  if (t > 300) r.struck = null
}

const HEAD = 2.7
/** Where it stands for that: near enough for both, neither in front of the other, nothing before them, and behind them the open; or what lies `towards` there. `rolls`: to there he goes while one looks, and no post may be before him on his way or at its end. */
export function place(s: State, w: World, id: string, towards?: readonly [x: number, z: number], rolls?: V3): V3 | null {
  const b = bellsOf(w).find((a) => a.bell.id === id)?.bell
  if (!b) return null
  const at = s.ride.at, him: V3 = [at[0], at[1] + HEAD, at[2]], it = middleOf(s, b), size = b.size ?? 2.2, mid: V3 = [(him[0] + it[0]) / 2, (him[1] + it[1]) / 2, (him[2] + it[2]) / 2], apart = Math.hypot(...sub(him, it)), sun = lightAt((s.game as Rules).hour).light.sun ?? [0.6, 0.5, 0.6]
  let best: { at: V3; dear: number } | null = null
  for (let k = 0; k < 40; k++) for (const up of [-1.4, 0.2, 2]) for (const far of [1, 0.72, 1.4]) {
    const a = (k / 40) * Math.PI * 2, d = (7.2 + apart * 0.9 + size * 0.7) * far, o: V3 = [mid[0] + Math.cos(a) * d, mid[1] + up, mid[2] - Math.sin(a) * d], ground = w.solid.under(o[0], o[1] + 3, o[2])?.y ?? -1e3
    if (ground > o[1] - 0.7 || w.solid.touch(o, 0.6).length || w.solid.ray(o, him) || w.solid.ray(o, it)) continue
    // A post before half of him is as bad.
    const side: V3 = [Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7], half = [1, -1].filter((k) => w.solid.ray(o, [him[0] + side[0] * k, him[1] - 0.4, him[2] + side[2] * k])).length
    const go = unit(sub(mid, o)), p = unit(sub(him, o)), q = unit(sub(it, o)), across = Math.abs(dot(cross([p[0], 0, p[2]], [q[0], 0, q[2]]), [0, 1, 0]))
    const behind = w.solid.ray(o, [o[0] + go[0] * 160, o[1] + go[1] * 160 + 6, o[2] + go[2] * 160]), open = behind ? Math.hypot(...sub(behind.at, o)) / 160 : 1
    const tail = sub(tailOf(s, b), o), over = Math.hypot(...tail) < Math.hypot(...sub(him, o)) + 0.5 ? Math.max(0, 0.98 - dot(unit(tail), p)) : 1
    const front = Math.cos(a - s.ride.yaw), light = dot(go, unit(sun as V3))
    const dear = half * 0.6 + Math.max(0, 0.3 - across) * 3 + Math.max(0, 0.06 - over) * 12 + (1 - open) * 1.1 + Math.max(0, 0.35 - front) * 0.85 + Math.abs(light - 0.25) * 0.35 + Math.abs(up + 0.4) * 0.12 + Math.abs(1 - far) * 0.5 + (towards ? 2 * hides(w, o, go, it, size, him, towards) : 0) + (rolls ? [0.35, 0.7, 1, 1].filter((u, i) => w.solid.ray(o, [at[0] + (rolls[0] - at[0]) * u + (i > 2 ? side[0] : 0), at[1] + (rolls[1] - at[1]) * u + 1.9, at[2] + (rolls[2] - at[2]) * u + (i > 2 ? side[2] : 0)])).length * 0.5 : 0)
    if (!best || dear < best.dear) best = { at: o, dear }
  }
  return best?.at ?? null
}

/** How much of a peak that stands far off in that direction one does not see: something is before it, the bell, he; or it is out of the picture. */
function hides(w: World, o: V3, go: V3, it: V3, size: number, him: V3, [x, z]: readonly [number, number]): number {
  const to = unit([x, 0.09, z]), off = (p: V3): number => Math.acos(Math.max(-1, Math.min(1, dot(to, p)))), beside = (p: V3, r: number): number => { const d = sub(p, o), l = Math.hypot(...d); return Math.max(0, r / l + 0.09 - off([d[0] / l, d[1] / l, d[2] / l])) * 5 }
  const walls = [-0.05, 0, 0.05].filter((k) => w.solid.ray(o, [o[0] + (to[0] - to[2] * k) * 200, o[1] + to[1] * 200, o[2] + (to[2] + to[0] * k) * 200])).length
  return walls * 0.5 + beside([it[0], it[1] - size * 0.05, it[2]], size * 0.56) + beside(him, 1.5) * 0.7 + Math.max(0, off(go) - 0.5) * 3
}

/** He and it, and slowly nearer. */
export function eye(it: Struck, s: State, w: World, own: Eye, shape: number): Eye | null {
  const b = it.held && it.eye ? bellsOf(w).find((a) => a.bell.id === it.id)?.bell : null
  if (!b || !it.eye) return null
  const him: V3 = [s.ride.at[0], s.ride.at[1] + 1.9, s.ride.at[2]], c = middleOf(s, b), size = b.size ?? 2.2, o = it.eye, u = smooth((s.tick - it.tick) / SHOWS)
  return both(own, o, [[him, 2.7], [c, size * 0.95]], shape, 1 - 0.1 * u)
}

/** An eye at a point with several things in its picture, each with its middle and how large it is round that. Without an `on` the painter leaves out nothing of what is large and near: the bell is that, and it is what one looks at. */
export function both(own: Eye, o: V3, all: readonly (readonly [V3, number])[], shape: number, k = 1): Eye {
  let [left, right, low, top] = [Infinity, -Infinity, Infinity, -Infinity]
  const c = all.reduce<V3>((m, [p]) => [m[0] + p[0] / all.length, m[1] + p[1] / all.length, m[2] + p[2] / all.length], [0, 0, 0]), f = unit(sub(c, o)), x = unit(cross(f, [0, 1, 0])), y = cross(x, f)
  for (const [p, r] of all) {
    const d = sub(p, o), far = Math.max(1, dot(d, f)), a = dot(d, x) / far, b = dot(d, y) / far, e = r / far
    ;[left, right, low, top] = [Math.min(left, a - e), Math.max(right, a + e), Math.min(low, b - e), Math.max(top, b + e)]
  }
  const m = [(left + right) / 2, (low + top) / 2 + (top - low) * 0.04] as const, go = unit([f[0] + x[0] * m[0] + y[0] * m[1], f[1] + x[1] * m[0] + y[1] * m[1], f[2] + x[2] * m[0] + y[2] * m[1]]), l = Math.hypot(...sub(c, o))
  const half = Math.max((top - low) / 2 / 0.8, (right - left) / 2 / 0.84 / shape) * k
  return { ...own, at: o, aim: [o[0] + go[0] * l, o[1] + go[1] * l, o[2] + go[2] * l], up: [0, 1, 0], wide: Math.max(0.42, Math.min(1.35, 2 * Math.atan(half))), both: true, soft: 1.2, on: undefined }
}
