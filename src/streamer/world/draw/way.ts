import { add, cross, dot, len, mul, sub, unit, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import { isTree } from '../ride/crowns'
import type { Prop, Shot } from '../types'

// Nothing stands between the eye and him, and nothing that is nearer than he is fills more than a twelfth of the picture: it goes, and always as a whole. Never a hole in it and never dots. What is smaller than a third of
// him stays as it is, and covers him: seen through, with the hard edge of his cheese in it, it had looked like glass (the flamingos of the coast, 2026-12-31).

/** Of the picture, from where on something that is nearer than he is goes, and it is no wide step, or he stands there with half of something beside him; and if its edge cuts most of the thing off, for then one sees no more of it than that it is in the way. */
const SHARE = 0.083, CUT = 0.026
/** What he can steer to counts as beside him from so far on, as a part of the way from the eye to him. */
const LENS = 0.6
/** He with his wheel is four metres high. Half of what a third of that is: whatever looks no larger beside him stays. */
const THIRD = 0.62
/** But not before his face: there it goes from so large on. How far over his middle that is, and half of how large. */
const FACE = { from: 0.3, up: 0.8, half: 0.4 }
/** Metres of half its size from which on it is a house: those stay, and the eye goes round them (ride/sight.ts). */
export const HOUSE = 4.5
/** So many times as large it may be in the pause: there nobody rolls on, and a crown is no house. */
const STILL = 3
/** A tree, a duck in a vehicle, or what no ray finds because it is not solid (a sheet of paper on the mountain): the eye does not go round those, so they go up to this size. Farther than that a box says nothing about where the thing is. */
export const LARGE = 7.5
/** A tree beside him is what the island looks like: it goes when it hides him, when the eye stands in its leaves (they begin so far under its middle, in parts of half its height), or when it takes so much of the picture. */
const CROWN = 0.2, IN = 0.4, LEAVES = -0.5
/** What is gone comes back only when it is so many metres farther beside him, or fills so much less: else it came and went with every bob of the eye. */
const BACK = { by: 0.16, share: 0.85 }
/** Ticks in which it goes, and comes back: longer than a tenth of a second nothing is half there, or it looks like glass (the letters of the title, 2026-12-31). After so many without a picture there is nothing to go on from. */
const GOES = 5, LOST = 20
/** On the alp, where it goes as glass does and is laid over the picture at the end (draw/still.ts, `panes`), in so many: a quarter of a second (two art directors, 2027-01-01: "goes out whole, in 0.25 s"). */
export const SOFTLY = 15
/** And there it comes back only after nothing has been in his way for so many: a post beside the bell had come and gone three times in two seconds (a stranger, 2027-01-01). */
const CLEAR = 45

/** Whoever is out of his way in this picture and was drawn by hand: his light is not there either (cones.ts). Written by land/stage.ts. */
export const outOfTheWay = new Set<string>()

/** What has to go: `all` that hides him or fills the picture; `lure`, he can steer to it: only what hides him, or is right before the lens; `lives`: only what hides him, for the cow at the edge that cannot believe what she
 * sees is why one looks at that picture at all; `soft`: as all, but however large it is, for the eye does not see it; `tree`. */
export type Whose = 'all' | 'lure' | 'lives' | 'soft' | 'tree'
export const whoseIs = (p: Pick<Prop, 'id' | 'solid' | 'lures'>): Whose => (p.lures ? 'lure' : isTree(p.id) ? 'tree' : p.solid ? 'all' : 'soft')
/** What is thin (Prop.thins: a field of wire netting, a rope) is no house however long it is, and nearer to the lens than this, in metres, three wheels and a half, it is soon a black bar over half of the picture (begun at two wheels it was gone too late), its foot of glass where the lens begins to see (two art directors, 2027-01-02). There it does not only get thinner
 * but goes, all of it; unless it is so near to him, or he would ride at what nobody sees: once he has come through it, past its middle, it may go: where it is torn it curls out after him for three metres. */
const WIRE = { lens: 7, back: 8.5, him: 2.6, past: 0.4 } as const
export function atTheLens(m: V3, axes: readonly V3[], him: V3, shot: Shot, was = false): boolean {
  const off = (p: V3): { far: number; to: V3 } => { const d = sub(p, m), near = axes.reduce((q, a) => { const l = len(a) || 1, u = dot(d, a) / l; return add(q, a, Math.max(-l, Math.min(l, u)) / l) }, m); return { far: len(sub(p, near)), to: near } }
  const lens = off(shot.at), d = sub(lens.to, shot.at), him_ = sub(him, shot.at), flat = unit(axes.reduce((a, b) => (len(a) < len(b) ? a : b))), his = dot(sub(him, m), flat), through = his * dot(sub(shot.at, m), flat) < 0 && Math.abs(his) > WIRE.past
  // (And not when it lies behind the lens.)
  return lens.far < (was ? WIRE.back : WIRE.lens) && (lens.far < 1 || dot(d, him_) > -0.25 * len(d) * len(him_)) && (through || off(him).far > WIRE.him)
}
/** Has it to go? `m` is its middle, the others half of its sides; `him`: the middle of him, two metres over his foot; `was`: it is gone already. */
export function hides(m: V3, x: V3, y: V3, z: V3, him: V3, shot: Shot, whose: Whose, was = false): boolean {
  if (Math.max(len(x), len(y), len(z)) > (shot.still ? HOUSE * STILL : whose === 'all' || whose === 'lure' ? HOUSE : LARGE)) return false
  // The eye stands in it: there is nothing else to see then, wherever its middle is.
  if (within(sub(shot.at, m), [x, y, z], whose === 'lure' ? 0 : was ? 2 * IN : IN) && (whose !== 'tree' || dot(sub(shot.at, m), y) > LEAVES * dot(y, y) * (was ? 1.2 : 1))) return true
  const a = sub(him, shot.at), l = len(a) || 0.01, way = mul(a, 1 / l), q = sub(m, shot.at), t = dot(q, way), axes = [x, y, z]
  // Its middle is beside the lens already, and its side before him: whoever overtakes both (a filing cabinet on wheels, 2026-12-31).
  if (t < 0.3) return whose !== 'lure' && HIS.some((up) => crosses(shot.at, add(him, [0, 1, 0], up), m, [x, y, z]))
  const along = (d: V3): number => Math.abs(dot(x, d)) + Math.abs(dot(y, d)) + Math.abs(dot(z, d))
  if (t - 0.35 * along(way) > l - 0.6) return false
  // What lies there flat and is no higher than his foot is a floor: somebody may be about to roll over it.
  const tall = along([0, 1, 0])
  if (tall < 0.2 * axes.reduce((sum, b) => sum + Math.hypot(b[0], b[2]), 0) && m[1] - tall < him[1] - 1.5) return false
  const right = unit([-a[2], 1e-5, a[0]]), up = cross(right, way), off = sub(q, mul(way, t)), near = t / l, [w, h] = [along(right), along(up)], by = was ? BACK.by : 0
  // He and his wheel are there: half a metre to each side of his middle, and two up and down.
  const aside = dot(off, right), over = dot(off, up)
  if (Math.max(w, h) > FACE.from * near && Math.abs(aside) < 0.8 * w + FACE.half * near + by && Math.abs(over - FACE.up * near) < 0.8 * h + FACE.half * near + by) return true
  if (Math.max(w, h) > THIRD * near && Math.abs(aside) < 0.8 * w + 0.68 * near + by && Math.abs(over) < 0.8 * h + 2.06 * near + by) return true
  // Beside him it stays, however large; but not right before the lens: there a balloon had taken an eighth of the picture.
  const p = whose === 'all' || whose === 'soft' || (whose !== 'lives' && near < LENS) ? shot.see(m) : null
  if (!p) return false
  const px = shot.h / (2 * Math.tan(shot.wide / 2) * Math.max(p.far, 0.3)), there = (at: number, by: number, all: number): number => Math.max(0, Math.min(at + by, all) - Math.max(at - by, 0)) / all
  const share = there(p.x, w * px, shot.w) * there(p.y, h * px, shot.h), all = (4 * w * px * h * px) / (shot.w * shot.h)
  return share > (whose === 'tree' ? CROWN : share < 0.84 * all && near < 0.82 ? CUT : SHARE) * (was ? BACK.share : 1)
}
/** He is over it, and so is whoever looks: then it is what he stands on, however it is tilted, and hides no more of him than his soles. The uppermost stone of the cairn had gone from under him, for it leans too much to be a floor, and he rode on air for half a second (a stranger, 2027-01-01). */
function under(m: V3, axes: readonly V3[], him: V3, eye: V3): boolean {
  const steep = (a: V3): number => Math.abs(a[1]) / (len(a) || 1), k = [0, 1, 2].reduce((b, i) => (steep(axes[i]!) > steep(axes[b]!) ? i : b), 0), l = len(axes[k]!) || 1, up = mul(axes[k]!, (axes[k]![1] < 0 ? -1 : 1) / l), d = sub(him, m)
  return dot(d, up) > l && dot(sub(eye, m), up) > l && axes.every((a, i) => i === k || Math.abs(dot(d, a)) / (len(a) || 1) < (len(a) || 1) + 0.5)
}
/** Of him, over and under his middle, what one has to see. */
const HIS = [0.9, -0.6] as const
/** Does the way from one point to the other go through the box, before it is all but there? */
function crosses(a: V3, b: V3, m: V3, axes: readonly V3[]): boolean {
  let [from, to] = [0, 0.85]
  const o = sub(a, m), d = sub(b, a)
  for (const axis of axes) {
    const l = len(axis) || 1, p = dot(o, axis) / l, v = dot(d, axis) / l
    if (Math.abs(v) < 1e-6) { if (Math.abs(p) > l) return false; continue }
    const [u, w] = [(-l - p) / v, (l - p) / v]
    ;[from, to] = [Math.max(from, Math.min(u, w)), Math.min(to, Math.max(u, w))]
  }
  return from < to
}
/** Is it in the box, or so near it? */
const within = (d: V3, axes: readonly V3[], by: number): boolean => axes.every((a) => { const l = len(a) || 1; return Math.abs(dot(d, a)) / l < l + by })
/** The same for a box that lies along the axes of the map. */
export const whole = (low: V3, high: V3, him: V3, shot: Shot, whose: Whose = 'all', was = false): boolean =>
  hides([(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2], [(high[0] - low[0]) / 2, 0, 0], [0, (high[1] - low[1]) / 2, 0], [0, 0, (high[2] - low[2]) / 2], him, shot, whose, was)

/** The box of a figure of the workshop that stands there and reaches so far: `foot` is where it stands, or its belly, so the box begins a little under that. It had lain half in the ground, and the upper drawers of
 * a filing cabinet on wheels stayed before him (2026-12-31). */
export const boxOfOne = ([x, y, z]: V3, size: number): readonly [V3, V3, V3, V3] => [[x, y + size * 0.3, z], [size * 0.42, 0, 0], [0, size * 0.72, 0], [0, 0, size * 0.42]]

/** For somebody whose drawing is many things in one, sheets that open, letters that hop: this one of them is in his way now, and is left out. `mid` and `half`: its box, in its own frame. */
export function inHisWay(f: Frame, mid: V3, half: V3, shot: Shot, whose: Whose = 'soft'): boolean {
  return !!shot.on && hides(add(add(add(f.o, f.x, mid[0]), f.y, mid[1]), f.z, mid[2]), mul(f.x, half[0]), mul(f.y, half[1]), mul(f.z, half[2]), shot.on, shot, whose)
}

/** So many copies of a kind of things can be out of his way at once. */
export const GOING = 14
/** How far each thing the painter knows by a number or a name of its own has gone: within five ticks, or as many as one says, and at once where there was no picture before this one. What has begun to go is gone before it comes back. */
export function goings() {
  const all = new Map<unknown, { u: number; is: boolean; goes: boolean; tick: number; picture: number; last: number }>()
  let shot: Shot | null = null, him: V3 = [0, 0, 0], now = -1e9, step = 0, picture = 0, softly = false
  return {
    /** A new picture. Without somebody who has to stay in sight nothing goes. */
    look(tick: number, seen: Shot, goes: number = GOES) {
      const since = tick - now
      picture++
      softly = goes === SOFTLY
      step = since < 0 || since > LOST || seen.still ? 1 : since / goes
      shot = seen.on ? seen : null
      him = seen.on ?? him
      now = tick
      for (const [k, o] of all) if (o.tick < tick - LOST || o.tick > tick) all.delete(k)
    },
    /** Nothing farther from the eye than that can hide him. */
    far: (): number => (shot ? len(sub(him, shot.at)) : 0),
    /** How much of what is thin has gone: as far as 1 it only gets thinner, and from there to 2 it goes (surface.ts). */
    thin(who: unknown, m: V3, x: V3, y: V3, z: V3): number {
      if (!shot || !softly) return this.of(who, m, x, y, z, 'all')
      const key = `thin ${who}`, o = all.get(key), is = atTheLens(m, [x, y, z], him, shot, o?.is), u = Math.max(0, Math.min(1, (o?.u ?? 0) + (o?.tick === now ? 0 : is ? step : -step)))
      if (u || is) all.set(key, { u, is, goes: is, tick: now, picture, last: now })
      else all.delete(key)
      return u + Math.max(u, this.of(who, m, x, y, z, 'all'))
    },
    /** How much of it is gone, 0 to 1. `one`: it is of several pieces, and the first that asks in a picture has the answer for all of them. */
    of(who: unknown, m: V3, x: V3, y: V3, z: V3, whose: Whose, one = false): number {
      if (!shot) return 0
      const o = all.get(who)
      if (one && o?.picture === picture) return o.u
      // (`last`: the tick at which it was in his way last. Only on the alp.)
      const hid = !(softly && under(m, [x, y, z], him, shot.at)) && hides(m, x, y, z, him, shot, whose, o?.is), last = hid ? now : o?.last ?? -1e9, is = hid || (softly && !!o?.is && now - last < CLEAR && !under(m, [x, y, z], him, shot.at))
      if (!o && !is && !one) return 0
      const goes = o && o.u > 0 && o.u < 1 ? o.goes : is, u = Math.max(0, Math.min(1, (o?.u ?? 0) + (o?.tick === now ? 0 : goes ? step : -step)))
      if (u || is) all.set(who, { u, is, goes, tick: now, picture, last })
      // Nothing of it goes: that is known for this picture only.
      else if (one) all.set(who, { u, is, goes, tick: -Infinity, picture, last })
      else all.delete(who)
      return u
    },
  }
}
export type Goings = ReturnType<typeof goings>
