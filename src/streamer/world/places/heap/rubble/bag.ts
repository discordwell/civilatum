import { cross, mix3, mul, sub, turned, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { lathe, tau } from '../../../../roll/props/kit'
import { STUFF } from '../../../types'

// A bin bag. Slack, knotted, and as high as three of him: thin plastic with something heavy in it, so it hangs from its knot in a few big soft folds, and on the back of each lies one bright line of sky.

/** So many folds, and where across a fold its corners are: on its back three close to each other, for the line, and two in the valley. */
const FOLDS = 9, ACROSS = [-0.085, 0, 0.085, 0.34, 0.66] as const
/** Metres: half as broad as it is, and as high as it is up to its knot. */
const WIDE = 3.5, HIGH = 3.5
/** Up its side, from the ground to the knot. */
const UP = [0, 0.04, 0.09, 0.15, 0.22, 0.3, 0.4, 0.5, 0.6, 0.7, 0.79, 0.87, 0.94, 1] as const

/** How far out it stands at height `v`, 0 to 1: it sits broad on the ground, is broadest a little above it, and runs up to its knot. */
const out = (v: number): number => WIDE * (v < 0.22 ? 0.84 + 0.16 * Math.sin((v / 0.22) * Math.PI * 0.5) : 0.045 + 0.955 * (1 - ((v - 0.22) / 0.78) ** 1.75) ** 0.92)
/** How high fold `i` is at `u` of its way across, 0 on its back: round there, and a wide soft valley to the next. */
const ridge = (u: number): number => 1 - 2 * Math.min(1, Math.abs(u - Math.round(u)) * 2) ** 1.5

const LINE: RGB = [0.62, 0.66, 0.8]

export function binBag(s: Sink, seed: number, c: RGB, fine: boolean): void {
  const across = fine ? ACROSS : [0, 0.5], up = fine ? UP : UP.filter((_, i) => i % 2 === 0 || i === UP.length - 1), n = FOLDS * across.length, m = up.length - 1
  const point = (i: number, j: number): V3 => {
    const k = Math.floor((((i % n) + n) % n) / across.length), u = k + across[(((i % n) + n) % n) % across.length]!, v = up[j]!
    // No two folds are as wide, as deep or as long: some end half way down, where what is in it presses from inside. And they wander as they go, or it is an umbrella.
    const own = 0.5 + 0.5 * Math.sin(k * 2.4 + seed * 1.7), ends = 0.12 + 0.42 * (0.5 + 0.5 * Math.sin(k * 3.7 + seed * 2.3)), runs = Math.min(1, Math.max(0, (v - ends) / 0.3))
    const a = ((u + 0.24 * Math.sin(k * 1.9 + seed)) / FOLDS) * tau + seed + 0.3 * v * v * Math.sin(seed * 3) + (1 - v) * 0.13 * Math.sin(k * 2.9 + v * 5 + seed)
    const deep = (0.02 + (0.07 + 0.1 * own) * runs) * ridge(u - k), full = Math.sin(Math.PI * Math.min(1, v * 1.5))
    // Whatever is in it: a few large corners and round things, and it sags between them and lies in two rolls on the ground.
    const slack = 1 + full * (0.1 * Math.sin(a * 2 + seed) + 0.075 * Math.sin(a * 3 - v * 5 + seed * 2) + 0.045 * Math.sin(a * 5 + v * 8 + seed * 3)) + 0.05 * Math.sin(v * 21 + 1.4 * Math.sin(a * 2 + seed)) * Math.max(0, 1 - v * 2.6)
    const r = out(v) * (slack + deep)
    return [Math.cos(a) * r * 1.1, HIGH * v ** 1.12 + 0.24 * full * Math.sin(a * 2 + v * 3 + seed), -Math.sin(a) * r]
  }
  const looks = (i: number, j: number): V3 => unit(cross(sub(point(i + 1, j), point(i - 1, j)), sub(point(i, Math.min(m, j + 1)), point(i, Math.max(0, j - 1)))))
  // The line begins below the knot and runs out where its fold does.
  const lit = (i: number, j: number): RGB => {
    const v = up[j]!, on = (((i % n) + n) % n) % across.length === (fine ? 1 : 0), k = Math.floor((((i % n) + n) % n) / across.length), ends = 0.16 + 0.42 * (0.5 + 0.5 * Math.sin(k * 3.7 + seed * 2.3))
    return on ? mix3(c, LINE, (fine ? 0.9 : 0.4) * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (v - ends) / (0.97 - ends))) ** 0.8)) * (0.55 + 0.45 * Math.sin(k * 2.9 + seed) ** 2)) : c
  }
  s.room(n * m * 6)
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) for (const [u, v] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]] as const) s.corner(...point(u, v), ...looks(u, v), lit(u, v), STUFF.gloss)
  if (!fine) return
  // What is left over above the knot stands up and falls open, in the same folds.
  const ring = (a: number, r: number, y: number, wave: number): V3 => { const k = r * (1 + wave * Math.cos(a * 7 + seed)); return [Math.cos(a) * k, HIGH + y + wave * 0.24 * Math.sin(a * 7 + seed * 2) * r, -Math.sin(a) * k * 0.86] }
  const rows = [[0.16, -0.02, 0], [0.13, 0.12, 0], [0.24, 0.38, 0.14], [0.5, 0.66, 0.26], [0.62, 0.72, 0.34]] as const, round = 28
  s.room((rows.length - 1) * round * 6)
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < round; i++) {
    const p = (a: number, b: number): V3 => { const [r, y, wave] = rows[b]!; return ring((a / round) * tau, r, y, wave) }, n1 = (a: number, b: number): V3 => unit(cross(sub(p(a + 0.5, b), p(a - 0.5, b)), sub(p(a, Math.min(rows.length - 1, b + 1)), p(a, Math.max(0, b - 1)))))
    for (const [u, v] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]] as const) s.corner(...p(u, v), ...n1(u, v), v === rows.length - 1 ? mix3(c, LINE, 0.55) : c, STUFF.gloss)
  }
  // Its string: twice round, red.
  for (const y of [0.05, 0.15]) lathe(s, turned([0, HIGH + y, 0], seed, 0.09, 0.05), [[-0.045, 0.17], [-0.045, 0.215], [0, 0.245], [0.045, 0.215], [0.045, 0.17]], mul([0.86, 0.2, 0.2], y > 0.1 ? 1 : 0.86), 14, STUFF.gloss, 'none')
}
