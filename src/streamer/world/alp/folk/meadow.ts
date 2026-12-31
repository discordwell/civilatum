import { add, atIn, clamp, cross, dice, mul, smooth, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { coloursOf, figure, type Figure } from '../../cast/craft/figure'
import { say } from '../../ride/moments'
import type { Actor, Herd, RGB, Site, State, World } from '../../types'
import { FLOWERS, MOST, type Flower } from '../flora/sown'
import { floraOf } from '../flora/grows'
import { KINDS } from '../flora/plants'
import { YARD, yardAt } from '../flora/stands'
import { BEE, BUTTERFLIES, GRASSHOPPER, LADYBIRD } from './insects'

// Who lives in the grass: bees that know where they are going, butterflies that do not, ladybirds that climb to the tip of a blade and open their wings, and a grasshopper who is gone. They are wherever there are flowers, on the flowers that
// stand there (alp/flora/stands.ts): each square of the meadow has its own, and only those round him are worked out. Where somebody is comes out of the time and of who he is, and of how near the mouse is; so nothing of it is kept but the jumps.

/** Squares round him that are alive. */
const ROUND = 2
type P = readonly [x: number, y: number, z: number]
/** What one sits on: the middle of a flower's head, and how high it stands. */
interface Perch { at: P; tall: number }
interface Square { perches: Perch[]; /** Two blades for a ladybird, if she lives here: their feet. */ blades: readonly [P, P] | null; hopper: P | null; seed: number }
/** Flowers that stand still enough for somebody to sit on them. */
const SEATS: readonly Flower[] = ['daisy', 'clover', 'dandelion', 'aster', 'yarrow', 'buttercup']
const fract = (v: number): number => v - Math.floor(v)
/** The painter's own dice for a plant (draw/alp/blades.ts `roll`): so high he draws it. */
function roll(x: number, y: number): readonly [number, number, number, number] {
  let q = [fract(x * 0.1031), fract(y * 0.103), fract(x * 0.0973), fract((x + y) * 0.1099)] as [number, number, number, number]
  const d = q[0] * (q[3] + 33.33) + q[1] * (q[2] + 33.33) + q[2] * (q[0] + 33.33) + q[3] * (q[1] + 33.33)
  q = [q[0] + d, q[1] + d, q[2] + d, q[3] + d]
  return [fract((q[0] + q[1]) * q[2]), fract((q[0] + q[2]) * q[1]), fract((q[1] + q[2]) * q[3]), fract((q[2] + q[3]) * q[0])]
}
const lands = new WeakMap<World, Map<number, Square>>()
const ground = (w: World, x: number, z: number): number => w.solid.under(x, 400, z)?.y ?? NaN
function grassAt(w: World, x: number, z: number): number {
  const { side, cell, half } = w.land, i = Math.round((x + half) / cell), j = Math.round((z + half) / cell)
  return i < 0 || j < 0 || i >= side || j >= side ? 0 : (floraOf(w).layers[(j * side + i) * 4]! / 255) * MOST
}
/** A square is worked out when he comes near it, one in a tick: until then nobody is there, and it is forty metres away. */
function squareAt(w: World, i: number, j: number, makes: boolean): Square | null {
  let all = lands.get(w)
  if (!all) lands.set(w, (all = new Map()))
  const key = (i + 512) * 1024 + j + 512, had = all.get(key)
  if (had || !makes) return had ?? null
  const yard = yardAt(w, i, j), perches: Perch[] = [], seed = Math.abs(i * 73 + j * 151) + 1
  for (const f of SEATS) {
    const n = FLOWERS.indexOf(f), k = KINDS[n]!, list = yard[n]!
    // The first few of each will do: nobody counts them.
    for (let p = 0; p < Math.min(list.length, 40) && perches.length < 28; p += 4) {
      const [x, z, a, b] = [list[p]!, list[p + 1]!, list[p + 2]!, list[p + 3]!], y = ground(w, x, z), r = roll(b * 577 + 3, a * 577 + 3), r1 = roll(a * 811, b * 811), grass = grassAt(w, x, z)
      if (!Number.isFinite(y) || y < 5) continue
      let tall = k.tall[0] + (k.tall[1] - k.tall[0]) * r[3]
      if (grass > 2) tall *= clamp((grass * 0.92) / k.tall[1], 0.75, 1.25)
      const lean = (0.05 + 0.16 * r[2] * r[2]) * k.limp + 0.05 * k.limp, turn = r1[3] * Math.PI * 2
      perches.push({ at: [x + Math.cos(turn) * lean * tall, y + tall * (1 - 0.38 * lean * lean) + 0.03, z + Math.sin(turn) * lean * tall], tall })
    }
  }
  const spot = (n: number): P => { const x = (i + 0.15 + 0.7 * dice(seed + n)) * YARD, z = (j + 0.15 + 0.7 * dice(seed + n + 50)) * YARD; return [x, ground(w, x, z), z] }
  const good = (p: P): boolean => Number.isFinite(p[1]) && p[1] > 5 && w.solid.under(p[0], 400, p[2])?.floor === 'grass' && grassAt(w, p[0], p[2]) > 0.45
  let blades: Square['blades'] = null, hopper: P | null = null
  if (perches.length > 3 && dice(seed + 7) < 0.55) { const a = spot(11), b: P = [a[0] + 2.6 + 2 * dice(seed + 12), 0, a[2] + (dice(seed + 13) - 0.5) * 4], c: P = [b[0], ground(w, b[0], b[2]), b[2]]; if (good(a) && good(c)) blades = [a, c] }
  if (dice(seed + 8) < 0.4) { const a = spot(21); if (good(a)) hopper = a }
  const it = { perches, blades, hopper, seed }
  all.set(key, it)
  return it
}

// ---- who is drawn

/** A blade of grass for one ladybird: it bends as far as she is up on it. */
const PIECES = 6, BLADE_LONG = 5.2
const BLADE = figure({
  id: 'alp.blade', cell: 0.1, reach: 3.4,
  bones: Object.fromEntries(Array.from({ length: PIECES }, (_, i) => [`b${i}`, [0, (i * BLADE_LONG) / PIECES, 0]])) as unknown as Record<'b0', V3>,
  paints: { green: 0x6f9a36, pale: 0x9dba58 },
  skins: [{ stuff: 'wing', paint: ['green', 'pale'], patch: (p) => Math.abs(p[2]) - 0.02, seam: (p) => Math.abs(Math.abs(p[2]) - 0.07) + 0.004, warp: (p) => [p[0] + 0.5 * Math.abs(p[2]), p[1], p[2]],
    line: { path: (t) => [0, BLADE_LONG * t, 0], r: 0.014, flat: (t) => [0, 0, 0.15 * Math.sin(Math.PI * Math.min(1, 0.32 + 0.68 * t)) ** 0.8 * (t > 0.995 ? 0.02 : 1)], steps: 18, sides: 6 },
    hold: ((p: V3) => { const u = clamp((p[1] / BLADE_LONG) * PIECES - 0.5, 0, PIECES - 1), i = Math.min(PIECES - 2, Math.floor(u)); return [`b${i}`, `b${i + 1}`, u - i] }) as never }],
})
class Pen {
  at = new Float32Array(0)
  own = new Float32Array(0)
  n = 0
  readonly herd: Herd
  private readonly bones: readonly { name: string; j: V3 }[]
  constructor(readonly it: Figure, paints?: Partial<Record<string, RGB>>) {
    this.bones = it.names.map((name) => ({ name, j: it.bones[name]! }))
    const colours = paints && it.colours.map((c, i) => paints[c] ?? coloursOf(it)[i])
    this.herd = { it, at: this.at, own: this.own, n: 0, ...(colours && { mien: { paints: colours } }) }
  }
  /** `turns`: for each bone how far it has turned about the way he looks (a wing), or its whole frame. */
  put(f: Frame, turns: (name: string) => number | Frame, seed: number, shut = 0): void {
    const size = this.bones.length * 12, i = this.n * size
    if (this.at.length < i + size) { const more = new Float32Array(Math.max(size * 8, this.at.length * 2)); more.set(this.at); this.at = more; const own = new Float32Array((more.length / size) * 4); own.set(this.own); this.own = own }
    let k = i
    for (const { name, j } of this.bones) {
      const t = turns(name)
      let g: Frame
      if (typeof t !== 'number') g = t
      else if (!t) g = { ...f, o: atIn(f, j) }
      else { const c = Math.cos(t), s = Math.sin(t); g = { o: atIn(f, j), x: f.x, y: add(mul(f.y, c), f.z, s), z: add(mul(f.z, c), f.y, -s) } }
      for (const v of [g.o, g.x, g.y, g.z]) { this.at[k++] = v[0]; this.at[k++] = v[1]; this.at[k++] = v[2] }
    }
    this.own.set([seed, 0, 0, shut], this.n++ * 4)
  }
  done(): Herd { Object.assign(this.herd, { at: this.at, own: this.own, n: this.n }); return this.herd }
}
const framed = (o: V3, x: V3, up: V3): Frame => { const a = unit(x), z = unit(cross(a, up)), y = cross(z, a); return { o, x: a, y, z } }
const sizedBy = (f: Frame, k: number): Frame => ({ o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) })
const between = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
const TAU = Math.PI * 2

/** The jumps: which square's hopper, when, and which way. Plain JSON. */
export interface LifeMe { tick: number; at: V3; v: number; gone: { key: number; tick: number; from: V3; way: number }[] }
const GONE = 60 * 24, FLIES = 74

export function life(): Actor<LifeMe> {
  let world: World | null = null
  const dusty: Partial<Record<string, RGB>> = { tips: [0.93, 0.92, 0.88], gold: [0.74, 0.7, 0.62], load: [0.95, 0.94, 0.9] }
  const bees = [new Pen(BEE as unknown as Figure), new Pen(BEE as unknown as Figure, dusty)], flies = BUTTERFLIES.map((b) => new Pen(b as unknown as Figure)), birds = new Pen(LADYBIRD as unknown as Figure), blades = new Pen(BLADE as unknown as Figure), hoppers = new Pen(GRASSHOPPER as unknown as Figure)
  const all = [...bees, ...flies, birds, blades, hoppers], herds = all.map((p) => p.herd)

  /** How far somebody who sits at `p` has gone up because he comes too near. */
  const shy = (me: LifeMe, p: V3, near: number): number => smooth(clamp((near - Math.hypot(p[0] - me.at[0], p[1] - 1.5 - me.at[1], p[2] - me.at[2])) / (near * 0.55)))
  /** From one flower to the next. `u` 0 to 1 while somebody flies; how long he sits is his own affair. */
  const trip = (sq: Square, who: number, t: number, long: number, wings: number): { from: Perch; to: Perch; u: number; sits: number; slot: number } => {
    const s = t + who * 7.3, slot = Math.floor(s / long), n = sq.perches.length, pick = (k: number): Perch => sq.perches[Math.floor(dice(k * 13 + who * 37 + sq.seed) * n) % n]!
    const w = s - slot * long
    return { from: pick(slot), to: pick(slot + 1), u: clamp(w / wings), sits: w - wings, slot }
  }
  function bee(me: LifeMe, sq: Square, who: number, now: number): void {
    const { from, to, u, sits, slot } = trip(sq, who, now, 3.4 + 1.6 * dice(who + sq.seed), 1.25), up = shy(me, to.at, 4.2), pen = bees[(who + sq.seed) % 3 === 0 ? 1 : 0]!
    const flies = u < 1 || up > 0.03, k = smooth(u), a = now * (flies ? 3 : 1.5) + who * 2 + slot, high = 0.7 + 0.6 * dice(slot + who)
    // It is a straight line, for they know the way; and then it goes round on the head with its nose in it.
    const o = add(between(from.at, to.at, k), [0.16 * Math.cos(a) * (1 - up) + 0.9 * up * Math.cos(now * 5 + who), 4 * k * (1 - k) * high + 1.5 * up + (flies ? 0.12 * Math.sin(now * 17 + who) : 0) - 0.12 * +!flies, 0.16 * Math.sin(a) * (1 - up) + 0.9 * up * Math.sin(now * 5 + who)])
    const way: V3 = u < 1 ? [to.at[0] - from.at[0] + 0.01, 0.12, to.at[2] - from.at[2]] : [-Math.sin(a), flies ? 0.1 : -0.35 + 0.1 * Math.sin(sits * 21), Math.cos(a)]
    const f = framed(o, way, [0, 1, 0]), beat = flies ? 0.35 + 0.95 * Math.sin(now * 163 + who) : 0.12 + 0.06 * Math.max(0, Math.sin(sits * 9)) * Math.sin(now * 90)
    pen.put(f, (n) => (n === 'wingR' ? -beat : n === 'wingL' ? beat : n === 'belly' ? { ...f, o: atIn(f, [-0.16, 0.42, 0]), x: unit(add(f.x, f.y, 0.22 * Math.sin(now * (flies ? 4 : 13) + who))) } : 0), who)
  }
  function butterfly(me: LifeMe, sq: Square, who: number, now: number): void {
    const { from, to, u, sits, slot } = trip(sq, who + 40, now, 7 + 4 * dice(who + sq.seed + 3), 3.1), up = shy(me, to.at, 5.5), n = (who + sq.seed) % flies.length, pen = flies[n]!, size = [0.95, 1.15, 1.35][n]!
    const goes = u < 1 || up > 0.03, k = smooth(u), t = now + who * 3
    // They fly as if somebody changed his mind for them, four times a second.
    const strays: V3 = [Math.sin(t * 3.1) + 0.6 * Math.sin(t * 7.3), 0.7 * Math.sin(t * 5.3) + 0.5 * Math.abs(Math.sin(t * 11)), Math.cos(t * 2.7) + 0.6 * Math.sin(t * 6.1)], loose = goes ? 4 * k * (1 - k) * (u < 1 ? 1 : 0) + up : 0
    const o = add(add(between(from.at, to.at, k), strays, 0.62 * loose), [0, 1, 0], 2.3 * 4 * k * (1 - k) * +(u < 1) + 2.4 * up - 0.42 * size), turn = goes ? 0.7 * Math.sin(t * 2.3) : 0
    const line: V3 = u < 1 ? [to.at[0] - from.at[0] + 0.01, 0.25, to.at[2] - from.at[2]] : [Math.cos(slot * 2.4), 0.18, Math.sin(slot * 2.4)], c = Math.cos(turn), z = Math.sin(turn)
    const f = sizedBy(framed(o, [line[0] * c - line[2] * z, line[1], line[0] * z + line[2] * c], [0, 1, 0]), size)
    // In the sun it opens and shuts, slowly, and now and then it stays open for a while.
    const open = goes ? 0.35 + 1.05 * Math.sin(now * 38 + who) : 0.62 + 0.72 * Math.sin(sits * 1.5 - 1.2) * (Math.sin(sits * 0.7) > -0.4 ? 1 : 0.15)
    pen.put(f, (b) => (b === 'foreR' ? -open : b === 'foreL' ? open : b === 'hindR' ? -open * 0.9 + 0.04 : b === 'hindL' ? open * 0.9 - 0.04 : 0), who)
  }
  /** Fifteen seconds of a ladybird: up the blade, to its very tip; there she turns round, opens her coat, and goes. Or she does not: then she lies on her back in the grass for a while. */
  const TURN = 15
  function ladybird(me: LifeMe, sq: Square, now: number): void {
    const s = now + sq.seed * 3.7, slot = Math.floor(s / TURN), t = s - slot * TURN, on = (k: number): 0 | 1 => (dice(k * 7 + sq.seed) < 0.5 ? 0 : 1), a = on(slot), b = on(slot + 1), feet = sq.blades!, does = a !== b
    const up = t < 5.6 ? smooth(t / 5.6) * 0.985 : t < 7.6 ? 0.985 : 0, sway = 0.07 * Math.sin(now * 1.3 + sq.seed), off = t - 7.6, whips = off > 0 && off < 2.5 ? 0.6 * Math.exp(-off * 1.9) * Math.cos(off * 13) : 0
    const curves = [0, 1].map((k) => (k === a && up ? 0.22 + 1.25 * up * up + sway * (1 + up) + (t > 5.6 ? 0.05 * Math.sin(now * 9) : 0) : 0.22 + sway + (k === a ? 0.35 * whips : 0)))
    const lines = feet.map((foot, k) => {
      const yaw = dice(sq.seed + k + 90) * TAU, side: V3 = [Math.cos(yaw), 0, Math.sin(yaw)], out: Frame[] = []
      let o: V3 = [foot[0], foot[1] - 0.05, foot[2]]
      for (let i = 0; i < PIECES; i++) { const w = curves[k]! * (0.12 + 0.88 * (i / (PIECES - 1)) ** 1.3), y = unit(add(mul([0, 1, 0], Math.cos(w)), side, Math.sin(w))), x = unit(add(mul(side, Math.cos(w)), [0, -1, 0], Math.sin(w))); out.push({ o, x, y, z: cross(x, y) }); o = add(o, y, BLADE_LONG / PIECES) }
      blades.put(out[0]!, (n) => out[+n.slice(1)]!, k)
      return { out, tip: o }
    })
    const line = lines[a]!, flat = (k: number): V3 => [feet[k]![0], feet[k]![1], feet[k]![2]], size = 1
    let f: Frame, open = 0, wings = 0, shut = 0
    if (t < 7.6) {
      // On its upper side, her head to the tip; and there, round once, for there is no more of it.
      const u = Math.min(PIECES - 0.01, up * PIECES), i = Math.floor(u), g = line.out[i]!, p = add(g.o, g.y, ((u - i) * BLADE_LONG) / PIECES), turn = smooth((t - 5.7) / 0.9) * Math.PI * 0.55, walk = t < 5.6 ? 0.07 * Math.sin(now * 14) : 0
      const x = unit(add(mul(g.y, Math.cos(turn)), g.z, Math.sin(turn) + walk))
      f = framed(add(p, g.x, -0.02), x, mul(g.x, -1))
      open = smooth((t - 6.7) / 0.3) - 0.8 * smooth((t - 7.02) / 0.1) * +(t < 7.2) * 1
      wings = t > 7.2 ? 1 : 0
    } else if (does) {
      const u = clamp((t - 7.6) / 3.6), k = smooth(u), from = line.tip, to = flat(b), o = add(add(between(from, to, k), [0, 1, 0], 5.2 * k * (1 - k) + 0.1), [Math.sin(now * 3), 0.4 * Math.sin(now * 6), Math.cos(now * 2.6)], 0.4 * Math.sin(Math.PI * u))
      // She flies as a cupboard would.
      f = framed(o, [to[0] - from[0], u < 1 ? 1.1 - 1.5 * u : 0, to[2] - from[2]], [0, 1, 0])
      open = u < 1 ? 1 : 1 - smooth((t - 11.2) / 0.5); wings = u < 1 ? 1 : 0
    } else {
      const falls = clamp((t - 7.6) / 0.62), away = line.tip, y = feet[a]![1], o: V3 = [away[0], away[1] + 0.5 * falls - (away[1] + 0.5 - y - 0.62) * falls * falls, away[2]], rights = smooth((t - 11.1) / 0.45), back = clamp((t - 11.8) / 3), base = flat(a)
      const p: V3 = back > 0 ? between([away[0], y, away[2]], base, smooth(back)) : [o[0], Math.max(y + 0.72 * (1 - rights), o[1]) + 0.5 * Math.sin(Math.PI * rights), o[2]]
      const over = falls < 1 ? falls * Math.PI : Math.PI * (1 - rights), yaw = sq.seed + (falls >= 1 && t < 11.1 ? 0.5 * Math.sin(now * 2.2) : 0), ahead: V3 = back > 0 ? [base[0] - away[0] + 0.01, 0, base[2] - away[2]] : [Math.cos(yaw), 0, Math.sin(yaw)]
      const g = framed(p, ahead, [0, 1, 0]), rock = falls >= 1 && t < 11.1 ? 0.22 * Math.sin(now * 11) : 0
      f = { o: g.o, x: g.x, y: add(mul(g.y, Math.cos(over + rock)), g.z, Math.sin(over + rock)), z: add(mul(g.z, Math.cos(over + rock)), g.y, -Math.sin(over + rock)) }
      open = t < 8 ? 1 : t > 10.9 && t < 11.6 ? 1 : 0; wings = t < 8 ? 1 : 0
      shut = falls >= 1 && t < 8.7 ? 1 : 0
    }
    const near = shy(me, f.o, 2.4)
    if (near) f = { ...f, o: add(f.o, [0, 1, 0], near) }
    const beat = Math.sin(now * 141) * 0.9 + 0.35, g = sizedBy(f, size)
    // Her coat turns up and out from its front corner.
    const coat = (k: 1 | -1): Frame => { const c = framed(atIn(g, [0.4, 0.66, 0.05 * k]), add(add(f.x, f.y, -1.0 * open), f.z, -0.55 * open * k), add(f.y, f.x, 0.8 * open)); return c }
    birds.put(g, (n) => (n === 'caseR' ? (open > 0.02 ? coat(1) : 0) : n === 'caseL' ? (open > 0.02 ? coat(-1) : 0) : n === 'wingR' ? (wings ? -beat : HIDDEN) : n === 'wingL' ? (wings ? beat : HIDDEN) : 0), sq.seed, Math.max(shut, now % 3.7 < 0.1 ? 1 : 0))
  }
  const HIDDEN: Frame = { o: [0, -1e4, 0], x: [1e-4, 0, 0], y: [0, 1e-4, 0], z: [0, 0, 1e-4] }
  function hopper(me: LifeMe, sq: Square, key: number, now: number): void {
    const jump = me.gone.find((g) => g.key === key), t = jump ? me.tick - jump.tick : -1
    if (jump && t >= FLIES) return
    const home = sq.hopper!, yaw = jump ? jump.way : dice(sq.seed + 5) * TAU, u = jump ? t / FLIES : 0, far = 17 * u, o: V3 = [home[0] + Math.cos(yaw) * far, home[1] + 9 * 4 * u * (1 - u) * 0.8, home[2] + Math.sin(yaw) * far]
    const f = framed(o, [Math.cos(yaw), jump ? 1.3 - 2.6 * u : 0.06, Math.sin(yaw)], [0, 1, 0]), kick = jump ? smooth(t / 5) : 0, chews = 0.05 * Math.sin(now * 9)
    const leg = (k: 1 | -1): [Frame, Frame] => {
      const hip = atIn(f, [-0.1, 0.46, 0.13 * k]), thigh = framed(hip, add(add(mul(f.x, -0.62 - 0.4 * kick), f.y, 0.82 * (1 - kick) - 0.1), f.z, 0.14 * k), f.z), knee = add(hip, thigh.x, 0.7)
      return [thigh, framed(knee, add(add(mul(f.x, -0.28 - 0.7 * kick), f.y, -1 + 0.7 * kick), f.z, 0.1 * k), f.z)]
    }
    const [r, l] = [leg(1), leg(-1)]
    hoppers.put(f, (n) => (n === 'thighR' ? r[0] : n === 'shinR' ? r[1] : n === 'thighL' ? l[0] : n === 'shinL' ? l[1] : n === 'head' ? { ...f, o: atIn(f, [0.4, 0.5, 0]), x: unit(add(f.x, f.y, chews)) } : 0), sq.seed)
  }
  const round = (me: LifeMe, w: World, each: (sq: Square, key: number, near: boolean) => void): void => {
    const [i, j] = [Math.floor(me.at[0] / YARD), Math.floor(me.at[2] / YARD)]
    for (let b = j - ROUND; b <= j + ROUND; b++) for (let a = i - ROUND; a <= i + ROUND; a++) { const sq = squareAt(w, a, b, false); if (sq) each(sq, (a + 512) * 1024 + b + 512, Math.max(Math.abs(a - i), Math.abs(b - j)) < 2) }
  }
  /** The next square that is not there yet, the nearest first. All of them at once where he has only just come. */
  const makes = (me: LifeMe, w: World, all_: boolean): void => {
    const [i, j] = [Math.floor(me.at[0] / YARD), Math.floor(me.at[2] / YARD)]
    for (let r = 0; r <= ROUND; r++) for (let b = j - r; b <= j + r; b++) for (let a = i - r; a <= i + r; a++) if (!squareAt(w, a, b, false)) { squareAt(w, a, b, true); if (!all_) return }
  }
  return {
    id: 'alp.life', at: [0, 0, 0], wakes: 1e5, seen: 1e5, roams: true,
    begin: () => ({ tick: 0, at: [0, 0, 0], v: 0, gone: [] }),
    step(me, s: State, w) {
      world = w
      const him = s.fall?.him.at ?? s.ride.at
      Object.assign(me, { tick: s.tick, at: [him[0], him[1], him[2]], v: s.ride.v })
      makes(me, w, s.tick < 2)
      if (s.tick % 3) return
      me.gone = me.gone.filter((g) => s.tick - g.tick < GONE || Math.hypot(g.from[0] - him[0], g.from[2] - him[2]) < 50)
      round(me, w, (sq, key) => {
        const h = sq.hopper
        if (!h || me.gone.some((g) => g.key === key) || Math.hypot(h[0] - him[0], h[2] - him[2]) > 8.5) return
        // Away from him, and always a little to one side. One has only just seen him.
        me.gone.push({ key, tick: s.tick, from: h as V3, way: Math.atan2(h[2] - him[2], h[0] - him[0]) + (dice(sq.seed + s.tick) - 0.5) })
        say(s, 'grasshopper', 1, h as V3, 1, 'grasshopper')
      })
    },
    draw() {},
    herds(me) {
      const w = world
      for (const p of all) p.n = 0
      if (w) {
        const now = me.tick / 60
        round(me, w, (sq, key, near) => {
          const n = sq.perches.length
          if (n > 2) {
            for (let k = 0; k < (near ? Math.min(4, Math.ceil(n / 7)) : 1); k++) bee(me, sq, k, now)
            for (let k = 0; k < Math.min(near ? 2 : 1, Math.floor((n + 4 * dice(sq.seed + 31)) / 11)); k++) butterfly(me, sq, k, now)
          }
          if (sq.blades) ladybird(me, sq, now)
          if (sq.hopper) hopper(me, sq, key, now)
        })
      }
      for (const p of all) p.done()
      return herds
    },
  }
}
export function lifeOf(site: Site): void { site.actor(life()) }
