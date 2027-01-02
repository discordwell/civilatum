import { cross, dot, smooth, sub, unit } from '../../../deadwatch/ending/mesh'
import { bellsOf, GREAT, middleOf, tailOf } from '../../alp/bells'
import { blink, delight } from '../../ride/body'
import { along, holds } from '../../ride/frame'
import type { Eye, Input, State, V3, Wheel, World } from '../../types'
import type { Rules } from './state'
import { lightAt } from '../../alp/hours'
import { fits, VIEWS, type View } from './views'

// A bell rings for the first time, and for a moment one looks at nothing else: he and the bell in one picture, and behind them as much of the world as there is.
//
//   comes    he is about to ring one: the lens sets out for where it will stand (views.ts), and is there before it rings
//   strikes  it rings. He stops, and it holds him, so he cannot fall; somebody who flies, or whom something else has just then, goes on, and only the time is slower for a breath
//   step     he looks up at it, and laughs; and from then on any key gives him back
//
// From before it rings until he has laughed the lens does not move. It had gone round to them only when it rang, a quarter of a turn and fifteen metres in the very moment in which the bell swung (an art director, 2027-01-01).

const HELD = 'bell', DOOR = 'yard'
/** Ticks from the ring on. Any key gives him back. */
export const LETS = 116
/** So long he looks up at it, and then he laughs; so long the lens stands still, and in so many it goes nearer, or is his own again where nothing holds him; and when it is over by itself. */
const UP = 40, STILL = 73, NEARS = 48, STANDS = 84, SHOWS = 165
/** By such a part of the way to him, and it turns to him by that much: the bell stays in the picture. */
const NEARER = 0.33, ASIDE = 0.4
/** Up to this, in metres a second, he comes to stand. */
const STOPS = 9
/** The lens takes so many seconds to get there; and sets out when he will ring it in so many, for it has to be there before that, or so many metres before it at the latest: three wheels. */
const TAKES = 1.15, SETS = TAKES + 0.6, WHEELS = 6.5
/** He has turned away from it for so many ticks, or it has not rung after so many: then it is his own again, and for so many it does not try that one once more. */
const AWAY = 24, LONGEST = 60 * 8, AGAIN = 50

export function comes(r: Rules, s: State): void {
  const ride = s.ride, it = r.comes, free = ride.kind === 'wheel' && !s.fall && !s.hang && !r.struck?.held
  if (it) {
    if (free && !r.bells.includes(it.id) && (coming(s, it.id) || hesitates(s, it.id))) it.seen = s.tick
    if (!free || s.tick - it.seen > AWAY || s.tick - it.tick > LONGEST) Object.assign(r, { comes: null, away: { id: it.id, tick: s.tick } } satisfies Partial<Rules>)
    return
  }
  if (!free) return
  for (const id of Object.keys(VIEWS)) if (!r.bells.includes(id) && !(r.away?.id === id && s.tick - r.away.tick < AGAIN) && coming(s, id)) return void (r.comes = { id, tick: s.tick, seen: s.tick, view: VIEWS[id]!.view })
}
/** No lens sets out for a bell that is farther off than this, in metres. */
const REACH = 24
/** He rides at the place from which it rings, and is so near to it that the lens has to set out. */
function coming(s: State, id: string): boolean {
  const { him, comes, far = WHEELS } = VIEWS[id]!, { at, yaw, v } = s.ride, x = him[0] - at[0], z = him[2] - at[2], d = Math.hypot(x, z)
  // And only near it: the one behind the fall said from where on and not up to where, and in the vault of ice, sixty metres farther up, the lens had set out for the brook, and he was a dot in the picture (two art directors, 2027-01-02).
  if (comes) return Math.hypot(x, at[1] - him[1], z) < REACH && comes(s)
  const on = (Math.cos(yaw) * x - Math.sin(yaw) * z) * Math.sign(v || 1), aside = Math.abs(Math.cos(yaw) * z + Math.sin(yaw) * x)
  return d < Math.max(far, Math.abs(v) * SETS) && Math.abs(at[1] - him[1]) < 4 && Math.abs(v) > 0.3 && (on > d * 0.6 || d < 1.5) && aside < 3.4
}

/** He brakes before it, or rolls back a little: it is still that one he is about, and as he goes on the lens has to be there. */
function hesitates(s: State, id: string): boolean {
  const { him, far = WHEELS } = VIEWS[id]!, { at } = s.ride
  return Math.abs(s.ride.v) < 3 && Math.hypot(at[0] - him[0], at[2] - him[2]) < far + 2 && Math.abs(at[1] - him[1]) < 4
}

/** Nothing and nobody has him, and he is no faster than one can stop. */
const free = (s: State): boolean => !s.fall && !s.hang && !s.rail && !(s.ride as Wheel).air && Math.abs(s.ride.v) < STOPS

export function strikes(r: Rules, s: State, w: World, id: string, first: boolean): void {
  const ride = s.ride
  if (ride.kind !== 'wheel' || r.struck?.held) return
  if (first) delight(ride, 1)
  if (first && !s.fall) blink(ride, 24, 0.36)
  // Out of the door of the cellar he rolls on, into the sun, and laughs as he goes.
  const stands = first && !s.held && free(s) && id !== GREAT && r.first?.is !== 'rolls'
  const view = !first || s.fall ? null : r.comes?.id === id ? r.comes.view : fits(id, ride.at, ride.yaw)
  r.struck = { id, tick: s.tick, held: stands, taken: first && !!s.held, view, eye: stands && !view ? place(s, w, id) : null, first }
  r.comes = null
  if (stands) s.held = HELD
}

/**
 * He is held, and his cheese comes to a stand under him: `slower`, as much of its speed is left after each tick. What he stands on may be somebody's, and no part of the map: on the cairn, whose stones give, he had sunk ten metres through them (2027-01-01). And over an edge it does
 * not roll either: whoever rang the last of them on a roof was let down to the ground when the evening began (an agent, 2027-01-01).
 */
export function slows(ride: Wheel, w: World, slower: number): void {
  const v = ride.v * slower, go = [Math.cos(ride.yaw), -Math.sin(ride.yaw)] as const, [x, y, z] = ride.at, on = (d: number): number => w.solid.under(x + go[0] * d, y + 0.6, z + go[1] * d)?.y ?? -Infinity
  const goes = Math.abs(v) < 0.05 || on(v / 60 + Math.sign(v) * 0.7) > y - 0.6 ? v / 60 : 0, under = on(goes)
  Object.assign(ride, { v: goes * 60, at: [x + go[0] * goes, under > y - 0.6 ? y + (under - y) * 0.3 : y, z + go[1] * goes], lean: ride.lean * 0.86, leanV: 0, side: 0, vy: 0, air: 0, danger: 0, trouble: 0, stuck: 0, turn: ride.turn + goes } satisfies Partial<Wheel>)
}

export function step(r: Rules, s: State, w: World, i: Input): void {
  const it = r.struck
  if (!it) return
  const t = s.tick - it.tick, ride = s.ride as Wheel
  // He keeps his balance by looking at it; and then at whoever has seen it.
  if (it.first && (it.held || it.view || it.id === DOOR) && !s.fall) {
    const b = t === 4 && bellsOf(w).find((a) => a.bell.id === it.id)?.bell
    if (b && (!s.act || it.held)) s.act = { kind: 'lookUp', tick: s.tick, at: middleOf(s, b) }
    if (t === UP && s.act?.kind === 'lookUp') s.act = { kind: 'cheer', tick: s.tick }
  }
  // Somebody else had him when it rang (the honey): as soon as he is free it is his turn.
  if (it.first && it.view && !it.held && t < STANDS && !s.held && free(s) && it.taken) Object.assign(it, { held: true, taken: false }), (s.held = HELD)
  const lets = (): void => { if (s.act?.kind === 'lookUp' || s.act?.kind === 'cheer') s.act = null }
  if (it.held) {
    const over = t >= SHOWS || (t > LETS && !!(i.drive || i.lean || i.jump)) || s.held !== HELD
    if (!over) {
      slows(ride, w, Math.abs(ride.v) > 2.5 ? 0.9 : 0.86)
      return
    }
    if (s.held === HELD) s.held = null
    lets()
    ride.help = Math.max(ride.help, 40)
    it.held = false
    // Given back is given back.
    it.view = null
  } else if (t === LETS) lets()
  if (t > 330) r.struck = null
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

const between = (p: V3, q: V3, k: number): V3 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]
/** The two of them: as he comes, as it rings, and until he has laughed; and for that it goes nearer. */
export function eye(r: Rules, s: State, w: World, own: Eye, shape: number): Eye | null {
  const t = r.struck ? s.tick - r.struck.tick : 0, rung = r.struck && (r.struck.held || (r.struck.view && t < (r.struck.view.stands ?? STANDS))) ? r.struck : null, it = rung ?? r.comes, view = it?.view, from = view?.at ?? rung?.eye
  const b = from && bellsOf(w).find((a) => a.bell.id === it!.id)?.bell
  if (!from || !b) return null
  const { at } = s.ride, u = rung?.held ? smooth((t - STILL) / NEARS) : 0, him: V3 = [at[0], at[1] + 2.1, at[2]]
  // In an upright window there is no room for what was composed for a wide one: there it is the two of them, one over the other.
  if (!view || shape < UPRIGHT) {
    const two = both(own, from, [[[at[0], at[1] + 1.9, at[2]], 2.7], [middleOf(s, b), (b.size ?? 2.2) * 0.95]], shape)
    return { ...holds({ ...two, aim: between(two.aim, him, ASIDE * u), wide: two.wide * (1 - NEARER * u) }, along(s, 2), shape, INSIDE), takes: TAKES }
  }
  // What stands in it belongs there: nearer to the lens than he is nothing goes, or the crow on the other side of the hat is two eyes in the sky.
  const goes = view.round ? roundWith(view.round, at) : (p: V3): V3 => p
  return { ...holds({ ...own, at: between(goes(view.at), him, (view.nears ?? NEARER) * u), aim: between(goes(view.aim), him, ASIDE * u), wide: view.wide, up: [0, 1, 0], both: true, soft: 1.2, on: undefined, near: undefined }, along(s, 2), shape, INSIDE), takes: TAKES }
}
/** Where a point is once he has gone so far round the other one. */
function roundWith({ x, z, him }: NonNullable<View['round']>, at: V3): (p: V3) => V3 {
  const a = Math.atan2(at[2] - z, at[0] - x) - Math.atan2(him[2] - z, him[0] - x), c = Math.cos(a), n = Math.sin(a)
  return (p) => [x + (p[0] - x) * c - (p[2] - z) * n, p[1] + at[1] - him[1], z + (p[0] - x) * n + (p[2] - z) * c]
}
const UPRIGHT = 1.3
/** So far from the middle of it he may come, 1 is its edge: as long as he is on his way to it, it turns with him for that. */
const INSIDE = 0.68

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
