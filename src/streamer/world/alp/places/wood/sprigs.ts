import { blend, dice, mix, Plant, step } from '../../flora/leafage'

// What grows in the wood, each as a net of its own (alp/flora/leafage.ts has the corners): true to life, one metre of it is a metre, its foot at the origin and up along y. How far a corner gives when somebody goes through it stands where a flower
// keeps how far up its stalk it is: 0 stiff, 1 its tip.

type P3 = readonly [number, number, number]
type RGB = readonly [number, number, number]
/** The parts, for the painter: 0 to 5 are those of the flowers. */
export const WOODEN_PART = { bark: 6, needle: 7, moss: 8, berry: 9, cap: 10, spray: 11, deep: 12 } as const
/** 0 is seen from close by, 2 from far away. */
export type Near = 0 | 1 | 2
export interface Kind {
  draw(p: Plant, near: Near): void
  /** So many metres it is seen in its finest net, in its second one, and at all. */
  near: readonly [number, number, number]
  /** It lies down on the line from the eye to him, and moves in the wind: how much. */
  limp: number
  /** Far off there are fewer of it, and each is larger: how many are left at the end of its way. */
  thins?: number
}

/** A leaf out of nothing but its outline: from `o` along `to`, `side` across, `n` its upper side. */
const leaf = (p: Plant, o: P3, to: P3, side: P3, wide: (v: number) => number, long: number, colour: RGB | ((u: number, v: number) => RGB), part: number, net: readonly [number, number], flex: readonly [number, number], { hang = 0, fold = 0, thin = 0.7 } = {}): void => {
  const from = p.data.length, n: P3 = [side[1] * to[2] - side[2] * to[1], side[2] * to[0] - side[0] * to[2], side[0] * to[1] - side[1] * to[0]]
  p.sheet((u, v) => {
    const w = u * wide(v) * long, d = v * long, h = Math.abs(w) * fold
    return [o[0] + to[0] * d + side[0] * w + n[0] * h, o[1] + to[1] * d + side[1] * w + n[1] * h - hang * v * v * long, o[2] + to[2] * d + side[2] * w + n[2] * h]
  }, { part: 'leaf', net, colour, at: (v) => mix(flex[0], flex[1], v), thin })
  named(p, from, part)
}
/** What a sheet has been called: from corner `from` on it is one of the wood's own parts. */
const named = (p: Plant, from: number, part: number): void => { for (let i = from; i < p.data.length; i += 14) p.data[i + 7] = part }
const unit = (v: P3): P3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** A thin round thing through points: a stalk, a twig. */
const stick = (p: Plant, points: readonly P3[], thick: (v: number) => number, colour: RGB, part: number, flex: (v: number) => number, round = 4): void => {
  const n = points.length - 1, at = (v: number): P3 => { const f = Math.min(n - 1e-6, v * n), i = Math.floor(f), k = f - i; return [0, 1, 2].map((a) => mix(points[i]![a]!, points[i + 1]![a]!, k)) as unknown as P3 }
  const from = p.data.length
  p.sheet((u, v) => {
    const o = at(v), t = unit([0, 1, 2].map((a) => at(Math.min(1, v + 0.02))[a]! - at(Math.max(0, v - 0.02))[a]!) as unknown as P3), x = unit(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), y = cross(x, t), a = u * Math.PI, r = thick(v)
    return [o[0] + (x[0] * Math.cos(a) + y[0] * Math.sin(a)) * r, o[1] + (x[1] * Math.cos(a) + y[1] * Math.sin(a)) * r, o[2] + (x[2] * Math.cos(a) + y[2] * Math.sin(a)) * r]
  }, { part: 'stalk', net: [round, n], colour, at: flex, thin: 0 })
  named(p, from, part)
}
const OUTLINE = (v: number): number => Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.02)))) * (1 - 0.35 * v)

const M = WOODEN_PART
/** Haircap moss: a stem, and all round it narrow leaves that stand off: from above a star, from the side a little fir. */
const star: Kind = {
  near: [6.5, 17, 34], limp: 0.6, thins: 0.12,
  draw(p, near) {
    const r = dice(11), rows = [5, 3, 2][near]!, each = [6, 5, 4][near]!, high = 0.62
    for (let j = 0; j < rows; j++) for (let i = 0; i < each; i++) {
      const v = (j + 0.6) / rows, a = ((i + j * 0.5) / each) * 6.2832 + r() * 0.5, up = mix(0.12, 1.15, v ** 1.6), y = high * (0.18 + 0.82 * v), long = mix(0.17, 0.25, r()) * (near ? 1.25 : 1) * mix(1, 0.75, v)
      const to = unit([Math.cos(a), up, Math.sin(a)]), side: P3 = [-Math.sin(a), 0, Math.cos(a)]
      leaf(p, [Math.cos(a) * 0.01, y, Math.sin(a) * 0.01], to, side, (w) => (near ? 0.17 : 0.12) * (near ? 1 - w : OUTLINE(w)), long, (_, w) => blend([0.13, 0.23, 0.05], blend([0.3, 0.44, 0.09], [0.52, 0.6, 0.16], v), step(0, 0.8, w)), M.moss, near ? [1, 1] : [1, 2], [v * 0.6, v], { hang: 0.18, thin: 0.75 })
    }
    if (!near) stick(p, [[0, -0.05, 0], [0.01, high * 0.5, 0], [0, high, 0.01]], () => 0.009, [0.4, 0.26, 0.13], M.moss, (v) => v, 3)
  },
}
/** Feather moss: a frond that lies out over the others, and out of its back grows the next. */
const feather: Kind = {
  near: [6.5, 17, 34], limp: 0.6, thins: 0.12,
  draw(p, near) {
    const r = dice(29), fronds = near === 2 ? 2 : 3
    for (let k = 0; k < fronds; k++) {
      const a = (k / fronds) * 6.2832 + r(), c = Math.cos(a), s = Math.sin(a), long = mix(0.42, 0.62, r()), rise_ = mix(0.2, 0.36, r()), side: P3 = [-s, 0, c]
      const line = (v: number): P3 => [c * long * v, 0.1 + rise_ * Math.sin(v * 2.2), s * long * v]
      const pairs = [8, 4, 0][near]!
      if (!pairs) { leaf(p, [0, 0.12, 0], unit([c, 0.35, s]), side, (v) => 0.3 * OUTLINE(v), long, [0.33, 0.42, 0.1], M.moss, [1, 2], [0, 1], { hang: 0.4, thin: 0.7 }); continue }
      for (let i = 0; i < pairs; i++) for (const k of [-1, 1]) {
        const v = (i + 0.7 + 0.2 * k) / (pairs + 0.5), o = line(v), w = long * 0.42 * Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.15)) ** 0.8
        const to = unit([side[0] * k + c * 0.55, 0.05 - 0.3 * v, side[2] * k + s * 0.55])
        leaf(p, o, to, unit(cross([0, 1, 0], to)), (t) => (near ? 0.2 : 0.13) * (1 - t * 0.9), w, (_, t) => blend([0.2, 0.3, 0.07], [0.5, 0.56, 0.15], step(0, 1, t * 0.6 + v * 0.4)), M.moss, [1, near ? 1 : 2], [v, v], { hang: 0.25, thin: 0.8 })
      }
    }
  },
}
/** A fern, ten metres high: a funnel of fronds, each a feather of feathers. */
const fern: Kind = {
  near: [15, 40, 190], limp: 1,
  draw(p, near) {
    const r = dice(47), fronds = [9, 8, 7][near]!
    for (let k = 0; k < fronds; k++) {
      const a = ((k + 0.5 * r()) / fronds) * 6.2832, c = Math.cos(a), s = Math.sin(a), long = mix(8.4, 11.2, r()), lie = mix(0.75, 1.15, r()), side: P3 = [-s, 0, c], tone = 0.85 + 0.3 * r()
      // Up out of the middle, over, and its tip hangs.
      const line = (v: number): P3 => { const t = v * lie; return [c * long * 0.72 * (t * 0.42 + t * t * 0.5), long * (0.98 * v - 0.52 * lie * v ** 2.6), s * long * 0.72 * (t * 0.42 + t * t * 0.5)] }
      const way = (v: number): P3 => unit([0, 1, 2].map((i) => line(Math.min(1, v + 0.02))[i]! - line(Math.max(0, v - 0.02))[i]!) as unknown as P3)
      const broad = (v: number): number => long * 0.2 * step(0.1, 0.42, v) * Math.sqrt(Math.max(0, 1 - ((v - 0.36) / 0.66) ** 2)) + 0.05
      const green = (v: number, t: number): RGB => { const g = blend([0.2, 0.34, 0.08], [0.42, 0.56, 0.14], 0.35 * v + 0.65 * t); return [g[0] * tone, g[1] * tone, g[2] * tone] }
      if (near === 2) {
        p.sheet((u, v) => { const w = 0.12 + 0.88 * v, o = line(w), b = broad(w) * (Math.round(v * 12) % 2 ? 1.05 : 0.5); return [o[0] + side[0] * u * b, o[1] - Math.abs(u) * b * 0.22, o[2] + side[2] * u * b] }, { part: 'leaf', net: [2, 12], colour: (_, v) => green(v, 0.5), at: (v) => v, thin: 0.75 })
        continue
      }
      stick(p, Array.from({ length: near ? 4 : 9 }, (_, i) => line(i / (near ? 3 : 8))), (v) => 0.1 * (1 - 0.85 * v) + 0.012, [0.36, 0.4, 0.14], 0, (v) => v, near ? 3 : 5)
      const pairs = near ? 12 : 19
      for (let i = 0; i < pairs; i++) for (const e of [-1, 1]) {
        const v = 0.13 + 0.86 * ((i + 0.25 * (e + 1)) / pairs), o = line(v), t = way(v), w = broad(v), to = unit([side[0] * e + t[0] * 0.42, t[1] * 0.42 - 0.18, side[2] * e + t[2] * 0.42]), n = unit(cross(side, t)), across = unit(cross(n, to))
        const teeth = near ? 0 : 6
        if (!teeth) { leaf(p, o, to, across, (x) => 0.155 * (1 - x) ** 0.7 * (x < 0.05 ? 0.4 : 1), w, (_, x) => green(v, x), 2, [1, 2], [v, v], { hang: 0.16, thin: 0.8 }); continue }
        // Its little leaves grow together at their feet: a blade in one piece, and round it teeth.
        const wide = w * 0.17, hang = (d: number): number => -0.16 * d * d * w
        for (const f of [-1, 1]) {
          const pt = (d: number, q: number): P3 => [o[0] + to[0] * d * w + across[0] * q * f, o[1] + to[1] * d * w + across[1] * q * f + hang(d) - Math.abs(q) * 0.18, o[2] + to[2] * d * w + across[2] * q * f], N = unit(cross(to, across))
          for (const [a, b, c] of [[[0, 0], [0.5, 0], [0.12, wide * 0.6]], [[0.5, 0], [0.62, wide * 0.32], [0.12, wide * 0.6]], [[0.5, 0], [1, 0], [0.62, wide * 0.32]]] as const) for (const [d, q] of [a, b, c]) p.data.push(...pt(d, q), v, ...N, 2, ...green(v, d * 0.8), 0.85, q ? f * 0.6 : 0, d)
        }
        for (let m = 0; m < teeth; m++) for (const f of [-1, 1]) {
          const [d0, d1] = [m / teeth, (m + 1.3) / teeth], size = wide * 1.12 * (1 - 0.86 * d0), pt = (d: number, q: number): P3 => [o[0] + to[0] * d * w + across[0] * q * f, o[1] + to[1] * d * w + across[1] * q * f + hang(d) - Math.abs(q) * 0.18, o[2] + to[2] * d * w + across[2] * q * f]
          const [A, B, C] = [pt(d0, 0), pt(Math.min(1, d1), 0), pt(Math.min(1.03, d0 + 1.05 / teeth), size)], N = unit(cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]))
          for (const [q, u, x] of [[A, 0, d0], [B, 0, d1], [C, f, d0 + 0.1]] as const) p.data.push(...q, v, ...N, 2, ...green(v, x), 0.85, u, x)
        }
      }
    }
    // Last year's, brown, on the ground; and one that is still rolled up.
    if (near < 2) for (let k = 0; k < 3; k++) {
      const a = r() * 6.2832, c = Math.cos(a), s = Math.sin(a), long = mix(4, 6.5, r())
      const from = p.data.length
      p.sheet((u, v) => { const b = 0.9 * Math.sin(Math.PI * Math.min(1, v + 0.12)) * (Math.round(v * 14) % 2 ? 1 : 0.35); return [c * long * v - s * u * b, 0.35 * Math.sin(v * 3) + 0.12, s * long * v + c * u * b] }, { part: 'leaf', net: [2, near ? 7 : 14], colour: [0.36, 0.23, 0.12], at: 0, thin: 0.3 })
      named(p, from, 5)
    }
  },
}
/** Bilberries: green twigs with corners, small bright leaves, and here and there a blue one. */
const bilberry: Kind = {
  near: [13, 34, 110], limp: 0.8,
  draw(p, near) {
    const r = dice(83), stems = [5, 5, 4][near]!
    for (let k = 0; k < stems; k++) {
      let a = (k / stems) * 6.2832 + r(), o: P3 = [Math.cos(a) * 0.25, -0.1, Math.sin(a) * 0.25]
      const points: P3[] = [o], n = 6
      for (let i = 0; i < n; i++) { a += (i % 2 ? 1 : -1) * mix(0.3, 0.9, r()); o = [o[0] + Math.cos(a) * mix(0.28, 0.6, r()), o[1] + mix(0.55, 0.9, r()) * (1 - i * 0.05), o[2] + Math.sin(a) * mix(0.28, 0.6, r())]; points.push(o) }
      if (near < 2) stick(p, points, (v) => 0.075 * (1 - 0.6 * v), [0.36, 0.44, 0.15], 0, (v) => v, near ? 3 : 4)
      const twigs = [3, 2, 1][near]!, leaves = [7, 5, 4][near]!
      for (let i = 1; i <= n; i++) for (let t = 0; t < twigs - (i < 3 ? 2 : 0); t++) {
        const b = a + t * 2.2 + i * 1.3 + r(), q = points[i]!, long = mix(0.7, 1.3, r()), up = mix(0.15, 0.6, r()), end = (v: number): P3 => [q[0] + Math.cos(b) * long * v, q[1] + long * (up * v - 0.12 * v * v), q[2] + Math.sin(b) * long * v]
        if (!near) stick(p, [q, end(0.5), end(1)], (v) => 0.03 * (1 - 0.6 * v), [0.4, 0.48, 0.16], 0, () => i / n, 3)
        for (let l = 0; l < leaves; l++) {
          const v = (l + 0.6) / leaves, c = end(v), e = b + (l % 2 ? 1 : -1) * mix(0.6, 1.1, r()), to = unit([Math.cos(e), mix(-0.15, 0.5, r()), Math.sin(e)]), size = mix(0.34, 0.52, r()) * (near === 2 ? 1.7 : near ? 1.3 : 1), g = r()
          leaf(p, c, to, unit(cross([0, 1, 0], to)), (x) => (near === 2 ? 0.4 * (1 - x) : 0.34 * OUTLINE(x)), size, (_, x) => blend(blend([0.2, 0.36, 0.09], [0.45, 0.58, 0.17], g), g > 0.93 ? [0.62, 0.3, 0.12] : [0.36, 0.52, 0.16], x), 2, near === 2 ? [1, 1] : near ? [1, 2] : [2, 2], [i / n, i / n], { fold: 0.3, hang: 0.12, thin: 0.75 })
        }
        // A berry hangs under the twig, with its little crown.
        if (near < 2 && r() > 0.52) {
          const c = end(0.35), R = 0.2, from = p.data.length
          p.sheet((u, v) => { const h = v * Math.PI, w = Math.sin(h) * R; return [c[0] + Math.cos(u * Math.PI) * w, c[1] - 0.26 + Math.cos(h) * R * 0.92, c[2] + Math.sin(u * Math.PI) * w] }, { part: 'heart', net: near ? [4, 3] : [8, 5], colour: (_, v) => blend([0.2, 0.24, 0.42], [0.1, 0.09, 0.2], step(0.7, 0.98, v)), at: i / n, thin: 0 })
          named(p, from, M.berry)
        }
      }
    }
  },
}
/** Wood sorrel: three hearts on a red thread, folded a little; and a white flower with veins. */
const sorrel: Kind = {
  near: [11, 28, 48], limp: 1, thins: 0.3,
  draw(p, near) {
    const r = dice(131), many = [4, 3, 2][near]!
    for (let k = 0; k < many; k++) {
      const a = r() * 6.2832, d = mix(0.1, 0.55, r()), high = mix(0.75, 1.35, r()), top: P3 = [Math.cos(a) * d * 1.6, high, Math.sin(a) * d * 1.6], turn = r() * 6
      if (near < 2) stick(p, [[Math.cos(a) * d * 0.4, 0, Math.sin(a) * d * 0.4], [Math.cos(a) * d * 1.1, high * 0.6, Math.sin(a) * d * 1.1], top], () => 0.012 + near * 0.01, [0.5, 0.34, 0.2], 0, (v) => v, 3)
      for (let i = 0; i < 3; i++) {
        const b = turn + (i / 3) * 6.2832, c = Math.cos(b), s = Math.sin(b), size = mix(0.3, 0.4, r()) * (near === 2 ? 1.3 : 1), fold = mix(0.35, 0.8, r())
        p.sheet((u, v) => {
          // A heart: broad at its end, with a notch.
          const q = near ? v : 1 - (1 - v) ** 1.5, w = near ? Math.sin(Math.min(1, v * 1.06) * 2.5) * 0.86 : 0.98 * q ** 0.75 * Math.sqrt(Math.max(0, 1 - Math.max(0, (q - 0.6) / 0.44) ** 2)), l = q * (1 - 0.24 * (1 - Math.abs(u)) ** 1.5 * step(0.6, 1, q)), x = u * w * size * 0.95, y = l * size
          // Each half is a little vaulted, and towards its end it hangs: three flat kites had been nobody's leaf.
          return [top[0] + c * y - s * x, top[1] - Math.abs(x) * fold * (1 - 0.35 * Math.abs(u)) + (near ? -0.1 * y : 0.12 * y - 0.5 * y * l), top[2] + s * y + c * x]
        }, { part: 'leaf', net: near === 2 ? [2, 1] : near ? [2, 2] : [6, 6], colour: (u, v) => blend([0.33, 0.5, 0.14], [0.5, 0.64, 0.2], v * 0.6 + 0.3 * Math.abs(u)), at: 1, thin: 0.95 })
      }
    }
    if (near < 2) {
      const high = 1.3, o: P3 = [0.12, high, -0.1]
      stick(p, [[0, 0, 0], [0.06, high * 0.6, -0.04], o], () => 0.012, [0.55, 0.42, 0.26], 0, (v) => v, 3)
      for (let i = 0; i < 5; i++) {
        const b = (i / 5) * 6.2832, c = Math.cos(b), s = Math.sin(b)
        p.sheet((u, k) => { const v = near ? k : 1 - (1 - k) ** 1.6, w = near ? 0.135 * Math.sqrt(Math.max(0, Math.sin(Math.min(1, 0.06 + v * 0.93) * Math.PI))) * (0.5 + 0.55 * v) : 0.15 * (0.3 + 0.7 * v ** 0.8) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.68) / 0.33) ** 2)), r = 0.27 * v * (1 - 0.1 * u * u * v); return [o[0] + c * r - s * u * w, o[1] + 0.17 * Math.sin(v * 1.9) + (near ? 0 : 0.05 * u * u * v - 0.06 * v ** 6), o[2] + s * r + c * u * w] }, { part: 'petal', net: near ? [2, 2] : [4, 6], colour: (u, v) => blend([0.86, 0.84, 0.84], [0.62, 0.42, 0.68], step(0.75, 1, Math.cos(u * 14)) * 0.6 * (1 - v)), at: 1, thin: 0.8 })
      }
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
      // Beards: each a bundle of threads that grow thinner towards their ends. As one strip each they had been rags (an art director, 2027-01-01).
      for (let k = 0; k < (near ? 1 : 3); k++) {
        const w = mix(0.2, 1, r()), q: P3 = [mix(o[0], end[0], w), mix(o[1], end[1], w), mix(o[2], end[2], w)], h = mix(0.8, 2.3, r())
        for (let j = 0; j < (near ? 2 : 5); j++) {
          const s = r() * 6.28, far = h * mix(0.45, 1, r()), out = mix(0.04, 0.16, r()), wide = near ? 0.035 : 0.016
          p.sheet((u, t) => [q[0] + Math.cos(s) * out * Math.sin(t * 2) + u * wide * (1 - 0.8 * t) * Math.sin(s * 3) + 0.05 * far * Math.sin(t * 5 + s), q[1] - far * t, q[2] + Math.sin(s) * out * Math.sin(t * 2) + u * wide * (1 - 0.8 * t) * Math.cos(s * 3)], { part: 'hair', net: [1, near ? 2 : 3], colour: (_, t) => blend([0.4, 0.45, 0.33], [0.62, 0.66, 0.54], t), at: (t) => t, thin: 0.6 })
        }
      }
    }
  },
}
/** What lies about: a twig that has come down, with its bark coming off. */
const litter: Kind = {
  near: [16, 36, 60], limp: 0, thins: 0.4,
  draw(p, near) {
    const r = dice(401), long = 1.9, a: P3 = [-long / 2, 0.05, 0]
    stick(p, [a, [-0.3, 0.1, 0.12], [0.3, 0.07, -0.06], [long / 2, 0.14, 0.1]], (v) => 0.06 * (1 - 0.6 * v), [0.33, 0.26, 0.21], M.bark, () => 0, near ? 3 : 5)
    if (near < 2) for (let i = 0; i < 4; i++) { const x = mix(-0.5, 0.8, r()), e = i % 2 ? 1 : -1, l = mix(0.25, 0.6, r()); stick(p, [[x, 0.09, 0], [x + 0.6 * l, 0.12, e * l]], (v) => 0.028 * (1 - 0.7 * v), [0.33, 0.26, 0.21], M.bark, () => 0, 3) }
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
    stick(p, [[0, -0.1, 0], [0.05, high * 0.4, 0.02], [0.03, high * 0.75, 0], o], (v) => 0.062 * (1.15 - 0.35 * v), [0.66, 0.56, 0.42], M.cap, (v) => v * v, near ? 4 : 7)
    const [m, n] = [[18, 7], [10, 4], [6, 2]][near]!, from = p.data.length
    const bell = (v: number): readonly [number, number] => [R * Math.sin(v * 1.42) ** 0.9 * (1 + 0.06 * step(0.85, 1, v)), 0.62 * Math.cos(v * 1.5) ** 1.1 + 0.05 * step(0.35, 0, v)]
    p.sheet((u, v) => { const [q, y] = bell(v), a = u * Math.PI, k = 1 + 0.025 * Math.sin(a * 9) * v; return [o[0] + Math.cos(a) * q * k, o[1] - 0.12 + y, o[2] + Math.sin(a) * q * k] }, { part: 'leaf', net: [m!, n!], colour: (u, v) => { const k = 0.9 + 0.18 * (Math.cos(u * Math.PI * 18) > 0 ? 1 : 0) * v; return blend([0.55 * k, 0.33 * k, 0.17 * k], [0.8 * k, 0.62 * k, 0.4 * k], step(0.25, 1, v)) }, at: 1, thin: 0.75 })
    // Its leaves, seen from below.
    if (near < 2) for (let i = 0; i < (near ? 10 : 22); i++) { const a = (i / (near ? 10 : 22)) * 6.2832 + 0.1 * r(), c = Math.cos(a), s = Math.sin(a); p.sheet((u, v) => { const [q, y] = bell(0.3 + 0.68 * v); return [o[0] + c * q * 0.94, o[1] - 0.15 + y - (u + 1) * 0.07 * Math.sin(v * 2.8), o[2] + s * q * 0.94] }, { part: 'leaf', net: [1, 2], colour: [0.78, 0.66, 0.5], at: 1, thin: 0.9 }) }
    named(p, from, M.cap)
  },
}

export const KINDS = { star, feather, fern, bilberry, sorrel, bough, spray, crown, snag, litter, young, bonnet } as const satisfies Record<string, Kind>
export type SprigKind = keyof typeof KINDS
