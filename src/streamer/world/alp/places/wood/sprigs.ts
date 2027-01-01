import { blend, dice, mix, Plant, step } from '../../flora/leafage'

// What grows in the wood, each as a net of its own (alp/flora/leafage.ts has the corners): true to life, one metre of it is a metre, its foot at the origin and up along y. How far a corner gives when somebody goes through it stands where a flower
// keeps how far up its stalk it is: 0 stiff, 1 its tip.

type P3 = readonly [number, number, number]
type RGB = readonly [number, number, number]
/**
 * The parts, for the painter: 0 to 5 are those of the flowers. Of `blade` to `veined` only a strip is here, and the painter cuts out of it, point by point, where the leaf ends (draw/alp/grove/cut.ts): so it is round and has its teeth from a hand's breadth away and from across the path, and costs four triangles or twenty and not
 * a hundred. `stem` and `berry` are strips too, and turn to whoever looks.
 */
export const WOODEN_PART = { bark: 6, needle: 7, moss: 8, cap: 9, blade: 10, leaflets: 11, heart: 12, veined: 13, plume: 14, stem: 15, berry: 16, spray: 17, deep: 18 } as const
/** 0 is seen from close by, 2 from far away. */
export type Near = 0 | 1 | 2
export interface Kind {
  draw(p: Plant, near: Near): void
  /** So many metres it is seen in its finest net, in its second one, and at all. (At the best quality nothing within six wheels has less than its finest: draw/alp/grove/index.ts, `SIX`.) */
  near: readonly [number, number, number]
  /** It lies down on the line from the eye to him, and moves in the wind: how much. */
  limp: number
  /** Far off there are fewer of it, and each is larger: how many are left at the end of its way. */
  thins?: number
}

/** A leaf out of nothing but its outline: from `o` along `to`, `side` across, `n` its upper side. */
const leaf = (p: Plant, o: P3, to: P3, side: P3, wide: (v: number) => number, long: number, colour: RGB | ((u: number, v: number) => RGB), part: number, net: readonly [number, number], flex: readonly [number, number], { hang = 0, fold = 0, thin = 0.7, own = -1 } = {}): void => {
  const from = p.data.length, n: P3 = [side[1] * to[2] - side[2] * to[1], side[2] * to[0] - side[0] * to[2], side[0] * to[1] - side[1] * to[0]]
  p.sheet((u, v) => {
    const w = u * wide(v) * long, d = v * long, h = Math.abs(w) * fold
    return [o[0] + to[0] * d + side[0] * w + n[0] * h, o[1] + to[1] * d + side[1] * w + n[1] * h - hang * v * v * long, o[2] + to[2] * d + side[2] * w + n[2] * h]
  }, { part: 'leaf', net, colour, at: (v) => mix(flex[0], flex[1], v), thin })
  named(p, from, part, own)
}
/** What a sheet has been called: from corner `from` on it is one of the wood's own parts. `own`: a number from 0 to 1 for this leaf alone, for no two are cut alike; it is told beside how far along the leaf a corner is (cut.ts). */
const named = (p: Plant, from: number, part: number, own = -1): void => { for (let i = from; i < p.data.length; i += 14) { p.data[i + 7] = part; if (own >= 0) p.data[i + 13]! += 0.5 + 2 * Math.floor(own * 15.99) } }
/** Leans a leaf over to its side by so much (radians): level, all leaves are lines for an eye as low as his. */
const rolled = (to: P3, side: P3, a: number): P3 => { const n = cross(side, to), [c, s] = [Math.cos(a), Math.sin(a)]; return [side[0] * c + n[0] * s, side[1] * c + n[1] * s, side[2] * c + n[2] * s] }
/** Two triangles that turn to whoever looks, upright along `up`, or all round if there is none: the painter says what one sees on them. */
const turning = (p: Plant, o: P3, r: number, up: P3 | null, flex: readonly [number, number], colour: RGB, part: number, own: number): void => {
  for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]] as const) p.data.push(o[0] + (up ? up[0] * v : 0), o[1] + (up ? up[1] * v : 0), o[2] + (up ? up[2] * v : 0), flex[v], r, 0, 0, part, ...colour, 0.8, u, v + 0.5 + 2 * Math.floor(own * 15.99))
}
const unit = (v: P3): P3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** A thin round thing through points: a stalk, a twig. */
const stick = (p: Plant, points: readonly P3[], thick: (v: number, u: number) => number, colour: RGB | ((u: number, v: number) => RGB), part: number, flex: (v: number) => number, round = 4): void => {
  const n = points.length - 1, at = (v: number): P3 => { const f = Math.min(n - 1e-6, v * n), i = Math.floor(f), k = f - i; return [0, 1, 2].map((a) => mix(points[i]![a]!, points[i + 1]![a]!, k)) as unknown as P3 }
  const from = p.data.length
  p.sheet((u, v) => {
    const o = at(v), t = unit([0, 1, 2].map((a) => at(Math.min(1, v + 0.02))[a]! - at(Math.max(0, v - 0.02))[a]!) as unknown as P3), x = unit(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), y = cross(x, t), a = -u * Math.PI, r = thick(v, u) // (that way round its outer side is outside)
    return [o[0] + (x[0] * Math.cos(a) + y[0] * Math.sin(a)) * r, o[1] + (x[1] * Math.cos(a) + y[1] * Math.sin(a)) * r, o[2] + (x[2] * Math.cos(a) + y[2] * Math.sin(a)) * r]
  }, { part: 'stalk', net: [round, n], colour, at: flex, thin: part === M.bark ? 0 : 0.35 })
  named(p, from, part)
}
const OUTLINE = (v: number): number => Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.02)))) * (1 - 0.35 * v)

const M = WOODEN_PART
/** Haircap moss: a few stems close together, upright, each with its leaves standing off all round it; from across the path only what one sees of it from above, a star. */
const star: Kind = {
  near: [6.5, 17, 34], limp: 0.6, thins: 0.12,
  draw(p, near) {
    const r = dice(11), high = 0.62
    if (!near) {
      // One in the middle and the others round it, lower the farther out they stand: so a cushion is round on top.
      for (let i = 0; i < 9; i++) { const a = i * 2.39996 + r(), d = 0.21 * Math.sqrt(i / 9), h = high * mix(0.8, 1.12, r()) * (1 - 1.1 * d); turning(p, [Math.cos(a) * d, -0.06, Math.sin(a) * d], mix(0.1, 0.14, r()), [Math.cos(a) * d * 0.5, h, Math.sin(a) * d * 0.5], [0, 1], [0.4, 0.5, 0.14], M.stem, r()) }
      return
    }
    for (let j = 0, rows = [5, 3, 2][near]!, each = [6, 5, 4][near]!; j < rows; j++) for (let i = 0; i < each; i++) {
      const v = (j + 0.6) / rows, a = ((i + j * 0.5) / each) * 6.2832 + r() * 0.5, up = mix(0.12, 1.15, v ** 1.6), y = high * (0.18 + 0.82 * v), long = mix(0.17, 0.25, r()) * 1.25 * mix(1, 0.75, v)
      const to = unit([Math.cos(a), up, Math.sin(a)]), side: P3 = [-Math.sin(a), 0, Math.cos(a)]
      leaf(p, [Math.cos(a) * 0.01, y, Math.sin(a) * 0.01], to, side, (w) => 0.17 * (1 - w), long, (_, w) => blend([0.13, 0.23, 0.05], blend([0.3, 0.44, 0.09], [0.52, 0.6, 0.16], v), step(0, 0.8, w)), M.moss, [1, 1], [v * 0.6, v], { hang: 0.18, thin: 0.75 })
    }
  },
}
/** Feather moss: a frond that lies out over the others, and out of its back grows the next. */
const feather: Kind = {
  near: [6.5, 17, 34], limp: 0.6, thins: 0.12,
  draw(p, near) {
    const r = dice(29), fronds = near === 2 ? 2 : 3
    for (let k = 0; k < fronds; k++) {
      const a = (k / fronds) * 6.2832 + r(), c = Math.cos(a), s = Math.sin(a), long = mix(0.42, 0.62, r()), rise_ = mix(0.2, 0.36, r()), side: P3 = [-s, 0, c]
      if (near === 2) { leaf(p, [0, 0.12, 0], unit([c, 0.35, s]), side, (v) => 0.3 * OUTLINE(v), long, [0.33, 0.42, 0.1], M.moss, [1, 2], [0, 1], { hang: 0.4, thin: 0.7 }); continue }
      // (From across the path it is the same strip with one joint less.)
      const from = p.data.length, lean = mix(-0.5, 0.5, r())
      p.sheet((u, v) => { const w = u * 0.44 * long * mix(0.55, 1, step(0, 0.3, v)) * (1 - 0.45 * step(0.5, 1, v)), o = v * 1.12; return [c * long * o - s * w, 0.06 + rise_ * Math.sin(o * 2.2) - Math.abs(w) * 0.5 + w * lean, s * long * o + c * w] }, { part: 'leaf', net: [2, near ? 2 : 4], colour: (_, v) => blend([0.27, 0.36, 0.08], [0.5, 0.56, 0.15], v), at: (v) => v, thin: 0.8 })
      named(p, from, M.plume, r())
    }
  },
}
/** A fern, ten metres high: a funnel of fronds, each a feather of feathers, the longest in its lower third, and its tip hangs. */
const fern: Kind = {
  near: [15, 40, 190], limp: 1,
  draw(p, near) {
    const r = dice(47), more = dice(48), fronds = near === 2 ? 7 : 9
    for (let k = 0; k < fronds; k++) {
      const a = ((k + 0.5 * r()) / fronds) * 6.2832, c = Math.cos(a), s = Math.sin(a), long = mix(8.4, 11.2, r()), lie = mix(0.75, 1.15, r()), side: P3 = [-s, 0, c], tone = 0.85 + 0.3 * r()
      // Up out of the middle, over, and its tip hangs.
      const line = (v: number): P3 => { const t = v * lie; return [c * long * 0.72 * (t * 0.42 + t * t * 0.5), long * (0.98 * v - 0.52 * lie * v ** 2.6 - 0.07 * v ** 7), s * long * 0.72 * (t * 0.42 + t * t * 0.5)] }
      const way = (v: number): P3 => unit([0, 1, 2].map((i) => line(Math.min(1, v + 0.02))[i]! - line(Math.max(0, v - 0.02))[i]!) as unknown as P3)
      const broad = (v: number): number => long * 0.2 * step(0.1, 0.42, v) * Math.sqrt(Math.max(0, 1 - ((v - 0.36) / 0.66) ** 2)) + 0.05
      const green = (v: number, t: number): RGB => { const g = blend([0.2, 0.34, 0.08], [0.42, 0.56, 0.14], 0.35 * v + 0.65 * t); return [g[0] * tone, g[1] * tone, g[2] * tone] }
      if (near === 2) {
        p.sheet((u, v) => { const w = 0.12 + 0.88 * v, o = line(w), b = broad(w) * (Math.round(v * 12) % 2 ? 1.05 : 0.5); return [o[0] + side[0] * u * b, o[1] - Math.abs(u) * b * 0.22, o[2] + side[2] * u * b] }, { part: 'leaf', net: [2, 12], colour: (_, v) => green(v, 0.5), at: (v) => v, thin: 0.75 })
        continue
      }
      // (At its foot it is brown, for there it has scales.)
      stick(p, Array.from({ length: near ? 4 : 11 }, (_, i) => line(i / (near ? 3 : 10))), (v) => 0.1 * (1 - 0.85 * v) + 0.012, (_, v) => blend([0.3, 0.2, 0.1], [0.42, 0.46, 0.17], step(0, 0.3, v)), 0, (v) => v, near ? 3 : 5)
      const pairs = 23
      for (let i = 0; i < pairs; i++) for (const e of [-1, 1]) {
        const v = 0.13 + 0.86 * ((i + 0.25 * (e + 1)) / pairs), o = line(v), t = way(v), w = broad(v), to = unit([side[0] * e + t[0] * 0.42, t[1] * 0.42 - 0.18, side[2] * e + t[2] * 0.42]), n = unit(cross(side, t)), across = unit(cross(n, to))
        // A strip, and its leaflets are cut out of it (cut.ts). Each bends down over its own length, and no two by the same.
        const droop = mix(0.1, 0.3, more()), lean = 0.5 * (more() - 0.5)
        leaf(p, o, to, rolled(to, across, lean), (x) => 0.15 * (1 - 0.94 * x ** 1.5), w, (_, x) => green(v, x), M.leaflets, near ? [1, 1] : [2, 4], [v, v], { hang: droop, fold: -0.22, thin: 0.85, own: more() })
      }
    }
    // Last year's, brown, on the ground.
    if (near < 2) for (let k = 0; k < 3; k++) {
      const a = r() * 6.2832, c = Math.cos(a), s = Math.sin(a), long = mix(4, 6.5, r())
      const from = p.data.length
      p.sheet((u, v) => { const b = 0.9 * Math.sin(Math.PI * Math.min(1, v + 0.12)) * (Math.round(v * 14) % 2 ? 1 : 0.35); return [c * long * v - s * u * b, 0.35 * Math.sin(v * 3) + 0.12, s * long * v + c * u * b] }, { part: 'leaf', net: [2, near ? 7 : 14], colour: [0.36, 0.23, 0.12], at: 0, thin: 0.3 })
      named(p, from, 5)
    }
    // And two that are still rolled up: a stalk in brown scales, and on top of it a snail of green.
    if (near < 2) for (const [turn, high, size] of [[0.9, 3.1, 0.42], [3.7, 2.1, 0.34]] as const) {
      const c = Math.cos(turn), s = Math.sin(turn), turns = near ? 9 : 26, up = near ? 2 : 6
      const at = (i: number): P3 => {
        const q = Math.max(0, i - up) / (turns - up), a = q * 10.5, w = size * (1 - q) ** 0.8, x = 0.25 + 0.12 * Math.min(1, i / up) + size - Math.cos(a) * w, y = high * Math.min(1, i / up) + Math.sin(a) * w
        return [c * x, y - 0.1, s * x]
      }
      stick(p, Array.from({ length: turns + 1 }, (_, i) => at(i)), (v) => mix(0.1, 0.045, v) * (1 + 0.5 * step(0.2, 0.45, v) * (1 - v)), (u, v) => blend(blend([0.34, 0.22, 0.11], [0.42, 0.5, 0.18], step(0.1, 0.4, v)), [0.5, 0.36, 0.18], near ? 0 : 0.55 * step(0.2, 0.9, Math.sin(v * 190 + u * 9))), 0, () => 0.15, near ? 3 : 5)
    }
  },
}
/** Bilberries: green twigs with corners, small bright leaves in two rows along them, and here and there a berry. */
const bilberry: Kind = {
  near: [13, 34, 110], limp: 0.8,
  draw(p, near) {
    for (let k = 0; k < (near === 2 ? 4 : 5); k++) {
      const r = dice(83 + k)
      let a = (k / 5) * 6.2832 + r(), o: P3 = [Math.cos(a) * 0.25, -0.1, Math.sin(a) * 0.25]
      const points: P3[] = [o], n = 6
      for (let i = 0; i < n; i++) { a += (i % 2 ? 1 : -1) * mix(0.3, 0.9, r()); o = [o[0] + Math.cos(a) * mix(0.28, 0.6, r()), o[1] + mix(0.55, 0.9, r()) * (1 - i * 0.05), o[2] + Math.sin(a) * mix(0.28, 0.6, r())]; points.push(o) }
      // It has edges, and where a twig goes off it is a little thicker.
      if (near < 2) stick(p, points, (v, u) => 0.058 * (1 - 0.55 * v) * (near ? 1 : 1 + 0.25 * Math.cos(u * Math.PI * 4)), (_, v) => blend([0.3, 0.27, 0.13], [0.38, 0.47, 0.15], step(0, 0.35, v)), 0, (v) => v, near ? 3 : 8)
      const leaves = [7, 5, 3][near]!
      for (let i = 1; i <= n; i++) for (let t = 0; t < (i < 3 ? 1 : 3); t++) {
        // (Each twig has dice of its own: so it is the same bush from wherever one sees it.)
        const own = dice(1000 + k * 64 + i * 8 + t), b = a + t * 2.2 + i * 1.3 + own(), q = points[i]!, long = mix(0.7, 1.3, own()), up = mix(0.15, 0.6, own()), lean = mix(0.25, 0.9, own()) * (own() > 0.5 ? 1 : -1), bears = own() > 0.52, ripe = ((k * 14 + i * 3 + t) * 0.618) % 1, more = dice(5000 + k * 64 + i * 8 + t)
        if (near === 2 && t) continue
        // At each leaf it goes off a little to the other side.
        const node = (l: number): number => (l + 0.6) / leaves, end = (v: number, l = -1): P3 => { const d = l < 0 ? 0 : (l % 2 ? -0.03 : 0.03) * long; return [q[0] + Math.cos(b) * long * v - Math.sin(b) * d, q[1] + long * (up * v - 0.12 * v * v), q[2] + Math.sin(b) * long * v + Math.cos(b) * d] }
        if (!near) stick(p, [q, ...Array.from({ length: leaves }, (_, l) => end(node(l), l))], (v) => 0.03 * (1 - 0.55 * v), [0.42, 0.5, 0.17], 0, () => i / n, 3)
        for (let l = 0; l < leaves; l++) {
          const v = node(l), c = near ? end(v) : end(v, l), e = b + (l % 2 ? 1 : -1) * mix(0.6, 1.1, more()), to = unit([Math.cos(e), mix(-0.15, 0.5, more()), Math.sin(e)]), size = mix(0.34, 0.52, more()) * (near === 2 ? 1.7 : near ? 1.2 : 1), g = more()
          leaf(p, c, to, rolled(to, unit(cross([0, 1, 0], to)), near === 2 ? 0 : lean + 0.5 * (more() - 0.5)), (x) => (near === 2 ? 0.4 * (1 - x) : 0.32), size, (_, x) => blend(blend([0.2, 0.36, 0.09], [0.45, 0.58, 0.17], g), g > 0.93 ? [0.62, 0.3, 0.12] : [0.36, 0.52, 0.16], x), near === 2 ? 2 : M.blade, near === 2 ? [1, 1] : near ? [1, 2] : [2, 4], [i / n, i / n], { fold: near ? 0.3 : 0.38, hang: near ? 0.12 : 0.24, thin: 0.75, own: near === 2 ? -1 : g })
        }
        // A berry hangs under the twig, on a thread; one in six is still red, and one in ten green.
        if (bears) {
          const c = end(0.35), colour: RGB = ripe < 0.1 ? [0.42, 0.5, 0.2] : ripe < 0.27 ? [0.55, 0.1, 0.1] : [0.2, 0.24, 0.42]
          if (!near) stick(p, [c, [c[0] + 0.02, c[1] - 0.05, c[2]], [c[0], c[1] - 0.1, c[2]]], () => 0.014, [0.42, 0.44, 0.18], 0, () => i / n, 3)
          turning(p, [c[0], c[1] - 0.26, c[2]], 0.2 * mix(0.86, 1.1, ripe), null, [i / n, i / n], colour, M.berry, more())
        }
      }
    }
  },
}
/** Wood sorrel: three hearts on a red thread, each folded along its middle; and a white flower with violet veins that hangs its head a little. */
const sorrel: Kind = {
  near: [11, 28, 48], limp: 1, thins: 0.3,
  draw(p, near) {
    const r = dice(131), many = [4, 3, 2][near]!
    for (let k = 0; k < many; k++) {
      const a = r() * 6.2832, d = mix(0.1, 0.55, r()), high = mix(0.75, 1.35, r()), top: P3 = [Math.cos(a) * d * 1.6, high, Math.sin(a) * d * 1.6], turn = r() * 6
      if (near < 2) stick(p, [[Math.cos(a) * d * 0.4, 0, Math.sin(a) * d * 0.4], [Math.cos(a) * d * 1.1, high * 0.6, Math.sin(a) * d * 1.1], top], () => 0.012 + near * 0.01, (_, v) => blend([0.52, 0.27, 0.2], [0.5, 0.5, 0.22], v), 0, (v) => v, 3)
      for (let i = 0; i < 3; i++) {
        const b = turn + (i / 3) * 6.2832, c = Math.cos(b), s = Math.sin(b), size = mix(0.3, 0.4, r()) * (near === 2 ? 1.3 : 1), fold = mix(0.35, 0.8, r()), from = p.data.length
        p.sheet((u, v) => {
          const x = u * size * 0.98, y = v * size
          // Each half is a little vaulted, and towards its end it hangs: three flat kites had been nobody's leaf.
          return [top[0] + c * y - s * x, top[1] - Math.abs(x) * fold * (1 - 0.35 * Math.abs(u)) + 0.12 * y - 0.5 * y * v, top[2] + s * y + c * x]
        }, { part: 'leaf', net: near === 2 ? [2, 1] : near ? [2, 2] : [4, 3], colour: (u, v) => blend([0.33, 0.5, 0.14], [0.5, 0.64, 0.2], v * 0.6 + 0.3 * Math.abs(u)), at: 1, thin: 0.95 })
        named(p, from, M.heart, (k * 3 + i + 0.5) / 13)
      }
    }
    if (near < 2) {
      const high = 1.3, o: P3 = [0.12, high, -0.1], lean: P3 = [0.34, 0.9, -0.28]
      stick(p, [[0, 0, 0], [0.06, high * 0.6, -0.04], [0.1, high * 0.93, -0.08], o], () => 0.012, [0.6, 0.42, 0.32], 0, (v) => v, 3)
      // Five petals, each over the next: a bowl, and its rim turns out.
      const x = unit(cross(lean, [0, 0, 1])), z = cross(x, lean)
      for (let i = 0; i < 5; i++) {
        const b = (i / 5) * 6.2832, c = Math.cos(b), s = Math.sin(b), from = p.data.length, size = 0.3 * (1 + 0.07 * Math.sin(i * 2.7)), open = 1 + 0.16 * Math.sin(i * 4.1)
        p.sheet((u, v) => {
          const w = u * 0.19 * (0.35 + 0.65 * step(0, 0.6, v)), out = size * open * (0.28 * v + 0.72 * v * v), up = size * (0.86 * v - 0.42 * v ** 3) + 1.4 * w * w * v + (i % 2 ? 0.006 : 0), q = [c * out - s * w, up, s * out + c * w]
          return [o[0] + x[0] * q[0]! + lean[0] * q[1]! + z[0] * q[2]!, o[1] + x[1] * q[0]! + lean[1] * q[1]! + z[1] * q[2]!, o[2] + x[2] * q[0]! + lean[2] * q[1]! + z[2] * q[2]!]
        }, { part: 'petal', net: near ? [2, 2] : [4, 5], colour: [0.87, 0.85, 0.85], at: 1, thin: 0.9 })
        named(p, from, M.veined, (i + 0.5) / 5)
      }
      // What stands in it, yellow at its tips.
      if (!near) for (let i = 0; i < 6; i++) { const b = i * 1.0472, d = i ? 0.035 : 0; stick(p, [o, [o[0] + lean[0] * 0.16 + Math.cos(b) * d, o[1] + lean[1] * 0.16, o[2] + lean[2] * 0.16 + Math.sin(b) * d]], (v) => 0.006 + 0.008 * step(0.7, 0.9, v), (_, v) => blend([0.8, 0.84, 0.66], [0.9, 0.76, 0.3], step(0.6, 0.8, v)), 0, () => 1, 3) }
    }
  },
}
/** A bough of a spruce: it goes out, sinks, lifts its tip, and its twigs hang from it like a curtain. Its foot is at the trunk, it goes along x; a metre of it is a metre of a bough of thirty. */
export const LONG = 30
const twig = (p: Plant, o: P3, to: P3, across: P3, long: number, wide: number, teeth: number, tone: number, flex: number): void => {
  const up = unit(cross(across, to)), at = (v: number): P3 => [o[0] + to[0] * v * long, o[1] + to[1] * v * long - 0.16 * v * v * long, o[2] + to[2] * v * long]
  const green = (out: number, v: number): RGB => { const c = blend(blend([0.075, 0.12, 0.05], [0.14, 0.23, 0.075], out), [0.3, 0.42, 0.12], step(0.66, 1, v) * (0.4 + 0.6 * out)); return [c[0] * tone, c[1] * tone, c[2] * tone] }
  const put = (q: P3, n: P3, c: RGB, u: number, v: number): void => { p.data.push(...q, flex, ...n, M.needle, ...c, 0.35, u, v) }
  // Needles, each as long as they are: to both sides, forwards, and a row that stands up.
  const half = (0.62 * long) / teeth
  for (let i = 0; i < teeth; i++) for (const [k, s, h] of [[0, -1, 0.12], [1, 1, 0.12], [2, 0.12, 0.8]] as const) {
    if (k === 2 && teeth < 3) continue
    const v = (i + 0.15 + 0.3 * k) / teeth, c = at(v), w = wide * (1 - 0.55 * v), f = 0.62 * w
    const tip: P3 = [c[0] + across[0] * s * w + to[0] * f + up[0] * h * w, c[1] + across[1] * s * w + to[1] * f + up[1] * h * w, c[2] + across[2] * s * w + to[2] * f + up[2] * h * w], a = at(Math.min(1, v + half / long)), b = at(Math.max(0, v - half / long * 0.55))
    const n = unit([up[0] - across[0] * s * 0.4, up[1] - across[1] * s * 0.4, up[2] - across[2] * s * 0.4])
    put(b, n, green(0, v), 0, 0)
    put(a, n, green(0.2, v), 0, 0)
    put(tip, n, green(1, v), 1, 1)
  }
}
/** The line of its stem, from the trunk out: it sinks, and lifts its tip again. */
const stem = (v: number): P3 => [LONG * v * (1 - 0.06 * v), -LONG * (0.30 * v - 0.235 * v ** 3), 1.2 * Math.sin(v * 5)]
const bough: Kind = {
  near: [62, 170, 1600], limp: 0.5,
  draw(p, near) {
    const r = dice(211), pairs = near ? 5 : 9
    stick(p, Array.from({ length: 6 }, (_, i) => stem(i / 5)), (v) => 0.42 * (1 - 0.88 * v), [0.27, 0.2, 0.15], M.bark, (v) => v * 0.6, near ? 3 : 5)
    for (let i = 0; i < pairs; i++) for (const e of [-1, 1]) {
      const v = 0.14 + 0.84 * ((i + 0.3 * (e + 1) + 0.3 * r()) / pairs), o = stem(v), long = LONG * mix(0.34, 0.13, v) * mix(0.8, 1.15, r()), to = unit([0.62, -0.28 - 0.2 * r(), e]), across = unit(cross(to, [0, 1, 0])), tone = mix(0.8, 1.2, r())
      twig(p, o, to, across, long, long * 0.22, near ? 5 : 9, tone, v)
      // And what hangs down from it.
      for (let k = 0; k < (near ? 1 : 3); k++) {
        const t = 0.3 + 0.55 * (k + r()) / (near ? 1 : 3), q: P3 = [o[0] + to[0] * long * t, o[1] + to[1] * long * t - 0.16 * t * t * long, o[2] + to[2] * long * t], down = unit([0.2 * (r() - 0.3), -1, 0.3 * (r() - 0.5)])
        twig(p, q, down, unit([0.5, 0, r() - 0.5]), long * mix(0.4, 0.66, r()), long * 0.1, near ? 3 : 6, tone * 0.9, v)
      }
    }
    twig(p, stem(0.9), unit([1, 0.1, 0]), [0, 0, 1], LONG * 0.16, LONG * 0.03, near ? 4 : 7, 1.15, 1)
  },
}
/**
 * The same bough from across the pasture: whole, and closed, for through needles that are thinner than a pixel the sky had sparkled. It hangs to both sides of its stem like a roof. `u` is how far out from the stem a corner lies, 1 at its rim, `v` how far along: by these the painter frays the rim
 * into tufts, each as large as his wheel (draw/alp/grove/stuffs.ts, `frayed`). Which of the two it is, the painter says for each (grove/index.ts, `AFAR`).
 */
const spray: Kind = {
  near: [0, 220, 1600], limp: 0.5,
  draw(p, near) {
    const parts = near < 2 ? 6 : 3, from = 0.24, wide = (v: number): number => LONG * 0.31 * step(-0.05, 0.42, v) * (1 - 0.86 * step(0.42, 1.08, v))
    const put = (q: P3, n: P3, u: number, v: number): void => { p.data.push(...q, 0.6 * v, ...unit(n), M.spray, ...blend([0.11, 0.15, 0.1], [0.2, 0.275, 0.16], v), 0.35, u, v) }
    const at = (v: number, u: number, e: number): readonly [P3, P3] => { const o = stem(v), w = wide(v) * u; return [[o[0] + 0.28 * w, o[1] - w * (0.2 + 0.42 * u), o[2] + e * w], [0.1 + 0.3 * u, 0.95 - 0.5 * u, e * (0.25 + 0.6 * u)]] }
    for (const e of [-1, 1]) for (let i = 0; i < parts; i++) {
      const [a, b] = [i, i + 1].map((k) => mix(from, 1.05, k / parts)) as [number, number], four = [[a, 0], [b, 0], [b, 1], [a, 1]] as const
      for (const k of [0, 1, 2, 0, 2, 3]) { const [v, u] = four[k]!, [q, n] = at(v, u, e); put(q, n, u, v) }
    }
  },
}
/** How high the spruce is for which a crown is made: it comes as large as its tree. */
export const CROWN = 250
/**
 * The dark in the middle of a crown, for a spruce of 250 m: what one sees between two boughs is this and no sky. It hangs in layers as they do, or it is an egg. `u` from -1 to 1 goes round it, `v` from its foot to its top, both in the steps of `LAYERED`; y is counted from the foot of the trunk.
 */
export const LAYERED = [8, 8] as const
export const within = (u: number, v: number): P3 => {
  const a = u * Math.PI, out = Math.abs(2 * ((v * LAYERED[1]) / 2 % 1) - 1), w = 21 * step(-0.05, 0.17, v) * (1 - v) ** 0.92 * (1 + 0.12 * Math.sin(a * 3 + v * 23)) * (0.66 + 0.4 * out) + 0.3
  return [Math.cos(a) * w, CROWN * mix(0.275, 0.985, v) - 3.5 * out * (1 - v), Math.sin(a) * w]
}
const crown: Kind = {
  near: [0, 0, 1600], limp: 0,
  draw(p) { p.sheet(within, { part: 'leaf', net: LAYERED, colour: [0.13, 0.18, 0.11], at: 0, thin: 0, faces: (u) => [Math.cos(u * Math.PI), 0.1, Math.sin(u * Math.PI)] }); named(p, 0, M.deep) },
}
/** A dead branch lower down, where no light comes any more: bare, broken, grey, with beards of lichen. */
const snag: Kind = {
  near: [40, 100, 260], limp: 0.12,
  draw(p, near) {
    const r = dice(307), long = 12, line = (v: number): P3 => [long * v, -long * (0.2 * v + 0.12 * v * v), 0.5 * Math.sin(v * 7)]
    stick(p, Array.from({ length: near ? 4 : 8 }, (_, i) => line(i / (near ? 3 : 7))), (v) => 0.26 * (1 - 0.8 * v), [0.3, 0.26, 0.23], M.bark, () => 0, near === 2 ? 3 : 5)
    if (near === 2) return
    for (let i = 0; i < 11; i++) {
      const v = 0.12 + 0.8 * (i / 11), o = line(v), e = i % 2 ? 1 : -1, l = mix(1.2, 4.2, r()) * (1 - 0.5 * v), a = e * mix(0.5, 1, r()), end: P3 = [o[0] + Math.cos(a) * l, o[1] - l * mix(0.1, 0.5, r()), o[2] + Math.sin(a) * l]
      stick(p, [o, [mix(o[0], end[0], 0.5), mix(o[1], end[1], 0.4), mix(o[2], end[2], 0.55)], end], (w) => 0.07 * (1 - 0.8 * w), [0.31, 0.27, 0.24], M.bark, () => 0.1, 3)
      // Beards.
      for (let k = 0; k < (near ? 1 : 4); k++) {
        const w = r(), q: P3 = [mix(o[0], end[0], w), mix(o[1], end[1], w), mix(o[2], end[2], w)], h = mix(0.6, 2.2, r()), s = r() * 3
        p.sheet((u, t) => [q[0] + u * 0.1 * (1 - t) * Math.cos(s) + 0.12 * Math.sin(t * 5 + s), q[1] - h * t, q[2] + u * 0.1 * (1 - t) * Math.sin(s)], { part: 'hair', net: [1, near ? 2 : 4], colour: (_, t) => blend([0.42, 0.47, 0.36], [0.6, 0.65, 0.48], t), at: (t) => t, thin: 0.6 })
      }
    }
  },
}
/** What lies about: a twig that has come down. It has bark, a knot where each of its side twigs went off, and an end where one sees how it broke: pale, in splinters. */
const litter: Kind = {
  near: [16, 36, 60], limp: 0, thins: 0.4,
  draw(p, near) {
    const r = dice(401), long = 1.9, a: P3 = [-long / 2, 0.05, 0], points: readonly P3[] = [a, [-0.3, 0.1, 0.12], [0.3, 0.07, -0.06], [long / 2, 0.14, 0.1]], bark: RGB = [0.41, 0.32, 0.25]
    // It bends and has no corners: through its four points goes one line.
    const line = (v: number): P3 => { const f = Math.min(2.999, v * 3), i = Math.floor(f), t = f - i, at = (k: number): P3 => points[Math.min(3, Math.max(0, k))]!; return [0, 1, 2].map((q) => { const [A, B, C, D] = [at(i - 1)[q]!, at(i)[q]!, at(i + 1)[q]!, at(i + 2)[q]!]; return 0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t ** 3) }) as unknown as P3 }
    const side = Array.from({ length: 4 }, (_, i) => { const x = mix(-0.5, 0.8, r()), e = i % 2 ? 1 : -1, l = mix(0.25, 0.6, r()); return { v: (x + long / 2) / long, e, l } })
    const knots = (v: number): number => side.reduce((k, q) => k + 0.3 * Math.exp(-(((v - q.v) / 0.03) ** 2)), 0)
    stick(p, near ? points : Array.from({ length: 15 }, (_, i) => line(i / 14)), (v, u) => 0.06 * (1 - 0.6 * v) * (near ? 1 : 1 + knots(v) + 0.12 * Math.sin(u * 7 + v * 31) * Math.sin(v * 47)), bark, M.bark, () => 0, near ? 3 : 9)
    if (near < 2) for (const { v, e, l } of side) { const q = near ? ([v * long - long / 2, 0.09, 0] as P3) : line(v); stick(p, [q, ...(near ? [] : [[q[0] + 0.34 * l, q[1] + 0.05, q[2] + e * l * 0.45] as P3]), [q[0] + 0.6 * l, near ? 0.12 : q[1] + 0.02, q[2] + e * l]], (w) => 0.028 * (1 - 0.7 * w), bark, M.bark, () => 0, near ? 3 : 5) }
    if (near) return
    // Where it broke: a ring of splinters, each as long as it likes, and the pale wood in the middle of them.
    const from = p.data.length, end = line(0), pale: RGB = [0.72, 0.55, 0.35]
    p.sheet((u, v) => { const b = u * Math.PI, w = 0.06 * (1 - v), out = 0.11 * v * (1 - v) * 4 * (0.45 + 0.55 * Math.sin(b * 4 + 1) * Math.sin(b * 7)) - 0.03 * v; return [end[0] - out, end[1] + Math.cos(b) * w, end[2] + Math.sin(b) * w] }, { part: 'stalk', net: [14, 3], colour: (_, v) => blend([0.52, 0.38, 0.25], pale, step(0, 0.4, v)), at: 0, thin: 0.25 })
    named(p, from, 0)
  },
}
/** A young spruce that waits for one of the great ones to fall: as high as a house, thin, every bough of it a small one. */
const young: Kind = {
  near: [30, 85, 420], limp: 0.6,
  draw(p, near) {
    const r = dice(503), high = 15
    stick(p, [[0, -0.5, 0], [0.1, high * 0.5, 0], [0, high, 0.1]], (v) => 0.34 * (1 - 0.92 * v), [0.33, 0.25, 0.19], M.bark, (v) => v * v, near ? 4 : 6)
    const rows = [12, 9, 6][near]!
    for (let j = 0; j < rows; j++) {
      const v = (j + 0.4) / rows, y = high * (0.07 + 0.9 * v), each = near === 2 ? 5 : 6, l0 = mix(4.6, 0.7, v ** 0.8)
      for (let i = 0; i < each; i++) {
        const a = ((i + 0.5 * (j % 2) + 0.3 * r()) / each) * 6.2832, c = Math.cos(a), s = Math.sin(a), long = l0 * mix(0.8, 1.15, r()), to = unit([c, mix(-0.12, 0.5, v), s]), side: P3 = [-s, 0, c], o: P3 = [0, y, 0], tone = mix(1.05, 1.5, r())
        twig(p, o, to, side, long, long * (near === 2 ? 0.34 : near ? 0.18 : 0.13), [12, 6, 3][near]!, tone, v * 0.7)
        if (near < 2) for (const e of [-1, 1]) for (let k = 0; k < (near ? 1 : 2); k++) {
          const t = 0.25 + 0.22 * k + (near ? 0.2 : 0), q: P3 = [o[0] + to[0] * long * t, o[1] + to[1] * long * t - 0.16 * t * t * long, o[2] + to[2] * long * t], out = unit([c * 0.75 + side[0] * e, -0.1, s * 0.75 + side[2] * e])
          twig(p, q, out, unit(cross(out, [0, 1, 0])), long * (0.5 - 0.1 * k), long * 0.1, near ? 3 : 7, tone, v * 0.8)
        }
      }
    }
  },
}

/** A small mushroom in a pointed cap, as high as he sits; where there is one there are more. They nod when he goes by. */
const bonnet: Kind = {
  near: [18, 44, 90], limp: 0.5,
  draw(p, near) {
    const r = dice(607), high = 1.45, R = 0.52, o: P3 = [0.07, high, 0.03]
    stick(p, near ? [[0, -0.1, 0], [0.05, high * 0.4, 0.02], [0.03, high * 0.75, 0], o] : Array.from({ length: 9 }, (_, i) => { const v = i / 8; return [0.07 * v + 0.05 * Math.sin(v * 5), -0.1 + (high + 0.1) * v, 0.03 * v] as P3 }), (v) => 0.062 * (1.15 - 0.35 * v) * (1 + 0.5 * (1 - step(0, 0.14, v))), (_, v) => blend([0.42, 0.27, 0.16], [0.7, 0.6, 0.46], step(0, 0.6, v)), M.cap, (v) => v * v, near ? 4 : 10)
    const [m, n] = [[48, 10], [16, 4], [8, 2]][near]!, from = p.data.length
    const bell = (v: number): readonly [number, number] => [R * Math.sin(v * 1.42) ** 0.9 * (1 + 0.06 * step(0.85, 1, v)), 0.62 * Math.cos(v * 1.5) ** 1.1 + 0.05 * step(0.35, 0, v)]
    // (Its stripes are where its leaves shine through from below: 24 of them, each a shallow fold.)
    p.sheet((u, v) => { const [q, y] = bell(v), a = u * Math.PI, k = 1 + (near ? 0 : 0.014 * Math.cos(a * 24) * v) + 0.022 * Math.sin(a * 3 + 1) * v * v; return [o[0] + Math.cos(a) * q * k, o[1] - 0.12 + y + (near ? 0 : 0.02 * Math.sin(a * 5) * v ** 6), o[2] + Math.sin(a) * q * k] }, { part: 'leaf', net: [m!, n!], colour: (u, v) => { const k = 0.95 - (near ? 0 : 0.1) * Math.cos(u * Math.PI * 24) * step(0.3, 0.9, v); return blend([0.5 * k, 0.29 * k, 0.15 * k], [0.8 * k, 0.62 * k, 0.4 * k], step(0.2, 1, v)) }, at: 1, thin: 0.75 })
    // Its leaves, seen from below: every other one only half as long.
    if (near < 2) for (let i = 0, many = near ? 10 : 40; i < many; i++) { const a = (i / many) * 6.2832 + 0.05 * r(), c = Math.cos(a), s = Math.sin(a), in_ = near || i % 2 ? 0.1 : 0.45; p.sheet((u, v) => { const [q, y] = bell(mix(in_, 0.98, v)); return [o[0] + c * q * 0.94, o[1] - 0.14 + y - (u + 1) * 0.06 * Math.sin(mix(0.35, 3.1, v)), o[2] + s * q * 0.94] }, { part: 'leaf', net: [1, near ? 2 : 4], colour: (u) => blend([0.6, 0.45, 0.32], [0.84, 0.72, 0.56], u * 0.5 + 0.5), at: 1, thin: 0.9 }) }
    named(p, from, M.cap)
  },
}

export const KINDS = { star, feather, fern, bilberry, sorrel, bough, spray, crown, snag, litter, young, bonnet } as const satisfies Record<string, Kind>
export type SprigKind = keyof typeof KINDS
